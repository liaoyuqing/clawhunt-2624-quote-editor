import type { EditableItem, QuoteItem } from "../types";

/**
 * 模拟服务端的金额计算。真实实现中这些字段由后端按报价规则计算并返回，
 * 前端页面只消费结果、只做格式化（见 eslint-rules/no-money-arithmetic.js）。
 */
const DISCOUNT_RATE = 0.05;
const TAX_RATE = 0.06;

export function computeItem(
  draft: EditableItem,
  unitPriceCents: number,
): QuoteItem {
  const subtotalCents = unitPriceCents * draft.quantity * draft.leaseMonths;
  const discountCents = draft.leaseMonths >= 12 ? Math.round(subtotalCents * DISCOUNT_RATE) : 0;
  const taxableCents = subtotalCents - discountCents;
  const taxCents = Math.round(taxableCents * TAX_RATE);
  const totalCents = taxableCents + taxCents;
  return {
    ...draft,
    unitPriceCents,
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
  };
}

export function computeTotals(items: QuoteItem[]) {
  return items.reduce(
    (acc, item) => ({
      subtotalCents: acc.subtotalCents + item.subtotalCents,
      discountCents: acc.discountCents + item.discountCents,
      taxCents: acc.taxCents + item.taxCents,
      totalCents: acc.totalCents + item.totalCents,
    }),
    { subtotalCents: 0, discountCents: 0, taxCents: 0, totalCents: 0 },
  );
}
