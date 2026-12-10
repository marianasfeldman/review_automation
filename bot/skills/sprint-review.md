---
name: sprint-review
description: Squad Lançamentos Sprint Review — Businessmap → Google Slides → DM Mari
---

# Sprint Review — Squad Lançamentos (MVP v1)

## Authority

1. Prompt v2 Drive `1nMngeTN1Y4olyci0L2B8fBETRMZsyhH5wLqNtPJw5TM`
2. This skill + `rule_id = prompt-v2-flow-dev-window`
3. Preferências: excluir **Backlog** e **Ready to Archive**; pasta Drive `1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3`

## IDs

| Item | Value |
| --- | --- |
| Board | `1426` |
| PBI lane AE | `20514` |
| Template Slides | `1UmJR0K_M9oXMoiPTkGdyBm8vHLVXEYz3Qkzi1oP_9Rk` |
| Output folder | `1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3` |
| Mari Slack | `U04KJD1ULQ1` |
| TZ | `America/Sao_Paulo` |

## Pipeline (econômico)

1. `compute-sprint-window`
2. BM **batches only** (`search` / `get_card_*_batch`). Filter Out Backlog + Ready to Archive + archived **before** flow history.
3. `select-sprint-pbis` → Gate 0 JSON. Abort if `ok=false`.
4. Epic `%`: unique `epic_id` → one details batch (`child_cards_progress`).
5. `build-placeholder-map`
6. Drive `copy_file` into output folder → Slides `replaceAllText` / `batchUpdate` (≤3 calls). Style 8pt only if needed.
7. `notify-mari` with link + counts.

Target: ~15–20 useful tool/MCP calls per Friday run.

## Selection (do not weaken)

- Include if flow overlap with Dev/Downstream/In Progress/Doing in sprint window (Prompt v2).
- Buckets exclusive: entregas · downstream · upstream · bloqueios · bau_cross.
- Never use `first_end` alone as the selection rule.
- `entregas_only` shortcut only if Mari says so explicitly in chat.

## MVP slide format

- `{{ACTIVITIES_BLOCK}}`: full card name + STATUS (column) + LEAD TIME (days); blank line between cards; **no O QUE**
- `{{BLOCKED_ACTIVITIES_BLOCK}}`: blocked name + reason, else `XXX`
- Entregas / Próximos: `XXX`
- **No CR/PR Slack metrics in v1**
- Objetivo: `OBJ_1..7_*` + `OBJ_MAX_COUNT`; `EPIC_PCT` integer or `—`

## Safety

- Businessmap: **read only** (writes disallowed on connector).
- Slack: DM Mari only — never public channels.
- Slides/auth failure → loud failure via `notify-mari` + textFallback; never silent partial success.
- Gate 3: if downstream expected > 0 and `counts.downstream == 0` → failure DM.

## Out of scope (hillclimb)

O QUE enrichment, STATUS CR/prod phrases, CR/PR Slack on BAU/CROSS slides.
