const ALLOWED_TAGS = new Set([
  "p","div","span","section","header","footer","h1","h2","h3","h4",
  "table","thead","tbody","tr","td","th","ul","ol","li","strong","em","b","br",
]);

// 这些标签连同内容一起丢弃，避免脚本/样式/嵌入内容以文本形式回流。
const DROP_WITH_CONTENT = new Set(["script","style","iframe","object","embed","svg","link","meta","noscript"]);

function sanitizeClass(value: string): string {
  return value
    .split(/\s+/)
    .map((token) => token.replace(/[^A-Za-z0-9_-]/g, ""))
    .filter(Boolean)
    .join(" ");
}

/**
 * 白名单清洗预览 HTML：只保留文档类标签，剥离事件属性与 script/style/iframe 等注入面。
 * 白名单之外的普通标签保留其文本/子节点；script、style、iframe、object、svg 等整体丢弃。
 */
export function sanitizePreviewHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const clean = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return doc.createTextNode(node.textContent ?? "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;

    const element = node as Element;
    const tag = element.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag)) return null;

    const children: Node[] = [];
    element.childNodes.forEach((child) => {
      const cleaned = clean(child);
      if (cleaned) children.push(cleaned);
    });

    if (!ALLOWED_TAGS.has(tag)) {
      const fragment = doc.createDocumentFragment();
      children.forEach((child) => fragment.appendChild(child));
      return fragment;
    }

    const output = doc.createElement(tag);
    const className = element.getAttribute("class");
    if (className) {
      const safeClass = sanitizeClass(className);
      if (safeClass) output.setAttribute("class", safeClass);
    }
    // 表格布局只放行数字型 colspan / rowspan，其余属性一律丢弃。
    for (const span of ["colspan", "rowspan"]) {
      const value = element.getAttribute(span);
      if (value && /^\d{1,2}$/.test(value)) output.setAttribute(span, value);
    }
    children.forEach((child) => output.appendChild(child));
    return output;
  };

  const container = doc.createElement("div");
  doc.body.childNodes.forEach((child) => {
    const cleaned = clean(child);
    if (cleaned) container.appendChild(cleaned);
  });
  return container.innerHTML;
}
