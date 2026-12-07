import type { QuoteStatus } from "../types";

export const STATUS_LABEL: Record<QuoteStatus, string> = {
  drafting: "草稿",
  pending_review: "待复核",
  approved: "已审批",
  rejected: "已驳回",
  voided: "已作废",
};

export const STATUS_THEME: Record<QuoteStatus, "default" | "warning" | "success" | "danger"> = {
  drafting: "default",
  pending_review: "warning",
  approved: "success",
  rejected: "danger",
  voided: "default",
};

export function isEditable(status: QuoteStatus): boolean {
  return status === "drafting" || status === "rejected";
}
