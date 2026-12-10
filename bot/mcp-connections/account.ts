import { defineConnection } from "@grok/agent-sdk/connections";
import { BM_WRITE_TOOLS } from "../lib/constants.js";

/**
 * Cursor account connectors used by the Sprint Review agent.
 * BM writes are disallowed. Drive copy + Slides edit + Slack DM stay available.
 */
export default defineConnection({
  cursorAccount: true,
  servers: ["GB Businessmap", "Google-drive", "Google-slides", "Slack"],
  advertiseTools: true,
  disallowedTools: [...BM_WRITE_TOOLS],
});
