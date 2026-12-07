import type { Assumption, EditableItem, Quote, QuoteStatus } from "../types";
import { computeItem, computeTotals } from "./calc";
import { renderPreviewHtml } from "./previewTemplate";
import { buildQuote } from "./quoteSeed";

/**
 * 模拟接口层（真实部署时替换为工作台后端的 fetch 调用，对接点见 README）。
 * 金额计算只发生在这里，页面组件不参与任何金额算术。
 */
const STORE = new Map<string, Quote>();
const FETCH_LATENCY_MS = 120;
const RECALC_LATENCY_MS = 320;

function key(id: string, status: QuoteStatus): string {
  return `${id}::${status}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function deepClone(quote: Quote): Quote {
  return JSON.parse(JSON.stringify(quote)) as Quote;
}

function stored(id: string, status: QuoteStatus): Quote {
  const cacheKey = key(id, status);
  let quote = STORE.get(cacheKey);
  if (!quote) {
    quote = buildQuote(id, status);
    STORE.set(cacheKey, quote);
  }
  return quote;
}

function refreshPreview(quote: Quote): void {
  quote.updatedAt = new Date().toISOString();
  quote.preview.html = renderPreviewHtml(quote);
}

export async function fetchQuote(id: string, status: QuoteStatus = "drafting"): Promise<Quote> {
  await delay(FETCH_LATENCY_MS);
  return deepClone(stored(id, status));
}

export async function recalculateQuote(
  id: string,
  status: QuoteStatus,
  drafts: EditableItem[],
): Promise<Quote> {
  await delay(RECALC_LATENCY_MS);
  const quote = stored(id, status);
  quote.items = quote.items.map((item) => {
    const draft = drafts.find((entry) => entry.id === item.id);
    if (!draft) {
      return item;
    }
    return computeItem(draft, item.unitPriceCents);
  });
  quote.totals = computeTotals(quote.items);
  refreshPreview(quote);
  return deepClone(quote);
}

export async function saveQuote(
  id: string,
  status: QuoteStatus,
  drafts: EditableItem[],
  assumptions: Assumption[],
): Promise<Quote> {
  await delay(180);
  const quote = stored(id, status);
  quote.items = quote.items.map((item) => {
    const draft = drafts.find((entry) => entry.id === item.id);
    return draft ? { ...item, ...draft } : item;
  });
  quote.assumptions = assumptions.map((item) => ({ ...item }));
  quote.totals = computeTotals(quote.items);
  refreshPreview(quote);
  return deepClone(quote);
}

export async function submitQuoteForReview(
  id: string,
  status: QuoteStatus,
  drafts: EditableItem[],
  assumptions: Assumption[],
): Promise<Quote> {
  await delay(220);
  if (assumptions.some((item) => item.state === "unverified")) {
    throw new Error("存在未处理假设，不能提交复核");
  }
  const quote = stored(id, status);
  quote.items = quote.items.map((item) => {
    const draft = drafts.find((entry) => entry.id === item.id);
    return draft ? { ...item, ...draft } : item;
  });
  quote.assumptions = assumptions.map((item) => ({ ...item }));
  quote.totals = computeTotals(quote.items);
  quote.status = "pending_review";
  quote.reviewLevel = "L2 · 区域负责人";
  quote.reviewer = { name: "王样例" };
  quote.submittedAt = new Date().toISOString();
  quote.rejectionReason = null;
  refreshPreview(quote);
  return deepClone(quote);
}

export async function voidQuote(id: string, status: QuoteStatus): Promise<Quote> {
  await delay(160);
  const quote = stored(id, status);
  quote.status = "voided";
  refreshPreview(quote);
  return deepClone(quote);
}

/** 仅测试使用：清空按状态缓存的内存数据。 */
export function __resetMockStore(): void {
  STORE.clear();
}
