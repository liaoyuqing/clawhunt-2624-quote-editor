import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { QuoteEditorPage } from "./QuoteEditorPage";
import type { QuoteStatus } from "../types";

const QUOTE_ID = "Q-2026-0101";

function open(state: QuoteStatus) {
  window.history.replaceState({}, "", `/workbench/quotes/${QUOTE_ID}?state=${state}`);
  return render(<QuoteEditorPage quoteId={QUOTE_ID} />);
}

async function waitForTable() {
  await screen.findByText("报价项");
  await screen.findByTestId("cell-total-item-1");
}

describe("报价单页面 · 金额只读与格式化", () => {
  it("金额列显示接口返回的分值格式化结果，且不含输入框", async () => {
    open("drafting");
    await waitForTable();

    expect(screen.getByTestId("cell-unitPrice-item-1")).toHaveTextContent("3,800.00");
    expect(screen.getByTestId("cell-subtotal-item-1")).toHaveTextContent("182,400.00");
    expect(screen.getByTestId("cell-total-item-1")).toHaveTextContent("183,676.80");
    expect(screen.getByTestId("total-grand")).toHaveTextContent("355,312.00");

    const totalCell = screen.getByTestId("cell-total-item-1");
    expect(totalCell.querySelector("input")).toBeNull();

    // 单价、小计、折扣、税额、合计五列表头都必须挂「程序计算」标签
    const tags = screen.getAllByTestId("computed-tag");
    expect(tags).toHaveLength(5);
    for (const tag of tags) {
      expect(tag).toHaveTextContent("程序计算");
    }
  });

  it("修改数量后显示「重新计算中」，金额以接口返回为准", async () => {
    open("drafting");
    await waitForTable();

    const quantity = screen.getByLabelText("数量-路演厅 · 半日场");
    fireEvent.change(quantity, { target: { value: "6" } });

    expect(await screen.findByTestId("recalc-indicator")).toHaveTextContent("重新计算中");
    // 重算期间「程序计算」标签仍挂在五列表头，指示器只是并列出现
    expect(screen.getAllByTestId("computed-tag")).toHaveLength(5);
    expect(screen.queryByTestId("recalc-indicator")).toBeInTheDocument();
    await waitFor(
      () => {
        expect(screen.queryByTestId("recalc-indicator")).not.toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    expect(screen.getAllByTestId("computed-tag")).toHaveLength(5);
    expect(screen.getByTestId("cell-total-item-1")).toHaveTextContent("275,515.20");
    expect(screen.getByTestId("total-grand")).toHaveTextContent("447,150.40");
  });
});

describe("报价单页面 · AI 假设逐条核实", () => {
  it("存在未处理假设时「提交复核」禁用并显示剩余条数", async () => {
    const user = userEvent.setup();
    open("drafting");
    await waitForTable();

    const submit = screen.getByTestId("submit-review");
    expect(submit).toHaveAttribute("disabled");
    expect(submit).toHaveTextContent("提交复核（2 条待核实）");
    expect(screen.getByText("2 条待核实")).toBeInTheDocument();

    const unchecked = screen
      .getAllByRole("checkbox")
      .filter((box) => !(box as HTMLInputElement).checked);
    expect(unchecked).toHaveLength(2);
    await user.click(unchecked[0]);
    await user.click(unchecked[1]);

    expect(screen.getByTestId("submit-review")).not.toHaveAttribute("disabled");
    expect(screen.getByTestId("submit-review")).toHaveTextContent("提交复核");
    expect(screen.getByTestId("submit-review")).not.toHaveTextContent("待核实");
  });

  it("改写假设后计入已处理，剩余条数递减", async () => {
    const user = userEvent.setup();
    open("drafting");
    await waitForTable();

    await user.click(screen.getAllByRole("button", { name: "改写" })[0]);
    const editor = screen.getByPlaceholderText("改写假设内容");
    await user.clear(editor);
    await user.type(editor, "已与客户确认：续租价按 2026 年价目表执行。");
    await user.click(screen.getByRole("button", { name: "保存改写" }));

    expect(await screen.findByText("已与客户确认：续租价按 2026 年价目表执行。")).toBeInTheDocument();
    expect(screen.getByTestId("submit-review")).toHaveTextContent("提交复核（1 条待核实）");
    expect(screen.getByTestId("assumption-asm-1")).toHaveTextContent("已改写");
  });

  it("全部处理后提交复核，状态变为待复核且按钮禁用", async () => {
    const user = userEvent.setup();
    open("drafting");
    await waitForTable();

    const unchecked = screen
      .getAllByRole("checkbox")
      .filter((box) => !(box as HTMLInputElement).checked);
    for (const box of unchecked) {
      await user.click(box);
    }
    await user.click(screen.getByTestId("submit-review"));

    expect(await screen.findByTestId("toast")).toHaveTextContent("已提交复核");
    expect(screen.getByTestId("status-tag")).toHaveTextContent("待复核");
    expect(screen.getByTestId("submit-review")).toHaveAttribute("disabled");
  });
});

describe("报价单页面 · 四种状态", () => {
  it("drafting：预览区显示「草稿·未审批」水印", async () => {
    open("drafting");
    await waitForTable();
    expect(screen.getByTestId("draft-watermark")).toHaveTextContent("草稿·未审批");
    expect(screen.getByTestId("status-tag")).toHaveTextContent("草稿");
  });

  it("pending_review：显示复核层級与复核人，预览仍有未审批水印", async () => {
    open("pending_review");
    await waitForTable();
    expect(screen.getByTestId("status-tag")).toHaveTextContent("待复核");
    expect(screen.getByText(/复核层级：L2 · 区域负责人/)).toBeInTheDocument();
    expect(screen.getByText(/复核人：王样例/)).toBeInTheDocument();
    expect(screen.getByTestId("draft-watermark")).toBeInTheDocument();
  });

  it("approved：预览区无水印，复核信息完整", async () => {
    open("approved");
    await waitForTable();
    expect(screen.getByTestId("status-tag")).toHaveTextContent("已审批");
    expect(screen.queryByTestId("draft-watermark")).not.toBeInTheDocument();
    expect(screen.getByText(/复核人：赵样例/)).toBeInTheDocument();
  });

  it("rejected：顶部显示驳回意见，预览仍有未审批水印", async () => {
    open("rejected");
    await waitForTable();
    expect(screen.getByTestId("status-tag")).toHaveTextContent("已驳回");
    expect(screen.getByTestId("rejection-reason")).toHaveTextContent("合计与框架协议折扣不一致");
    expect(screen.getByTestId("draft-watermark")).toBeInTheDocument();
  });
});