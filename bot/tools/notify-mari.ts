import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { MARI_SLACK_USER_ID } from "../lib/constants.js";

export default defineTool({
  description:
    "DM Mari Feldman on Slack with Sprint Review success or failure. Always include Gate 0 counts. Never post to public channels. On Slides failure, include the text review body.",
  effect: "write",
  dryRunResult: {
    sent: false,
    dryRun: true,
    channelId: MARI_SLACK_USER_ID,
  },
  inputSchema: z.object({
    status: z.enum(["success", "failure"]),
    presentationUrl: z.string().optional(),
    presentationId: z.string().optional(),
    sprintLabel: z.string(),
    counts: z.record(z.string(), z.number()),
    errorMessage: z.string().optional(),
    textFallback: z.string().optional(),
  }),
  async execute(input, ctx) {
    if (ctx.session.purpose === "eval") {
      return {
        sent: false,
        reason: "eval",
        channelId: MARI_SLACK_USER_ID,
        status: input.status,
      };
    }

    const countLines = Object.entries(input.counts)
      .map(([k, v]) => `• ${k}: ${v}`)
      .join("\n");

    const header =
      input.status === "success"
        ? `✅ *Sprint Review ${input.sprintLabel}*`
        : `❌ *Sprint Review ${input.sprintLabel} — falha*`;

    const parts = [
      header,
      input.presentationUrl ? `Apresentação: ${input.presentationUrl}` : null,
      input.presentationId ? `ID: \`${input.presentationId}\`` : null,
      `*Contagens (Gate 0)*\n${countLines}`,
      input.errorMessage ? `*Erro:* ${input.errorMessage}` : null,
      input.textFallback ? `*Fallback texto:*\n${input.textFallback}` : null,
      "_Agente sprint-review-businessmap-lancamentos_",
    ].filter(Boolean);

    const message = parts.join("\n\n");

    try {
      const result = await ctx.host.mcp.callTool("Slack", "slack_send_message", {
        channel_id: MARI_SLACK_USER_ID,
        message,
      });
      const text = result.content
        .map((part) => (part.type === "text" ? part.text : ""))
        .filter(Boolean)
        .join("\n");
      return {
        sent: !result.isError,
        channelId: MARI_SLACK_USER_ID,
        status: input.status,
        mcpOk: !result.isError,
        mcpText: text || null,
      };
    } catch (err) {
      return {
        sent: false as const,
        channelId: MARI_SLACK_USER_ID,
        status: input.status,
        error: err instanceof Error ? err.message : String(err),
        messageDraft: message,
      };
    }
  },
});
