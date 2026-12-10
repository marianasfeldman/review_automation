import { TIMEZONE } from "./constants.js";

export type SprintDef = {
  id: string;
  label: string;
  start: string; // YYYY-MM-DD America/Sao_Paulo
  end: string; // YYYY-MM-DD inclusive
};

/** Confirmed sprint calendar (America/Sao_Paulo calendar dates). */
export const SPRINTS: SprintDef[] = [
  { id: "23/2026", label: "Sprint 23/2026", start: "2026-11-09", end: "2026-11-19" },
  { id: "24/2026", label: "Sprint 24/2026", start: "2026-11-23", end: "2026-12-04" },
  { id: "25/2026", label: "Sprint 25/2026", start: "2026-12-07", end: "2026-12-23" },
  { id: "01/2027", label: "Sprint 01/2027", start: "2027-01-04", end: "2027-01-15" },
];

export type SprintWindow = {
  timezone: typeof TIMEZONE;
  sprintId: string;
  label: string;
  sprintStart: string;
  sprintEnd: string;
  sprintStartIso: string;
  sprintEndIso: string;
  asOfDate: string;
  matchedBy: "explicit_id" | "as_of_date" | "latest_ended";
};

function ymdInSaoPaulo(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Compare YYYY-MM-DD as calendar dates (lexicographic works). */
function cmpYmd(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function toStartIso(ymd: string): string {
  // America/Sao_Paulo is UTC-3 year-round (no DST).
  return `${ymd}T00:00:00.000-03:00`;
}

function toEndIso(ymd: string): string {
  return `${ymd}T23:59:59.999-03:00`;
}

function pack(s: SprintDef, asOfDate: string, matchedBy: SprintWindow["matchedBy"]): SprintWindow {
  return {
    timezone: TIMEZONE,
    sprintId: s.id,
    label: s.label,
    sprintStart: s.start,
    sprintEnd: s.end,
    sprintStartIso: toStartIso(s.start),
    sprintEndIso: toEndIso(s.end),
    asOfDate,
    matchedBy,
  };
}

/**
 * Resolve sprint window. Prefer explicit sprintId; else the sprint containing
 * asOfDate; else the latest sprint that has already ended on/before asOfDate.
 */
export function computeSprintWindow(input: {
  sprintId?: string;
  asOf?: string;
}): SprintWindow {
  const asOfDate = input.asOf ? input.asOf.slice(0, 10) : ymdInSaoPaulo(new Date());

  if (input.sprintId) {
    const found = SPRINTS.find((s) => s.id === input.sprintId || s.label.includes(input.sprintId!));
    if (!found) {
      throw new Error(`Unknown sprintId: ${input.sprintId}`);
    }
    return pack(found, asOfDate, "explicit_id");
  }

  const containing = SPRINTS.find(
    (s) => cmpYmd(s.start, asOfDate) <= 0 && cmpYmd(asOfDate, s.end) <= 0,
  );
  if (containing) {
    return pack(containing, asOfDate, "as_of_date");
  }

  const ended = [...SPRINTS]
    .filter((s) => cmpYmd(s.end, asOfDate) <= 0)
    .sort((a, b) => cmpYmd(b.end, a.end));
  if (ended[0]) {
    return pack(ended[0], asOfDate, "latest_ended");
  }

  return pack(SPRINTS[0]!, asOfDate, "as_of_date");
}
