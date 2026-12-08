import { Tag } from "tdesign-react";
import type { Quote } from "../types";
import { sanitizePreviewHtml } from "../utils/preview";

export function DocPreview({ quote }: { quote: Quote }) {
  const showWatermark = quote.status !== "approved";
  return (
    <section className="panel preview-panel" aria-label="文档预览">
      <header className="panel-head">
        <div>
          <h2>文档预览</h2>
          <p className="panel-sub">
            {quote.preview.templateName} · 模板 {quote.preview.templateVersion} · 按导出模板渲染的 HTML
          </p>
        </div>
        <Tag size="small" variant="outline">
          只读
        </Tag>
      </header>
      <div className="preview-paper" data-testid="quote-preview">
        {showWatermark ? (
          <div className="draft-watermark" data-testid="draft-watermark" aria-label="草稿·未审批">
            草稿·未审批
          </div>
        ) : null}
        <div className="preview-doc" dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(quote.preview.html) }} />
      </div>
    </section>
  );
}
