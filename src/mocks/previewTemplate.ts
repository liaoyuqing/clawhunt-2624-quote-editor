import type { Quote, QuoteItem, QuoteTotals } from "../types";
import { formatCents } from "../utils/money";
import { STATUS_LABEL } from "../utils/status";

function rows(items: QuoteItem[]): string {
  return items
    .map(
      (item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(item.productName)}</td>
          <td>${escapeHtml(item.unit)}</td>
          <td class="num">${item.quantity}</td>
          <td class="num">${item.leaseMonths}</td>
          <td class="num">${formatCents(item.unitPriceCents)}</td>
          <td class="num">${formatCents(item.subtotalCents)}</td>
          <td class="num">${formatCents(item.discountCents)}</td>
          <td class="num">${formatCents(item.taxCents)}</td>
          <td class="num strong">${formatCents(item.totalCents)}</td>
        </tr>`,
    )
    .join("");
}

function totalsRow(totals: QuoteTotals): string {
  return [
    "<tr class=\"doc-total\">",
    '<td colspan="6">合计</td>',
    `<td class="num">${formatCents(totals.subtotalCents)}</td>`,
    `<td class="num">${formatCents(totals.discountCents)}</td>`,
    `<td class="num">${formatCents(totals.taxCents)}</td>`,
    `<td class="num strong">${formatCents(totals.totalCents)}</td>`,
    "</tr>",
  ].join("");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 模拟「导出模板」渲染：真实实现由后端套模板生成 HTML，前端只负责展示。 */
export function renderPreviewHtml(quote: Quote): string {
  return [
    '<div class="doc-head">',
    "  <div>",
    `    <div class="doc-title">${escapeHtml(quote.title)}</div>`,
    `    <div class="doc-sub">报价单号 ${escapeHtml(quote.quoteNo)} · 会员企业：${escapeHtml(quote.memberName)}</div>`,
    "  </div>",
    `  <div class="doc-badge">${escapeHtml(STATUS_LABEL[quote.status])}</div>`,
    "</div>",
    '<table class="doc-table">',
    "  <thead><tr>",
    "    <th>#</th><th>产品名称</th><th>计价单位</th><th>数量</th><th>租期</th><th>单价</th><th>小计</th><th>折扣</th><th>税额</th><th>合计</th>",
    "  </tr></thead>",
    `  <tbody>${rows(quote.items)}</tbody>`,
    `  <tfoot>${totalsRow(quote.totals)}</tfoot>`,
    "</table>",
    '<div class="doc-note">本页由导出模板渲染，金额单位为元，数据来源为报价单接口。</div>',
  ].join("\n");
}