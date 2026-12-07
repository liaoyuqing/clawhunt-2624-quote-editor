import { useState } from "react";
import { Button, Checkbox, Tag, Textarea } from "tdesign-react";
import type { Assumption, ConfirmQuestion } from "../types";

interface AssumptionPanelProps {
  assumptions: Assumption[];
  questions: ConfirmQuestion[];
  editable: boolean;
  onToggle: (id: string, handled: boolean) => void;
  onRewrite: (id: string, text: string) => void;
}

function stateTag(assumption: Assumption) {
  if (assumption.state === "verified") {
    return (
      <Tag size="small" theme="success" variant="light">
        已核实
      </Tag>
    );
  }
  if (assumption.state === "rewritten") {
    return (
      <Tag size="small" theme="primary" variant="light">
        已改写
      </Tag>
    );
  }
  return (
    <Tag size="small" theme="warning" variant="light">
      未核实
    </Tag>
  );
}

export function AssumptionPanel({ assumptions, questions, editable, onToggle, onRewrite }: AssumptionPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const unhandled = assumptions.filter((item) => item.state === "unverified").length;

  const startRewrite = (assumption: Assumption) => {
    setEditingId(assumption.id);
    setDraft(assumption.rewrittenText ?? assumption.text);
  };

  return (
    <section className="panel assumption-panel" aria-label="AI 假设清单">
      <header className="panel-head">
        <div>
          <h2>
            AI 假设清单
            <span className="count-pill">{unhandled} 条待核实</span>
          </h2>
          <p className="panel-sub">每条假设需勾选「已核实」或改写后才能提交复核。</p>
        </div>
      </header>

      <ul className="assumption-list">
        {assumptions.map((assumption, index) => {
          const editing = editingId === assumption.id;
          return (
            <li
              key={assumption.id}
              className={`assumption-item assumption-item--${assumption.state}`}
              data-testid={`assumption-${assumption.id}`}
            >
              <div className="assumption-index">{index + 1}</div>
              <div className="assumption-body">
                <div className="assumption-text">
                  {assumption.state === "rewritten" && assumption.rewrittenText ? (
                    <>
                      <span className="rewritten-text">{assumption.rewrittenText}</span>
                      <span className="original-text">原假设：{assumption.text}</span>
                    </>
                  ) : (
                    assumption.text
                  )}
                </div>
                <div className="assumption-source">{assumption.source}</div>
                {editing ? (
                  <div className="rewrite-box">
                    <Textarea
                      aria-label="改写内容"
                      placeholder="改写假设内容"
                      value={draft}
                      autosize={{ minRows: 2, maxRows: 4 }}
                      onChange={(value) => setDraft(value)}
                    />
                    <div className="rewrite-actions">
                      <Button
                        size="small"
                        theme="primary"
                        onClick={() => {
                          if (draft.trim().length > 0) {
                            onRewrite(assumption.id, draft.trim());
                            setEditingId(null);
                          }
                        }}
                      >
                        保存改写
                      </Button>
                      <Button size="small" variant="text" onClick={() => setEditingId(null)}>
                        取消
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="assumption-actions">
                {stateTag(assumption)}
                <Checkbox
                  checked={assumption.state !== "unverified"}
                  disabled={!editable}
                  onChange={(checked) => onToggle(assumption.id, Boolean(checked))}
                >
                  已核实
                </Checkbox>
                <Button
                  size="small"
                  variant="text"
                  disabled={!editable}
                  onClick={() => startRewrite(assumption)}
                >
                  改写
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="question-block">
        <h3>待确认问题</h3>
        <ul className="question-list">
          {questions.map((question) => (
            <li key={question.id}>
              <Tag size="small" variant="outline" theme="warning">
                待确认
              </Tag>
              <span className="question-text">{question.text}</span>
              <span className="question-owner">{question.owner}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}