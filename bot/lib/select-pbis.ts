import {
  DEV_COLUMN_FRAGMENTS,
  EXCLUDED_COLUMNS,
  RULE_ID,
} from "./constants.js";

export type FlowSegment = {
  columnName: string;
  enteredAt: string; // ISO
  leftAt?: string | null;
};

export type InputCard = {
  cardId: string;
  title: string;
  columnName: string;
  cardState?: "active" | "archived" | string;
  isBlocked?: boolean;
  blockReason?: string | null;
  firstStartTime?: string | null;
  firstEndTime?: string | null;
  owner?: string | null;
  epicId?: string | null;
  epicTitle?: string | null;
  initiativeId?: string | null;
  initiativeTitle?: string | null;
  /** True when classified BAU/CROSS/PR/CR by tag/prefix (optional). */
  bauCrossHint?: boolean;
  flow?: FlowSegment[];
};

export type Bucket =
  | "entregas"
  | "downstream"
  | "upstream"
  | "bloqueios"
  | "bau_cross";

export type SelectedPbi = {
  cardId: string;
  title: string;
  columnName: string;
  bucket: Bucket;
  owner: string | null;
  epicId: string | null;
  epicTitle: string | null;
  initiativeId: string | null;
  initiativeTitle: string | null;
  isBlocked: boolean;
  blockReason: string | null;
  firstStartTime: string | null;
  firstEndTime: string | null;
  leadTimeDays: number | null;
  statusLine: string;
  activityLine: string;
};

export type SelectionCounts = {
  candidatos_flow: number;
  com_epico: number;
  bau_cross: number;
  entregas: number;
  downstream: number;
  upstream: number;
  bloqueios: number;
  omitidos_backlog: number;
  omitidos_ready_to_archive: number;
  omitidos_archived: number;
};

export type SelectionResult = {
  rule_id: typeof RULE_ID;
  sprintStart: string;
  sprintEnd: string;
  counts: SelectionCounts;
  pbis: SelectedPbi[];
  abort?: string;
};

function norm(s: string): string {
  return s.trim().toLowerCase();
}

function isExcludedColumn(columnName: string): "backlog" | "ready_to_archive" | null {
  const n = norm(columnName);
  if (n === "backlog" || n.includes("backlog")) return "backlog";
  if (n === "ready to archive" || n.includes("ready to archive")) {
    return "ready_to_archive";
  }
  for (const ex of EXCLUDED_COLUMNS) {
    if (n === ex) {
      return ex === "backlog" ? "backlog" : "ready_to_archive";
    }
  }
  return null;
}

function isDevColumn(name: string): boolean {
  const n = norm(name);
  return DEV_COLUMN_FRAGMENTS.some((f) => n.includes(f));
}

function isDownstreamNow(columnName: string): boolean {
  const n = norm(columnName);
  return (
    n.includes("downstream") ||
    n.includes("in progress") ||
    n.includes("doing") ||
    n.includes("desenvolvimento")
  );
}

function isUpstreamNow(columnName: string): boolean {
  const n = norm(columnName);
  return n.includes("upstream") || n.includes("requested");
}

function overlapsWindow(
  enteredAt: string,
  leftAt: string | null | undefined,
  sprintStartIso: string,
  sprintEndIso: string,
): boolean {
  const start = Date.parse(enteredAt);
  const end = leftAt ? Date.parse(leftAt) : Date.parse(sprintEndIso);
  const w0 = Date.parse(sprintStartIso);
  const w1 = Date.parse(sprintEndIso);
  if (Number.isNaN(start) || Number.isNaN(w0) || Number.isNaN(w1)) return false;
  const segEnd = Number.isNaN(end) ? w1 : end;
  return start <= w1 && segEnd >= w0;
}

function wasInDevInWindow(
  card: InputCard,
  sprintStartIso: string,
  sprintEndIso: string,
): boolean {
  if (card.flow && card.flow.length > 0) {
    return card.flow.some(
      (seg) =>
        isDevColumn(seg.columnName) &&
        overlapsWindow(seg.enteredAt, seg.leftAt, sprintStartIso, sprintEndIso),
    );
  }
  if (card.firstEndTime) {
    const t = Date.parse(card.firstEndTime);
    const w0 = Date.parse(sprintStartIso);
    const w1 = Date.parse(sprintEndIso);
    if (!Number.isNaN(t) && t >= w0 && t <= w1) return true;
  }
  if (isDownstreamNow(card.columnName) || isUpstreamNow(card.columnName)) {
    return true;
  }
  return false;
}

function inIsoWindow(iso: string | null | undefined, startIso: string, endIso: string): boolean {
  if (!iso) return false;
  const t = Date.parse(iso);
  return !Number.isNaN(t) && t >= Date.parse(startIso) && t <= Date.parse(endIso);
}

function leadTimeDays(card: InputCard, asOfIso: string): number | null {
  const start = card.firstStartTime ? Date.parse(card.firstStartTime) : NaN;
  if (Number.isNaN(start)) return null;
  const end = card.firstEndTime ? Date.parse(card.firstEndTime) : Date.parse(asOfIso);
  if (Number.isNaN(end)) return null;
  const days = Math.max(0, Math.ceil((end - start) / 86_400_000));
  return days;
}

function hasEpic(card: InputCard): boolean {
  return Boolean(card.epicId || card.epicTitle);
}

function isBauCross(card: InputCard): boolean {
  if (hasEpic(card)) return false;
  if (card.bauCrossHint) return true;
  const t = card.title;
  return /\[(bau|cross|pr|cr)\]/i.test(t) || /\b(bau|cross)\b/i.test(t) || true;
}

function classifyBucket(
  card: InputCard,
  sprintStartIso: string,
  sprintEndIso: string,
): Bucket {
  if (card.isBlocked) return "bloqueios";
  if (!hasEpic(card) && isBauCross(card)) return "bau_cross";
  if (inIsoWindow(card.firstEndTime, sprintStartIso, sprintEndIso)) return "entregas";
  if (isDownstreamNow(card.columnName)) return "downstream";
  if (isUpstreamNow(card.columnName)) return "upstream";
  return "downstream";
}

function activityLine(card: InputCard, lead: number | null): string {
  const status = card.isBlocked
    ? `${card.columnName} · BLOQUEADO`
    : card.columnName;
  const lt = lead === null ? "—" : String(lead);
  return `${card.title}\nSTATUS: ${status}\nLEAD TIME: ${lt}d`;
}

/**
 * Deterministic Prompt v2 selection + bucket classification.
 * Hard-excludes Backlog and Ready to Archive before flow rules.
 */
export function selectSprintPbis(input: {
  cards: InputCard[];
  sprintStart: string;
  sprintEnd: string;
  sprintStartIso: string;
  sprintEndIso: string;
}): SelectionResult {
  const counts: SelectionCounts = {
    candidatos_flow: 0,
    com_epico: 0,
    bau_cross: 0,
    entregas: 0,
    downstream: 0,
    upstream: 0,
    bloqueios: 0,
    omitidos_backlog: 0,
    omitidos_ready_to_archive: 0,
    omitidos_archived: 0,
  };

  const selected: SelectedPbi[] = [];
  const seen = new Set<string>();

  for (const card of input.cards) {
    if (seen.has(card.cardId)) continue;
    seen.add(card.cardId);

    if (card.cardState === "archived") {
      counts.omitidos_archived += 1;
      continue;
    }

    const excluded = isExcludedColumn(card.columnName);
    if (excluded === "backlog") {
      counts.omitidos_backlog += 1;
      continue;
    }
    if (excluded === "ready_to_archive") {
      counts.omitidos_ready_to_archive += 1;
      continue;
    }

    if (!wasInDevInWindow(card, input.sprintStartIso, input.sprintEndIso)) {
      continue;
    }

    counts.candidatos_flow += 1;
    const bucket = classifyBucket(card, input.sprintStartIso, input.sprintEndIso);
    if (hasEpic(card)) counts.com_epico += 1;
    if (bucket === "bau_cross") counts.bau_cross += 1;
    if (bucket === "entregas") counts.entregas += 1;
    if (bucket === "downstream") counts.downstream += 1;
    if (bucket === "upstream") counts.upstream += 1;
    if (bucket === "bloqueios") counts.bloqueios += 1;

    const lead = leadTimeDays(card, input.sprintEndIso);
    const statusLine = card.isBlocked
      ? `${card.columnName} · BLOQUEADO`
      : card.columnName;

    selected.push({
      cardId: card.cardId,
      title: card.title,
      columnName: card.columnName,
      bucket,
      owner: card.owner ?? null,
      epicId: card.epicId ?? null,
      epicTitle: card.epicTitle ?? null,
      initiativeId: card.initiativeId ?? null,
      initiativeTitle: card.initiativeTitle ?? null,
      isBlocked: Boolean(card.isBlocked),
      blockReason: card.blockReason ?? null,
      firstStartTime: card.firstStartTime ?? null,
      firstEndTime: card.firstEndTime ?? null,
      leadTimeDays: lead,
      statusLine,
      activityLine: activityLine(card, lead),
    });
  }

  return {
    rule_id: RULE_ID,
    sprintStart: input.sprintStart,
    sprintEnd: input.sprintEnd,
    counts,
    pbis: selected,
  };
}

/** Gate 1 helper: fail when selected volume is far below flow candidates. */
export function gateVolumeOrAbort(result: SelectionResult, minRatio = 0.5): SelectionResult {
  const { counts } = result;
  const bucketSum =
    counts.entregas + counts.downstream + counts.upstream + counts.bloqueios + counts.bau_cross;
  if (counts.candidatos_flow > 0 && bucketSum < counts.candidatos_flow * minRatio) {
    return {
      ...result,
      abort: `Gate 1: bucket sum ${bucketSum} < ${minRatio * 100}% of candidatos_flow ${counts.candidatos_flow}`,
    };
  }
  if (result.rule_id !== RULE_ID) {
    return { ...result, abort: `Gate 0: rule_id must be ${RULE_ID}` };
  }
  return result;
}
