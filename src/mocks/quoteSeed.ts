import type { Assumption, ConfirmQuestion, EditableItem, Quote, QuoteStatus } from "../types";
import { computeItem, computeTotals } from "./calc";
import { renderPreviewHtml } from "./previewTemplate";

interface SeedItem extends EditableItem {
  unitPriceCents: number;
}

const ITEM_SEED: SeedItem[] = [
  {
    id: "item-1",
    productName: "路演厅 · 半日场",
    unit: "半日",
    quantity: 4,
    leaseMonths: 12,
    startDate: "2026-03-01",
    unitPriceCents: 380000,
  },
  {
    id: "item-2",
    productName: "独立办公间 · 8 工位",
    unit: "月",
    quantity: 1,
    leaseMonths: 12,
    startDate: "2026-03-01",
    unitPriceCents: 1280000,
  },
  {
    id: "item-3",
    productName: "会员活动策划服务",
    unit: "场",
    quantity: 2,
    leaseMonths: 1,
    startDate: "2026-04-10",
    unitPriceCents: 260000,
  },
  {
    id: "item-4",
    productName: "品牌展示位 · 大堂",
    unit: "月",
    quantity: 1,
    leaseMonths: 6,
    startDate: "2026-03-01",
    unitPriceCents: 180000,
  },
];

const ASSUMPTIONS_DRAFTING: Assumption[] = [
  {
    id: "asm-1",
    text: "客户可在 2026-06-30 前以同等价格续租 12 个月。",
    source: "AI 抽取 · 框架协议第 4.2 条",
    state: "unverified",
  },
  {
    id: "asm-2",
    text: "本报价含 6% 增值税，折扣按 95 折计入。",
    source: "AI 推断 · 历史报价 Q-2025-118",
    state: "unverified",
  },
  {
    id: "asm-3",
    text: "起租日期按 2026-03-01 计算，首月按整月计费。",
    source: "AI 抽取 · 2026-02-18 会议纪要",
    state: "verified",
  },
  {
    id: "asm-4",
    text: "会员活动策划服务含 2 次现场执行。",
    source: "AI 抽取 · 服务清单",
    state: "verified",
  },
];

const QUESTIONS: ConfirmQuestion[] = [
  { id: "q-1", text: "框架协议折扣是否覆盖第 1、2 行？", owner: "商务 · 周样例" },
  { id: "q-2", text: "路演厅超出 4 个半日场后单价是否仍按 3,800 元？", owner: "运营 · 陈样例" },
];

function cloneAssumptions(list: Assumption[]): Assumption[] {
  return list.map((item) => ({ ...item }));
}

export function buildQuote(id: string, status: QuoteStatus): Quote {
  const items = ITEM_SEED.map((seed) => {
    const { unitPriceCents, ...editable } = seed;
    return computeItem(editable, unitPriceCents);
  });
  const assumptions = cloneAssumptions(ASSUMPTIONS_DRAFTING);
  if (status !== "drafting" && status !== "rejected") {
    assumptions.forEach((item) => {
      item.state = "verified";
    });
  }
  const base: Quote = {
    id,
    quoteNo: "Q-2026-0101",
    title: "2026 年 Q1 会员空间服务报价单",
    memberName: "样例会员企业 A",
    status,
    reviewLevel: status === "approved" ? "L3 · 财务复核" : "L1 · 商务初审",
    reviewer: null,
    rejectionReason: null,
    items,
    totals: computeTotals(items),
    assumptions,
    questions: QUESTIONS.map((item) => ({ ...item })),
    preview: { templateName: "会员空间服务报价单", templateVersion: "v3", html: "" },
    updatedAt: "2026-12-07T10:00:00+08:00",
  };
  if (status === "pending_review") {
    base.reviewLevel = "L2 · 区域负责人";
    base.reviewer = { name: "王样例" };
    base.submittedAt = "2026-12-07T10:20:00+08:00";
  }
  if (status === "approved") {
    base.reviewer = { name: "赵样例", reviewedAt: "2026-12-07T14:05:00+08:00" };
    base.reviewedAt = "2026-12-07T14:05:00+08:00";
    base.submittedAt = "2026-12-07T10:20:00+08:00";
  }
  if (status === "rejected") {
    base.reviewLevel = "L2 · 区域负责人";
    base.reviewer = { name: "王样例", reviewedAt: "2026-12-07T11:40:00+08:00" };
    base.rejectionReason =
      "合计与框架协议折扣不一致：第 2 行租期应按 12 个月计，请核实后重新提交。";
  }
  base.preview.html = renderPreviewHtml(base);
  return base;
}
