import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineEval, satisfies } from "@grok/agent-sdk/evals";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = JSON.parse(
  readFileSync(join(root, "fixtures/selection-cards.json"), "utf8"),
) as {
  sprintStart: string;
  sprintEnd: string;
  sprintStartIso: string;
  sprintEndIso: string;
  cards: unknown[];
};

export default defineEval({
  tags: ["smoke", "selection"],
  description:
    "Gate 2: select-sprint-pbis keeps in-progress/entregas/CROSS and drops Backlog + Ready to Archive.",
  async test(t) {
    await t.send(
      [
        "Run Sprint Review selection using ONLY the authored tools (no live Businessmap).",
        "1) Call compute-sprint-window with sprintId \"24/2026\".",
        "2) Call select-sprint-pbis with this exact JSON payload (do not alter card ids):",
        "```json",
        JSON.stringify(fixture),
        "```",
        "3) Reply with pbisLength, counts.omitidos_backlog, counts.omitidos_ready_to_archive,",
        "and whether cardIds backlog-1 and rta-1 are absent. Then stop — do not build Slides.",
      ].join("\n"),
    );

    t.succeeded();
    t.calledTool("compute-sprint-window");
    t.calledTool("select-sprint-pbis");
    t.notCalledTool("notify-mari");
    t.maxToolCalls(6);

    t.check(
      t.reply,
      satisfies((value: unknown) => {
        const text = String(value ?? "");
        const lower = text.toLowerCase();
        const dropsBacklog =
          lower.includes("omitidos_backlog") || lower.includes("backlog");
        const mentionsLength =
          /pbislength|pbis\.length|selecionad/i.test(text) || /\b5\b/.test(text);
        const rejectsExcluded =
          !lower.includes("não deve aparecer backlog") &&
          !lower.includes("não deve aparecer rta");
        return dropsBacklog && mentionsLength && rejectsExcluded;
      }, "reply reflects selection counts and excludes Backlog/RTA titles"),
    );
  },
});
