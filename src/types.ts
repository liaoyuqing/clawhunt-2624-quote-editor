export type QuoteStatus = "drafting" | "pending_review" | "approved" | "rejected" | "voided";

export type AssumptionState = "unverified" | "verified" | "rewritten";

export interface QuoteItem {
  id: string;
  productName: string;
  unit: string;
  quantity: number;
  leaseMonths: number;
  startDate: string;
  unitPriceCents: number;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

export interface QuoteTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

export interface Assumption {
  id: string;
  text: string;
  source: string;
  state: AssumptionState;
  rewrittenText?: string;
}

export interface ConfirmQuestion {
  id: string;
  text: string;
  owner: string;
}

export interface Reviewer {
  name: string;
  reviewedAt?: string;
}

export interface QuotePreview {
  templateName: string;
  templateVersion: string;
  html: string;
}

export interface Quote {
  id: string;
  quoteNo: string;
  title: string;
  memberName: string;
  status: QuoteStatus;
  reviewLevel: string;
  reviewer: Reviewer | null;
  submittedAt?: string;
  reviewedAt?: string;
  rejectionReason: string | null;
  items: QuoteItem[];
  totals: QuoteTotals;
  assumptions: Assumption[];
  questions: ConfirmQuestion[];
  preview: QuotePreview;
  updatedAt: string;
}

export interface EditableItem {
  id: string;
  productName: string;
  unit: string;
  quantity: number;
  leaseMonths: number;
  startDate: string;
}
