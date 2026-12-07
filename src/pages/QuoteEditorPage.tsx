import { useEffect, useRef, useState } from "react";
import { Button, Tag } from "tdesign-react";
import { AssumptionPanel } from "../components/AssumptionPanel";
import { DocPreview } from "../components/DocPreview";
import { QuoteTable } from "../components/QuoteTable";
import { StatusBar } from "../components/StatusBar";
import { fetchQuote, recalculateQuote, saveQuote, submitQuoteForReview, voidQuote } from "../mocks/quoteServer";
import type { EditableItem, Quote, QuoteItem, QuoteStatus } from "../types";
import { STATUS_LABEL, isEditable } from "../utils/status";

const DEMO_STATES: QuoteStatus[] = ["drafting", "pending_review", "approved", "rejected"];

function normalizeState(value: string | null): QuoteStatus {
  return DEMO_STATES.includes(value as QuoteStatus) ? (value as QuoteStatus) : "drafting";
}

function toEditable(items: QuoteItem[]): EditableItem[] {
  return items.map((item) => ({
    id: item.id,
    productName: item.productName,
    unit: item.unit,
    quantity: item.quantity,
    leaseMonths: item.leaseMonths,
    startDate: item.startDate,
  }));
}

export function QuoteEditorPage({ quoteId }: { quoteId: string }) {
  const initialStatus = normalizeState(new URLSearchParams(window.location.search).get("state"));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmVoid, setConfirmVoid] = useState(false);
  const recalcTimer = useRef<number | null>(null);
  const recalcSeq = useRef(0);
  const toastTimer = useRef<number | null>(null);

  const showToast = (text: string) => {
    setToast(text);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchQuote(quoteId, initialStatus)
      .then((data) => {
        if (cancelled) return;
        setQuote(data);
        setItems(data.items);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      if (recalcTimer.current !== null) window.clearTimeout(recalcTimer.current);
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, [quoteId, initialStatus]);

  const scheduleRecalc = (nextItems: QuoteItem[], status: QuoteStatus) => {
    const seq = recalcSeq.current + 1;
    recalcSeq.current = seq;
    setRecalculating(true);
    if (recalcTimer.current !== null) {
      window.clearTimeout(recalcTimer.current);
    }
    recalcTimer.current = window.setTimeout(() => {
      recalculateQuote(quoteId, status, toEditable(nextItems))
        .then((response) => {
          if (seq !== recalcSeq.current) return;
          setQuote((prev) => (prev ? { ...response, assumptions: prev.assumptions } : response));
          setItems(response.items);
        })
        .catch((error: unknown) => {
          if (seq === recalcSeq.current) {
            showToast(error instanceof Error ? error.message : "重新计算失败");
          }
        })
        .finally(() => {
          if (seq === recalcSeq.current) setRecalculating(false);
        });
    }, 260);
  };

  const handleItemChange = (id: string, patch: Partial<EditableItem>) => {
    if (!quote) return;
    const nextItems = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setItems(nextItems);
    const affectsAmounts =
      patch.quantity !== undefined || patch.leaseMonths !== undefined || patch.startDate !== undefined;
    if (affectsAmounts && isEditable(quote.status)) {
      scheduleRecalc(nextItems, quote.status);
    }
  };

  const applyAssumptions = (next: Quote["assumptions"]) => {
    setQuote((prev) => (prev ? { ...prev, assumptions: next } : prev));
  };

  const handleToggleAssumption = (id: string, handled: boolean) => {
    if (!quote) return;
    applyAssumptions(
      quote.assumptions.map((assumption) =>
        assumption.id === id
          ? { ...assumption, state: handled ? ("verified" as const) : ("unverified" as const) }
          : assumption,
      ),
    );
  };

  const handleRewriteAssumption = (id: string, text: string) => {
    if (!quote) return;
    applyAssumptions(
      quote.assumptions.map((assumption) =>
        assumption.id === id ? { ...assumption, state: "rewritten" as const, rewrittenText: text } : assumption,
      ),
    );
  };

  const handleSave = async () => {
    if (!quote) return;
    setBusy(true);
    try {
      const response = await saveQuote(quoteId, quote.status, toEditable(items), quote.assumptions);
      setQuote(response);
      setItems(response.items);
      showToast("已保存（mock 接口）");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "保存失败");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (!quote) return;
    setBusy(true);
    try {
      const response = await submitQuoteForReview(quoteId, quote.status, toEditable(items), quote.assumptions);
      setQuote(response);
      setItems(response.items);
      showToast("已提交复核");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "提交失败");
    } finally {
      setBusy(false);
    }
  };

  const handleVoid = async () => {
    if (!quote) return;
    setBusy(true);
    try {
      const response = await voidQuote(quoteId, quote.status);
      setQuote(response);
      setItems(response.items);
      setConfirmVoid(false);
      showToast("报价单已作废");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "作废失败");
    } finally {
      setBusy(false);
    }
  };

  const unhandled = quote ? quote.assumptions.filter((item) => item.state === "unverified").length : 0;
  const editable = quote ? isEditable(quote.status) : false;
  const submitDisabled = !quote || !editable || unhandled > 0 || recalculating || busy;
  const submitLabel = unhandled > 0 ? `提交复核（${unhandled} 条待核实）` : "提交复核";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">MS</span>
          <div>
            <div className="brand-name">会员空间平台 · 招商工作台</div>
            <div className="brand-sub">报价单编辑与预览</div>
          </div>
        </div>
        <nav className="crumb" aria-label="面包屑">
          招商工作台 / 报价单 / <strong>{quoteId}</strong>
        </nav>
        <div className="state-switcher" aria-label="演示状态切换">
          <span className="state-switcher-label">演示状态（mock）</span>
          {DEMO_STATES.map((state) => (
            <a
              key={state}
              className={state === (quote?.status ?? initialStatus) ? "state-link state-link--active" : "state-link"}
              data-testid={`state-link-${state}`}
              href={`/workbench/quotes/${encodeURIComponent(quoteId)}?state=${state}`}
            >
              {STATUS_LABEL[state]}
            </a>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="loading-state" role="status">
          加载报价单…
        </div>
      ) : loadError || !quote ? (
        <div className="error-state" role="alert">
          <p>报价单加载失败：{loadError}</p>
          <Button onClick={() => window.location.reload()}>重新加载</Button>
        </div>
      ) : (
        <>
          <StatusBar quote={quote} />

          <div className="action-bar">
            <div className="action-hint">
              {recalculating ? (
                <span className="hint-recalc">金额重算中，结果以接口返回为准…</span>
              ) : !editable ? (
                <span className="hint-ok">
                  当前状态为「{STATUS_LABEL[quote.status]}」，不可编辑；金额与 AI 假设仅可查看。
                </span>
              ) : unhandled > 0 ? (
                <span className="hint-warning">
                  还有 {unhandled} 条 AI 假设未处理，处理后才能提交复核。
                </span>
              ) : (
                <span className="hint-ok">所有 AI 假设均已处理，可提交复核。</span>
              )}
            </div>
            {confirmVoid ? (
              <div className="void-confirm" role="group" aria-label="作废确认">
                <span>确认作废本报价单？作废后不可恢复。</span>
                <Button size="small" theme="danger" disabled={busy} onClick={handleVoid}>
                  确认作废
                </Button>
                <Button size="small" variant="text" onClick={() => setConfirmVoid(false)}>
                  取消
                </Button>
              </div>
            ) : (
              <div className="action-buttons">
                <Button variant="outline" disabled={!editable || recalculating || busy} onClick={handleSave} data-testid="save-quote">
                  保存
                </Button>
                <Button
                  theme="primary"
                  disabled={submitDisabled}
                  onClick={handleSubmit}
                  data-testid="submit-review"
                >
                  {submitLabel}
                </Button>
                <Button
                  theme="danger"
                  variant="outline"
                  disabled={quote.status === "approved" || quote.status === "voided" || busy}
                  onClick={() => setConfirmVoid(true)}
                  data-testid="void-quote"
                >
                  作废
                </Button>
              </div>
            )}
          </div>

          <main className="workspace">
            <div className="workspace-left">
              <QuoteTable
                items={items}
                totals={quote.totals}
                editable={editable}
                recalculating={recalculating}
                onChange={handleItemChange}
              />
              <AssumptionPanel
                assumptions={quote.assumptions}
                questions={quote.questions}
                editable={editable}
                onToggle={handleToggleAssumption}
                onRewrite={handleRewriteAssumption}
              />
            </div>
            <div className="workspace-right">
              <DocPreview quote={quote} />
              <section className="panel audit-panel">
                <h3>计算与留痕说明</h3>
                <ul>
                  <li>金额字段全部来自报价单接口（单位：分），页面组件只调用格式化函数。</li>
                  <li>数量、租期、起租日期变更后页面显示「重新计算中」，金额以下一次接口返回为准。</li>
                  <li>
                    当前查看的是 mock 状态：
                    <Tag size="small" variant="light">
                      {quote.status}
                    </Tag>
                    ，刷新页面会回到初始示例数据。
                  </li>
                </ul>
              </section>
            </div>
          </main>
        </>
      )}

      {toast ? (
        <div className="toast" role="status" data-testid="toast">
          {toast}
        </div>
      ) : null}
    </div>
  );
}