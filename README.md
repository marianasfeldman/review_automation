# review_automation

Automação do material de review da squad de lançamentos.

Agent SDK slug: `sprint-review-businessmap-lancamentos` (pasta = raiz deste repo).

## Pipeline

Businessmap (read) → seleção Prompt v2 → Google Slides (pasta Drive `1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3`) → DM Slack Mari.

## Checks locais

```bash
npx --yes "@grok/agent-sdk@0.7.8" validate --dir .
npx tsc --noEmit -p .
npx --yes "@grok/agent-sdk@0.7.8" tool call compute-sprint-window --dir . --input '{"sprintId":"24/2026"}'
npx --yes "@grok/agent-sdk@0.7.8" eval --dir . --list
```

## Slack channel

Ainda falta `npx --yes "@grok/agent-sdk@0.7.8" slack create --dir . --name "Sprint Review Lançamentos"` (login Cursor + wizard). Até lá, DM via connector Slack em `notify-mari`.
