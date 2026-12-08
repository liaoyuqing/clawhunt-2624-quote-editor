import { Table, Tag } from "tdesign-react";
import type { PrimaryTableCol, TableRowData } from "tdesign-react";
import type { EditableItem, QuoteItem, QuoteTotals } from "../types";
import { formatCents } from "../utils/money";

interface QuoteTableProps {
  items: QuoteItem[];
  totals: QuoteTotals;
  editable: boolean;
  recalculating: boolean;
  onChange: (id: string, patch: Partial<EditableItem>) => void;
}

function computedHeader(label: string) {
  return (
    <span className="computed-header">
      <span className="computed-header__label">{label}</span>
      <span className="computed-header__tag" data-testid="computed-tag">
        <Tag size="small" variant="light" theme="primary">
          程序计算
        </Tag>
      </span>
    </span>
  );
}

function moneyCell(value: number, testId: string) {
  return (
    <span className="money-value" data-testid={testId}>
      {formatCents(value)}
    </span>
  );
}

export function QuoteTable({ items, totals, editable, recalculating, onChange }: QuoteTableProps) {
  const columns: PrimaryTableCol<TableRowData>[] = [
    {
      colKey: "productName",
      title: "产品名称",
      width: 180,
      cell: ({ row }) => {
        const item = row as unknown as QuoteItem;
        return (
          <input
            className="cell-input"
            aria-label={`产品名称-${item.productName}`}
            value={item.productName}
            disabled={!editable}
            onChange={(event) => onChange(item.id, { productName: event.target.value })}
          />
        );
      },
    },
    {
      colKey: "unit",
      title: "计价单位",
      width: 64,
      cell: ({ row }) => {
        const item = row as unknown as QuoteItem;
        return (
          <input
            className="cell-input cell-input--short"
            aria-label={`计价单位-${item.productName}`}
            value={item.unit}
            disabled={!editable}
            onChange={(event) => onChange(item.id, { unit: event.target.value })}
          />
        );
      },
    },
    {
      colKey: "quantity",
      title: "数量",
      width: 58,
      cell: ({ row }) => {
        const item = row as unknown as QuoteItem;
        return (
          <input
            className="cell-input cell-input--number"
            type="number"
            min={1}
            aria-label={`数量-${item.productName}`}
            value={item.quantity}
            disabled={!editable}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next) && next >= 1) {
                onChange(item.id, { quantity: Math.floor(next) });
              }
            }}
          />
        );
      },
    },
    {
      colKey: "leaseMonths",
      title: "租期（月）",
      width: 66,
      cell: ({ row }) => {
        const item = row as unknown as QuoteItem;
        return (
          <input
            className="cell-input cell-input--number"
            type="number"
            min={1}
            aria-label={`租期-${item.productName}`}
            value={item.leaseMonths}
            disabled={!editable}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next) && next >= 1) {
                onChange(item.id, { leaseMonths: Math.floor(next) });
              }
            }}
          />
        );
      },
    },
    {
      colKey: "startDate",
      title: "起租日期",
      width: 112,
      cell: ({ row }) => {
        const item = row as unknown as QuoteItem;
        return (
          <input
            className="cell-input cell-input--date"
            type="date"
            aria-label={`起租日期-${item.productName}`}
            value={item.startDate}
            disabled={!editable}
            onChange={(event) => onChange(item.id, { startDate: event.target.value })}
          />
        );
      },
    },
    {
      colKey: "unitPriceCents",
      title: computedHeader("单价（元）"),
      width: 96,
      align: "right",
      cell: ({ row }) => moneyCell((row as unknown as QuoteItem).unitPriceCents, `cell-unitPrice-${(row as unknown as QuoteItem).id}`),
    },
    {
      colKey: "subtotalCents",
      title: computedHeader("小计（元）"),
      width: 100,
      align: "right",
      cell: ({ row }) => moneyCell((row as unknown as QuoteItem).subtotalCents, `cell-subtotal-${(row as unknown as QuoteItem).id}`),
    },
    {
      colKey: "discountCents",
      title: computedHeader("折扣（元）"),
      width: 92,
      align: "right",
      cell: ({ row }) => moneyCell((row as unknown as QuoteItem).discountCents, `cell-discount-${(row as unknown as QuoteItem).id}`),
    },
    {
      colKey: "taxCents",
      title: computedHeader("税额（元）"),
      width: 88,
      align: "right",
      cell: ({ row }) => moneyCell((row as unknown as QuoteItem).taxCents, `cell-tax-${(row as unknown as QuoteItem).id}`),
    },
    {
      colKey: "totalCents",
      title: computedHeader("合计（元）"),
      width: 94,
      align: "right",
      cell: ({ row }) => moneyCell((row as unknown as QuoteItem).totalCents, `cell-total-${(row as unknown as QuoteItem).id}`),
    },
  ];

  return (
    <section className="panel quote-panel" aria-label="报价项">
      <header className="panel-head">
        <div>
          <h2>报价项</h2>
          <p className="panel-sub">产品名称、计价单位、数量、租期与起租日期可编辑；金额列只读，由接口计算。</p>
        </div>
        <div className="panel-head-right">
          {recalculating && (
            <span className="recalc-indicator" data-testid="recalc-indicator">
              <span className="recalc-dot" />
              重新计算中
            </span>
          )}
          <span className="calc-note">金额以「分」从接口取得，前端仅格式化；五列均带「程序计算」标签。</span>
        </div>
      </header>
      <Table
        className="quote-table"
        data={items as unknown as TableRowData[]}
        columns={columns}
        rowKey="id"
        size="small"
        bordered
        stripe
        hover
        tableLayout="fixed"
      />
      <footer className="totals-bar" aria-label="合计">
        <div className="totals-item">
          <span>小计</span>
          <strong data-testid="total-subtotal">{formatCents(totals.subtotalCents)}</strong>
        </div>
        <div className="totals-item">
          <span>折扣</span>
          <strong data-testid="total-discount">{formatCents(totals.discountCents)}</strong>
        </div>
        <div className="totals-item">
          <span>税额</span>
          <strong data-testid="total-tax">{formatCents(totals.taxCents)}</strong>
        </div>
        <div className="totals-item totals-item--grand">
          <span>合计（含税）</span>
          <strong data-testid="total-grand">{formatCents(totals.totalCents)}</strong>
        </div>
      </footer>
    </section>
  );
}