import { Alert, Tag } from "tdesign-react";
import type { Quote } from "../types";
import { STATUS_LABEL, STATUS_THEME } from "../utils/status";

export function StatusBar({ quote }: { quote: Quote }) {
  return (
    <section className="status-panel" aria-label="报价单状态">
      <div className="status-main">
        <div className="status-title-row">
          <h1>{quote.title}</h1>
          <Tag theme={STATUS_THEME[quote.status]} variant="light" size="medium" data-testid="status-tag">
            {STATUS_LABEL[quote.status]}
          </Tag>
        </div>
        <div className="status-meta">
          <span>报价单号：{quote.quoteNo}</span>
          <span>会员企业：{quote.memberName}</span>
          <span>复核层级：{quote.reviewLevel}</span>
          <span>复核人：{quote.reviewer ? quote.reviewer.name : "未指定"}</span>
          <span>更新时间：{quote.updatedAt.replace("T", " ").slice(0, 16)}</span>
        </div>
      </div>
      {quote.rejectionReason ? (
        <Alert
          className="rejection-alert"
          theme="error"
          title="驳回意见"
          message={quote.rejectionReason}
          data-testid="rejection-reason"
        />
      ) : null}
    </section>
  );
}
