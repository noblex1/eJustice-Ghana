import feesJson from "@/data/ci86-fees.json";

/**
 * Statutory court fees under the Civil Proceedings (Fees and Allowances)
 * (Amendment) Rules, 2014 (C.I. 86), in force from 26 February 2015.
 * The schedule replaces the Schedule to C.I. 55 (2007). Figures are
 * transcribed as published; entries flagged `quirk` repeat typographical
 * or numbering inconsistencies in the source table.
 */

export interface FeeItem {
  no: string;
  description: string;
  /** Fee in Ghana cedis for fixed-fee items. */
  fee?: number;
  /** Published rate wording for percentage/relative fees. */
  feeText?: string;
  note?: string;
  quirk?: boolean;
}

export interface FeePart {
  title: string;
  items: FeeItem[];
}

export interface FeeSchedule {
  id: string;
  schedule: string;
  rule: string;
  title: string;
  parts: FeePart[];
}

export type WritFeeLevel = "district" | "circuit-high" | "commercial";

export interface WritBand {
  min: number | null;
  max: number | null;
  fee: number;
  text: string;
  quirk?: boolean;
}

export interface WritFeeTable {
  label: string;
  scheduleId: string;
  itemNo: string;
  bands: WritBand[];
}

export interface WritFeeResult {
  level: WritFeeLevel;
  label: string;
  fee: number;
  band: WritBand;
  /** True when more than one published band overlaps the claim value. */
  ambiguous: boolean;
  /** The other overlapping bands, if any. */
  alternatives: WritBand[];
}

interface FeesData {
  source: {
    title: string;
    instrument: string;
    publisher: string;
    made: string;
    inForce: string;
    replaces: string;
    captured: string;
    note: string;
  };
  meta: {
    currency: string;
    description: string;
    disclaimer: string;
  };
  schedules: FeeSchedule[];
  writFees: Record<WritFeeLevel, WritFeeTable>;
}

const data = feesJson as unknown as FeesData;

export function feesSource() {
  return data.source;
}

export function feesMeta() {
  return data.meta;
}

export function feeSchedules(): FeeSchedule[] {
  return data.schedules;
}

export function getFeeSchedule(id: string): FeeSchedule | undefined {
  return data.schedules.find((s) => s.id === id);
}

export interface FeeSearchHit {
  scheduleId: string;
  scheduleTitle: string;
  scheduleLabel: string;
  partTitle: string;
  item: FeeItem;
}

/** Flat search across every schedule, part and item. */
export function searchFees(q: string, scheduleId?: string): FeeSearchHit[] {
  const needle = q.trim().toLowerCase();
  const hits: FeeSearchHit[] = [];
  for (const schedule of data.schedules) {
    if (scheduleId && schedule.id !== scheduleId) continue;
    for (const part of schedule.parts) {
      for (const item of part.items) {
        if (
          !needle ||
          [schedule.title, schedule.schedule, part.title, item.no, item.description, item.feeText, item.note]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle))
        ) {
          hits.push({
            scheduleId: schedule.id,
            scheduleTitle: schedule.title,
            scheduleLabel: `${schedule.schedule} · ${schedule.rule}`,
            partTitle: part.title,
            item,
          });
        }
      }
    }
  }
  return hits;
}

export function writFeeTables(): Array<{ id: WritFeeLevel; label: string; bands: WritBand[] }> {
  return (Object.keys(data.writFees) as WritFeeLevel[]).map((id) => ({
    id,
    label: data.writFees[id].label,
    bands: data.writFees[id].bands,
  }));
}

/**
 * Looks up the C.I. 86 writ-of-summons fee for a claim value at a court
 * level. Returns null for invalid amounts or when the amount falls outside
 * the published bands (for example the Circuit/High Court schedule starts
 * above GH¢5,000.00). Where published bands overlap, the band printed first
 * wins and `ambiguous` is set with the alternatives.
 */
export function writFeeFor(
  level: WritFeeLevel,
  claim: number,
): WritFeeResult | null {
  const table = data.writFees[level];
  if (!table || !Number.isFinite(claim) || claim < 0) return null;
  const matches = table.bands.filter(
    (b) =>
      (b.min === null || claim > b.min) &&
      (b.max === null || claim <= b.max),
  );
  if (matches.length === 0) return null;
  const [band, ...rest] = matches;
  return {
    level,
    label: table.label,
    fee: band.fee,
    band,
    ambiguous: rest.length > 0,
    alternatives: rest,
  };
}

/** Formats a cedis amount with thousands separators, e.g. 12000 -> "GH¢12,000.00". */
export function formatCedis(amount: number): string {
  const fixed = Number.isFinite(amount) ? amount : 0;
  return `GH¢${fixed.toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
