import { QuoteEditorPage } from "./pages/QuoteEditorPage";

function matchQuoteId(pathname: string): string | null {
  const match = pathname.match(/^\/workbench\/quotes\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function App() {
  const params = new URLSearchParams(window.location.search);
  // 演示/截图场景可通过 ?quoteId=... 指定单据；缺省回落到路由或示例单据。
  const quoteId =
    params.get("quoteId") ?? matchQuoteId(window.location.pathname) ?? (params.has("state") ? "Q-2026-0101" : null);
  if (!quoteId) {
    return (
      <div className="app-shell">
        <div className="error-state">
          <p>未找到报价单路由，请访问 /workbench/quotes/&lt;报价单 ID&gt;。</p>
          <a className="plain-link" href="/workbench/quotes/Q-2026-0101">
            打开示例报价单
          </a>
        </div>
      </div>
    );
  }
  return <QuoteEditorPage quoteId={quoteId} />;
}
