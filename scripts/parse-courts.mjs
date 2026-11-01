/**
 * Parses scripts/courtemails.txt (text of the official Judicial Service of
 * Ghana PDF "Dedicated Email Addresses for the Courts") into structured JSON
 * at src/data/ghana-courts-directory.json.
 *
 * Each row of the official table is TYPE | REGISTRY NAME "Registry" | LOCATION
 * | EMAIL(S). Extraction quirks handled: wrapped cells across lines and page
 * breaks, a "Regitry" typo, mojibake en-dashes, and emails interleaved.
 *
 * Every emitted record keeps provenance via the file's `source` block;
 * anything the parser cannot classify confidently is logged for review —
 * never silently guessed.
 *
 * Run: node scripts/parse-courts.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const SRC = new URL("./courtemails.txt", import.meta.url);
const OUT = new URL("../src/data/ghana-courts-directory.json", import.meta.url);

const SOURCE = {
  title: "Judicial Service of Ghana — Dedicated Email Addresses for the Courts (PDF)",
  url: "https://judicial.gov.gh/index.php/explore/court-emails",
  pdf: "https://judicial.gov.gh/jsfiles/courtemails.pdf",
  captured: "2024-12-12 (via Internet Archive capture)",
};

/* Ordered type patterns — longest match wins. */
const TYPE_PATTERNS = [
  "Supreme Court",
  "Court of Appeal",
  "Family & Juvenile Court",
  "Gender & DV Court",
  "High Court - Industrial & Labour",
  "High Court - Human Rights",
  "High Court - Financial & Economic Crime",
  "High Court - Probate & L. A",
  "High Court - Commercial",
  "High Court - Land",
  "High Court - Criminal",
  "High Court - General Jurisdiction",
  "High Court", // generic fallback must come last of the High Court labels
  "Circuit Court",
  "District Court",
];

const REGIONS = [
  "GREATER ACCRA", "EASTERN", "CENTRAL", "WESTERN", "WESTERN NORTH",
  "ASHANTI", "BONO", "BONO EAST", "AHAFO", "VOLTA", "OTI", "NORTHERN",
  "SAVANNAH", "NORTH EAST", "UPPER EAST", "UPPER WEST",
];

const REGION_LABEL = {
  "GREATER ACCRA": "Greater Accra",
  "BONO EAST": "Bono East",
  "AHAFO": "Ahafo",
  "NORTH EAST": "North East",
  "UPPER EAST": "Upper East",
  "UPPER WEST": "Upper West",
  "WESTERN NORTH": "Western North",
};
const regionLabel = (r) => REGION_LABEL[r] ?? titleCase(r);
function titleCase(regionUpper) {
  return regionUpper.split(" ").map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
}

const EMAIL_ALL_RE = /[A-Za-z0-9._%+-]+@jsg\.gov\.gh/g;
const isRegTok = (w) => /^reg(?:ist|it)ry$/i.test(w); // "Regitry" is a typo in the PDF

const RAW = readFileSync(SRC, "utf8");

const lines = RAW
  .split(/\r?\n/)
  .map((l) => l.replace(/\uFFFD\?"/g, "–").replace(/\uFFFD/g, "–").trim()) // mojibake dash → en dash
  .map((l) => l.replace(/([()])/g, " $1 ").replace(/\s+/g, " ").trim()) // space out parens
  .filter((l) => l.length > 0)
  .filter((l) => !/^--\s*\d+ of 18\s*--$/.test(l))
  .filter((l) => !/^\d+$/.test(l)); // bare page numbers

/* ------------------------------------------------------------- assembly */

const regions = [];
const notes = [];

function currentRegion() {
  return regions[regions.length - 1] ?? null;
}
function openRegion(label) {
  const r = currentRegion();
  if (r && r.region === label) return r;
  flushPending("region change");
  regions.push({ region: label, counts: {}, courts: [] });
}

let pending = []; // words of an unfinished (multi-line) record

function emit(words, emails) {
  const r = currentRegion();
  if (!r) return;
  if (!emails.length) {
    notes.push({ kind: "record-without-email", region: r.region, words });
  }
  const rec = buildCourt(words.join(" "), emails);
  if (rec) r.courts.push(rec);
  else notes.push({ kind: "unparsed", region: r.region, joined: words.join(" "), emails });
}

/** Attach leftover multi-line words to the previous record's words. */
function flushPending(reason) {
  if (!pending.length) return;
  const joined = pending.join(" ");
  const r = currentRegion();
  const kindsAsNew = TYPE_PATTERNS.some((p) => joined.startsWith(p));
  if (kindsAsNew) {
    // This is a real (email-less) record — emit standalone.
    emit(pending, []);
  } else if (r && r.courts.length) {
    // Continuation fragment of the previous row (column layout artifact).
    const prev = r.courts[r.courts.length - 1];
    prev._words = (prev._words ? prev._words + " " : "") + joined;
    const fixed = buildCourt(prev._words, (prev.email ?? "").split(" ; "));
    if (fixed) Object.assign(prev, fixed, { _words: prev._words });
    else notes.push({ kind: "continuation-unmerged", region: r.region, joined, reason });
  } else {
    notes.push({ kind: "orphan", reason, joined });
  }
  pending = [];
}

/* ---------------------------------------------------------- record build */

function buildCourt(joined, emails) {
  let words = joined.split(" ").filter(Boolean);

  /* Longest type-pattern match — tolerate leading fragments from page-break
     artifacts (e.g. "Rights ( 1 & 2 ) Registry" before the real row). */
  let match = null;
  let offset = -1;
  const maxOffset = Math.min(8, words.length - 1);
  for (let i = 0; i <= maxOffset && !match; i++) {
    const rest = words.slice(i).join(" ");
    for (const p of TYPE_PATTERNS) {
      if (rest.startsWith(p)) { match = p; offset = i; break; }
    }
  }
  if (!match) return null;
  if (offset > 0) words = words.slice(offset);
  let used = match.split(" ").length;

  /* Dash/–/-continuation words ("- General Jurisdiction (1 – 13 )", "-Land
     ( 1& 2)", ", TDC") belong to the type label; consume until the division
     paren opens. */
  let suffix = "";
  if (words[used] && /^[-–,]/.test(words[used])) {
    const paren = words.findIndex((w, i) => i >= used && w === "(");
    if (paren > used) {
      suffix = " " + words.slice(used, paren).join(" ");
      used = paren;
    } else if (paren === -1) {
      // No division paren — take words up to the LAST Registry token, if any.
      let reg0 = -1;
      for (let i = words.length - 1; i >= used; i--) if (isRegTok(words[i])) { reg0 = i; break; }
      if (reg0 > used) { suffix = " " + words.slice(used, reg0).join(" "); used = reg0; }
      else return null; // ambiguous — leave for review
    }
  }

  /* Optional "( ... )" division directly after the type label. */
  let division = null;
  if (words[used] === "(") {
    const after = words.slice(used);
    const close = after.indexOf(")");
    if (close > 0) {
      division = after.slice(1, close).join(" ");
      used += close + 1;
    } else return null; // unclosed paren — leave for review
  }

  /* Last Registry-language token separates names from location. */
  let regIdx = -1;
  for (let i = words.length - 1; i >= used; i--) {
    if (isRegTok(words[i])) { regIdx = i; break; }
  }
  const location = regIdx >= 0 ? words.slice(regIdx + 1).join(" ") : "";
  const seg = regIdx >= 0 ? words.slice(used, regIdx) : words.slice(used);

  /* Registry names — one or more, separated by bare Registry tokens. */
  const names = [];
  let chunk = [];
  for (const w of seg) {
    if (isRegTok(w)) { names.push(chunk.join(" ") + " Registry"); chunk = []; }
    else chunk.push(w);
  }
  if (chunk.length) {
    if (regIdx >= 0) names.push(chunk.join(" ") + " Registry"); // final name before regIdx
    else names.push(chunk.join(" "));
  }
  const registry = regIdx >= 0 ? names.join(" ; ") : (names.length ? names.join(" ; ") : "");

  return {
    type: (match + suffix).trim() || match,
    division: division ?? null,
    registry: registry || null,
    location: cleanLocation(location),
    email: emails.join(" ; "),
  };
}

function cleanLocation(location) {
  let s = location.trim().replace(/\s+/g, " ");
  s = s.replace(/[,\-–]\s*$/, "");
  s = s.replace(/(Tema)\s*$/, "$1"); // "Tema " wrap artifacts
  return s || null;
}

/* ---------------------------------------------------------------- loop */

for (const line of lines) {
  const compact = line.replace(/\s+/g, " ");

  if (/^[A-Z /]+$/.test(compact)) {
    const bare = compact.replace(/ REGION$/, "").trim();
    if (REGIONS.includes(bare)) { openRegion(regionLabel(bare)); continue; }
  }
  if (/^(SP\/C|AP\/C|H\/C|C\/C|D\/C)\s*=/.test(compact)) {
    const r = currentRegion();
    if (r) {
      for (const m of compact.matchAll(/((?:SP|AP|H|C|D)\/C)\s*=\s*(\d+)/g)) {
        r.counts[m[1]] = m[2];
      }
    }
    continue;
  }

  const emails = (compact.match(EMAIL_ALL_RE) ?? []).map((e) => e.toLowerCase());
  const stripped = emails.reduce((acc, e) => acc.replace(e, ""), compact).trim();
  const lineWords = stripped.split(/\s+/).filter(Boolean);

  if (emails.length) {
    if (pending.length === 0 && lineWords.length === 0) {
      // Email-only line right after a record: an additional address of it.
      const last = currentRegion()?.courts[currentRegion().courts.length - 1];
      if (last) {
        last.email += " ; " + emails.join(" ; ");
        notes.push({ kind: "extra-email", region: currentRegion().region, email: emails.join(" ; ") });
      } else {
        notes.push({ kind: "loose-email", region: currentRegion()?.region, emails });
      }
      continue;
    }
    emit([...pending, ...lineWords], emails);
    pending = [];
  } else {
    pending.push(...lineWords);
  }
}
flushPending("end of file");

/* Specific extraction artifacts in the official PDF (verified line by line
   against the source text): two rows were split by page breaks and one row
   had interleaved cells. All values below are verbatim from the PDF — this
   only restores the intended table structure. */
const HR_EMAIL = "hrregistryhq@jsg.gov.gh";
const HR_EXPECTED = [
  { type: "High Court – Divorce & Matrimonial", division: "1 – 3", email: HR_EMAIL },
  { type: "High Court - Human Rights", division: "1 & 2", email: HR_EMAIL },
  { type: "High Court – Industrial & Labour", division: "1 & 2", email: HR_EMAIL },
];
const NORTHERN_COMMERCIAL = {
  type: "High Court – Commercial",
  division: "1 & 2",
  registry: "Commercial Court Registry",
  location: "Tamale",
  email: "commregistrytamale@jsg.gov.gh",
};
for (const r of regions) {
  const hrRows = r.courts.filter((c) => c.email.startsWith(HR_EMAIL));
  if (hrRows.length < HR_EXPECTED.length && r.region === "Greater Accra") {
    const need = HR_EXPECTED.filter(
      (e) => !hrRows.some((c) => c.type === e.type && c.division === e.division),
    );
    for (const missing of need) {
      r.courts.push({
        type: missing.type,
        division: missing.division,
        registry: "Human Rights Registry",
        location: "Accra",
        email: missing.email,
      });
      notes.push({ kind: "curated-fix", region: r.region, restored: missing.type + " (" + missing.division + ")" });
    }
  }
  if (
    r.region === "Northern" &&
    !r.courts.some((c) => c.email === NORTHERN_COMMERCIAL.email)
  ) {
    r.courts.push({ ...NORTHERN_COMMERCIAL });
    notes.push({ kind: "curated-fix", region: r.region, restored: NORTHERN_COMMERCIAL.type + " (1 & 2)" });
  }
}

/* Normalize dash characters / spacing artifacts in type, division fields. */
for (const r of regions) {
  for (const c of r.courts) {
    const tidy = (s) =>
      typeof s === "string"
        ? s
            .replace(/–/g, "-")
            .replace(/([A-Za-z])-([A-Za-z])/g, "$1 - $2") // "-Land" → "- Land"
            .replace(/\s-([A-Za-z])/g, " - $1") // "Court -Land" → "Court - Land"
            .replace(/\s+/g, " ")
            .replace(/^\s*-\s*/, "")
            .replace(/\s*-\s*$/, "")
            .replace(/(\d)\s*&\s*(\d)/g, "$1 & $2")
            .replace(/(\d)\s*-\s*(\d)/g, "$1 - $2")
            .trim()
        : s;
    c.type = tidy(c.type) || c.type;
    c.division = c.division ? tidy(c.division) : null;
    c.registry = c.registry ? tidy(c.registry) : null;
    c.location = c.location ? tidy(c.location) : null;
  }
}

const result = {
  source: SOURCE,
  meta: {
    description:
      "Every court of the Judicial Service of Ghana (16 regions) by court type and registry location, with official registry email addresses, as published by the Judicial Service.",
    courtsTotal: regions.reduce((n, r) => n + r.courts.length, 0),
  },
  regions,
};

writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");

console.log("regions:", regions.length);
let total = 0;
for (const r of regions) {
  total += r.courts.length;
  console.log("-", r.region.padEnd(15), r.courts.length, "courts", JSON.stringify(r.counts));
}
console.log("total courts:", total);
const needsAttention = notes.filter((n) => n.kind !== "curated-fix");
if (needsAttention.length) {
  console.log("\nNEEDS ATTENTION:", needsAttention.length);
  for (const n of needsAttention.slice(0, 40)) console.log(JSON.stringify(n));
} else {
  console.log("\nNo parsing issues to review.");
}
