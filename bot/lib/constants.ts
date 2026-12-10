/** IDs and fixed config for Squad Lançamentos Sprint Review (MVP v1). */

export const RULE_ID = "prompt-v2-flow-dev-window" as const;

export const BOARD_ID = 1426;
export const LANE_AE_ID = 20514;
export const EPIC_WORKFLOW_ID = 4873;
export const EPIC_LANE_ID = 7139;
export const PBI_WORKFLOW_ID = 4875;

export const TEMPLATE_PRESENTATION_ID =
  "1UmJR0K_M9oXMoiPTkGdyBm8vHLVXEYz3Qkzi1oP_9Rk";
export const DRIVE_OUTPUT_FOLDER_ID = "1n9C2Oo5kOBLz8RUs465bVb3QoMekneH3";
export const PROMPT_V2_DOC_ID = "1nMngeTN1Y4olyci0L2B8fBETRMZsyhH5wLqNtPJw5TM";

export const MARI_SLACK_USER_ID = "U04KJD1ULQ1";
export const TIMEZONE = "America/Sao_Paulo";

/** Columns excluded hard from the review universe (before flow history). */
export const EXCLUDED_COLUMNS = ["backlog", "ready to archive"] as const;

/** Column name fragments that count as “esteve em Dev” for Prompt v2. */
export const DEV_COLUMN_FRAGMENTS = [
  "desenvolvimento",
  "downstream",
  "in progress",
  "doing",
  "dev",
] as const;

export const BM_WRITE_TOOLS = [
  "create_card_batch",
  "update_card_details_batch",
  "move_card_batch",
  "add_card_subtask_batch",
  "update_subtask_batch",
  "delete_card_subtask_batch",
  "add_card_comment_batch",
  "update_card_comment_batch",
  "delete_card_comment_batch",
  "link_card_to_existing_card_batch",
  "delete_card_link_batch",
  "add_card_attachment_batch",
  "create_doc",
  "update_doc",
  "archive_doc",
  "unarchive_doc",
  "create_personal_doc",
  "update_personal_doc",
  "create_board",
  "update_board",
  "create_column",
  "update_column",
  "create_lane",
  "update_lane",
  "create_workspace",
  "update_workspace",
  "create_workflow",
  "update_workflow",
  "link_related_workflow",
  "create_workspaces_and_boards",
  "create_boards_in_workspace",
  "configure_board_structure",
] as const;
