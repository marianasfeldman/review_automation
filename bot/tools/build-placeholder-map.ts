import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import type { SelectedPbi } from "../lib/select-pbis.js";

const pbiSchema = z.object({
  cardId: z.string(),
  title: z.string(),
  columnName: z.string(),
  bucket: z.enum(["entregas", "downstream", "upstream", "bloqueios", "bau_cross"]),
  owner: z.string().nullable(),
  epicId: z.string().nullable(),
  epicTitle: z.string().nullable(),
  initiativeId: z.string().nullable(),
  initiativeTitle: z.string().nullable(),
  isBlocked: z.boolean(),
  blockReason: z.string().nullable(),
  firstStartTime: z.string().nullable(),
  firstEndTime: z.string().nullable(),
  leadTimeDays: z.number().nullable(),
  statusLine: z.string(),
  activityLine: z.string(),
});

type InitiativeRow = {
  initiativeTitle: string;
  epicTitle: string;
  epicId: string | null;
  epicPct: number | null;
  countIndex: number;
};

/**
 * Build replaceAllText map for template 07/12 (MVP v3/v4):
 * ACTIVITIES = name + STATUS + LEAD TIME; BLOCKED block; Entregas/Próximos = XXX; no O QUE; no CR/PR.
 */
export default defineTool({
  description:
    "Build Google Slides replaceAllText placeholder map from selection JSON + epic % map. MVP: no O QUE, no CR/PR. Saves target folder id for Drive copy.",
  effect: "read",
  inputSchema: z.object({
    sprintLabel: z.string(),
    pbis: z.array(pbiSchema),
    epicPctById: z.record(z.string(), z.number()).optional(),
    driveFolderId: z.string().optional(),
  }),
  async execute(input) {
    const pbis = input.pbis as SelectedPbi[];
    const epicPct = input.epicPctById ?? {};

    const initiativeOrder: InitiativeRow[] = [];
    const seenInit = new Set<string>();
    for (const p of pbis) {
      if (p.bucket === "bau_cross") continue;
      const key = p.initiativeId || p.initiativeTitle || p.epicId || p.epicTitle || "";
      if (!key || seenInit.has(key)) continue;
      seenInit.add(key);
      initiativeOrder.push({
        initiativeTitle: p.initiativeTitle || "—",
        epicTitle: p.epicTitle || "—",
        epicId: p.epicId,
        epicPct: p.epicId != null && epicPct[p.epicId] != null ? epicPct[p.epicId]! : null,
        countIndex: initiativeOrder.length + 1,
      });
    }

    const hasBau = pbis.some((p) => p.bucket === "bau_cross");
    if (hasBau) {
      initiativeOrder.push({
        initiativeTitle: "BAU/CROSS",
        epicTitle: "—",
        epicId: null,
        epicPct: null,
        countIndex: initiativeOrder.length + 1,
      });
    }

    const objMax = Math.min(7, initiativeOrder.length);
    const replacements: Record<string, string> = {
      "{{SPRINT_LABEL}}": input.sprintLabel,
      "{{OBJ_MAX_COUNT}}": String(objMax),
    };

    for (let i = 1; i <= 7; i += 1) {
      const row = initiativeOrder[i - 1];
      replacements[`{{OBJ_${i}_COUNT}}`] = row ? String(i) : "";
      replacements[`{{OBJ_${i}_INITIATIVE}}`] = row?.initiativeTitle ?? "";
      replacements[`{{OBJ_${i}_EPIC}}`] = row?.epicTitle ?? "";
    }

    const byOwner = new Map<string, SelectedPbi[]>();
    for (const p of pbis) {
      const owner = p.owner || "sem-owner";
      const list = byOwner.get(owner) ?? [];
      list.push(p);
      byOwner.set(owner, list);
    }

    const ownerBlocks: Array<{
      owner: string;
      activitiesBlock: string;
      blockedBlock: string;
      epicPct: string;
    }> = [];

    for (const [owner, cards] of byOwner) {
      const activities = cards
        .filter((c) => c.bucket !== "bloqueios")
        .map((c) => c.activityLine)
        .join("\n\n");
      const blocked = cards.filter((c) => c.isBlocked || c.bucket === "bloqueios");
      const blockedBlock =
        blocked.length === 0
          ? "XXX"
          : blocked
              .map((c) => `${c.title}\nMotivo: ${c.blockReason || "—"}`)
              .join("\n\n");
      const epicIds = [...new Set(cards.map((c) => c.epicId).filter(Boolean))] as string[];
      const pct =
        epicIds.length === 1 && epicPct[epicIds[0]!] != null
          ? String(Math.round(epicPct[epicIds[0]!]!))
          : "—";
      ownerBlocks.push({
        owner,
        activitiesBlock: activities || "XXX",
        blockedBlock,
        epicPct: pct,
      });
    }

    return {
      ok: true as const,
      driveFolderId: input.driveFolderId ?? "1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3",
      templateNotes:
        "Copy template into driveFolderId, then replaceAllText in one/few batchUpdates. Keep Entregas/Próximos as XXX. No O QUE. No CR/PR.",
      objectiveSlotsUsed: objMax,
      replacements,
      ownerBlocks,
      deliverablesAndNextSteps: "XXX",
    };
  },
});
