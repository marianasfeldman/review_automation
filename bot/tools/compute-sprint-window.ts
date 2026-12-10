import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { computeSprintWindow } from "../lib/sprint-calendar.js";

export default defineTool({
  description:
    "Resolve the Squad Lançamentos sprint id and America/Sao_Paulo window (start/end ISO). Call before selecting PBIs.",
  effect: "read",
  inputSchema: z.object({
    sprintId: z
      .string()
      .optional()
      .describe('Optional explicit id like "24/2026" or "25/2026".'),
    asOf: z
      .string()
      .optional()
      .describe("Optional YYYY-MM-DD or ISO date in America/Sao_Paulo context."),
  }),
  async execute(input) {
    try {
      const window = computeSprintWindow({
        sprintId: input.sprintId,
        asOf: input.asOf,
      });
      return { ok: true as const, window };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
});
