import { defineSchedule } from "@grok/agent-sdk/schedules";

/**
 * Friday 09:00 America/Sao_Paulo = 12:00 UTC (SP is UTC-3 year-round).
 * Cron is evaluated in UTC by the Agent SDK.
 */
export default defineSchedule({
  cron: "0 12 * * 5",
  markdown: `Run the Squad Lançamentos Sprint Review pipeline now (scheduled Friday 09:00 America/Sao_Paulo).

Follow skill sprint-review. Use tools in order:
1) compute-sprint-window (asOf = today in America/Sao_Paulo)
2) Fetch BM cards with MCP batches only (lane AE 20514, active). Never write to Businessmap.
3) Normalize cards → select-sprint-pbis. If ok=false / abort → notify-mari failure with counts; stop.
4) Dedupe epic ids → fetch child_cards_progress once per epic.
5) build-placeholder-map
6) Drive copy template into folder 1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3 → Google Slides replaceAllText in ≤3 batch calls
7) notify-mari success with link + Gate 0 counts

MVP slide: name + STATUS + LEAD TIME; BLOCKED_ACTIVITIES_BLOCK; Entregas/Próximos=XXX; no O QUE; no CR/PR Slack.
Hard-exclude Backlog and Ready to Archive.
DM only U04KJD1ULQ1. Never post to public channels.
If Slides fails: notify-mari failure with textFallback review — do not claim success.`,
});
