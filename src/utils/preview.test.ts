import { describe, expect, it } from "vitest";
import { sanitizePreviewHtml } from "./preview";

describe("预览 HTML 白名单清洗", () => {
  it("移除 script 及其内容", () => {
    const output = sanitizePreviewHtml("<p>报价单正文</p><script>alert(1)</script>");
    expect(output).toContain("<p>报价单正文</p>");
    expect(output.toLowerCase()).not.toContain("script");
    expect(output).not.toContain("alert(1)");
  });

  it("移除 img 与 onerror 等事件属性", () => {
    const output = sanitizePreviewHtml('<p>金额</p><img src="x" onerror="alert(1)">');
    expect(output).toContain("<p>金额</p>");
    expect(output.toLowerCase()).not.toContain("img");
    expect(output.toLowerCase()).not.toContain("onerror");
  });

  it("保留 p/table 等白名单标签与 class，并剥离 style/onclick 属性", () => {
    const input =
      '<table class="doc-table"><thead><tr><th>产品</th></tr></thead><tbody><tr><td style="color:red" onclick="evil()">路演厅</td></tr></tbody></table>';
    const output = sanitizePreviewHtml(input);
    expect(output).toContain('<table class="doc-table">');
    expect(output).toContain("<thead>");
    expect(output).toContain("<td>路演厅</td>");
    expect(output).not.toContain("style=");
    expect(output).not.toContain("onclick");
  });

  it("iframe/object/svg 整体丢弃，未知标签保留文本", () => {
    const output = sanitizePreviewHtml('<iframe src="https://evil"></iframe><object data="x"></object><svg><script>alert(1)</script></svg><marquee>提示<b>加粗</b></marquee>');
    expect(output.toLowerCase()).not.toContain("iframe");
    expect(output.toLowerCase()).not.toContain("object");
    expect(output.toLowerCase()).not.toContain("svg");
    expect(output).toContain("提示<b>加粗</b>");
  });

  it("只放行数字型 colspan/rowspan，用于表格合计行", () => {
    const output = sanitizePreviewHtml('<table><tbody><tr><td colspan="6" rowspan="bad">合计</td></tr></tbody></table>');
    expect(output).toContain('<td colspan="6">合计</td>');
    expect(output).not.toContain("rowspan");
  });
});
