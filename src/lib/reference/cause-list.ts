import causeListJson from "@/data/cause-list-koforidua-high-court-2026-12.json";

/**
 * Official cause list for High Court Three (3), Koforidua — week of
 * 14–18 December 2026, transcribed from the scanned court list
 * (`Adobe Scan 11 Dec 2026.pdf`). Printed spellings, stage wording and
 * numbering are preserved; quirks are recorded in the source metadata
 * instead of being silently corrected.
 */

export interface CauseListEntry {
  no: string;
  suitNo: string;
  plaintiff: string;
  defendant: string;
  stage: string;
  time?: string;
}

export interface CauseListGroup {
  judge: string;
  heading?: string;
  note?: string;
  entries: CauseListEntry[];
}

export interface CauseListDay {
  date: string;
  weekday: string;
  heading: string;
  groups: CauseListGroup[];
}

export interface CauseListSource {
  title: string;
  court: string;
  registry: string;
  region: string;
  division: string;
  stamp: string;
  periodStart: string;
  periodEnd: string;
  signedBy: string;
  document: string;
  captured: string;
  note: string;
  quirks: string[];
}

export function causeListSource(): CauseListSource {
  return causeListJson.source;
}

export function causeListDays(): CauseListDay[] {
  return [...(causeListJson.days as CauseListDay[])].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

export function causeListEntries(day: CauseListDay): CauseListEntry[] {
  return day.groups.flatMap((g) => g.entries);
}

export function causeListTotal(days: CauseListDay[] = causeListDays()): number {
  return days.reduce((n, day) => n + causeListEntries(day).length, 0);
}

/** Calendar date (YYYY-MM-DD) in Africa/Accra for an instant. */
export function todayInAccra(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

export function formatCauseListDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  if (!y || !m || !d) return date;
  return `${d} ${months[m - 1]} ${y}`;
}

export function causeListPeriodLabel(
  source: CauseListSource = causeListSource(),
): string {
  const start = formatCauseListDate(source.periodStart);
  const end = formatCauseListDate(source.periodEnd);
  return start === end ? start : `${start} – ${end}`;
}

/** Days whose sittings are today or later in Africa/Accra. */
export function upcomingCauseListDays(
  today: string = todayInAccra(),
  days: CauseListDay[] = causeListDays(),
): CauseListDay[] {
  return days.filter((day) => day.date >= today);
}

export function isCauseListDayPast(
  day: CauseListDay,
  today: string = todayInAccra(),
): boolean {
  return day.date < today;
}

export interface CauseListSitting extends CauseListEntry {
  date: string;
  weekday: string;
  dayHeading: string;
  judge: string;
  groupHeading?: string;
}

/** Flattened entries for a day or list of days. */
export function flattenCauseListDays(days: CauseListDay[]): CauseListSitting[] {
  return days.flatMap((day) =>
    day.groups.flatMap((group) =>
      group.entries.map((entry) => ({
        ...entry,
        date: day.date,
        weekday: day.weekday,
        dayHeading: day.heading,
        judge: group.judge,
        groupHeading: group.heading,
      })),
    ),
  );
}

/** Upcoming sittings, soonest first (for the home page). */
export function upcomingCauseListSittings(
  today: string = todayInAccra(),
  limit?: number,
): CauseListSitting[] {
  const rows = flattenCauseListDays(upcomingCauseListDays(today));
  return limit ? rows.slice(0, limit) : rows;
}

/** Case-insensitive search across the published list. */
export function searchCauseListDays(
  q: string,
  days: CauseListDay[] = causeListDays(),
): CauseListDay[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return days;
  return days
    .map((day) => {
      const dayMatches = `${day.heading} ${day.weekday} ${day.date}`
        .toLowerCase()
        .includes(needle);
      const groups = day.groups
        .map((group) => {
          const groupMatches = `${group.judge} ${group.heading ?? ""}`
            .toLowerCase()
            .includes(needle);
          if (dayMatches || groupMatches) return group;
          const entries = group.entries.filter((entry) =>
            `${entry.no} ${entry.suitNo} ${entry.plaintiff} ${entry.defendant} ${entry.stage} ${entry.time ?? ""}`
              .toLowerCase()
              .includes(needle),
          );
          return { ...group, entries };
        })
        .filter((group) => group.entries.length > 0 || (dayMatches && group.entries.length === 0));
      return { ...day, groups };
    })
    .filter((day) => day.groups.length > 0);
}
