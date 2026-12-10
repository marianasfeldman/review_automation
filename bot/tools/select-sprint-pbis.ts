import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { RULE_ID } from "../lib/constants.js";
import {
  gateVolumeOrAbort,
  selectSprintPbis,
  type InputCard,
} from "../lib/select-pbis.js";

const flowSeg = z.object({
  columnName: z.string(),
  enteredAt: z.string(),
  leftAt: z.string().nullable().optional(),
});

const cardSchema = z.object({
  cardId: z.string(),
  title: z.string(),
  columnName: z.string(),
  cardState: z.string().optional(),
  isBlocked: z.boolean().optional(),
  blockReason: z.string().nullable().optional(),
  firstStartTime: z.string().nullable().optional(),
  firstEndTime: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
  epicId: z.string().nullable().optional(),
  epicTitle: z.string().nullable().optional(),
  initiativeId: z.string().nullable().optional(),
  initiativeTitle: z.string().nullable().optional(),
  bauCrossHint: z.boolean().optional(),
  flow: z.array(flowSeg).optional(),
});

export default defineTool({
  description:
    "Deterministic Prompt v2 PBI selection + bucket classification. Hard-excludes Backlog and Ready to Archive. Pass normalized cards (from BM batches or fixtures). Returns Gate 0 JSON; aborts on Gate 1 volume failure.",
  effect: "read",
  inputSchema: z.object({
    sprintStart: z.string().describe("YYYY-MM-DD"),
    sprintEnd: z.string().describe("YYYY-MM-DD"),
    sprintStartIso: z.string(),
    sprintEndIso: z.string(),
    cards: z.array(cardSchema),
    minVolumeRatio: z.number().min(0).max(1).optional(),
  }),
  async execute(input) {
    const raw = selectSprintPbis({
      cards: input.cards as InputCard[],
      sprintStart: input.sprintStart,
      sprintEnd: input.sprintEnd,
      sprintStartIso: input.sprintStartIso,
      sprintEndIso: input.sprintEndIso,
    });
    const result = gateVolumeOrAbort(raw, input.minVolumeRatio ?? 0.5);
    if (result.abort) {
      return {
        ok: false as const,
        rule_id: RULE_ID,
        abort: result.abort,
        counts: result.counts,
        pbis: result.pbis,
      };
    }
    return {
      ok: true as const,
      rule_id: result.rule_id,
      sprintStart: result.sprintStart,
      sprintEnd: result.sprintEnd,
      counts: result.counts,
      pbis: result.pbis,
      pbisLength: result.pbis.length,
    };
  },
});
