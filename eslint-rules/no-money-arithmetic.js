/**
 * 自定义 ESLint 规则：页面/组件内禁止对金额字段做算术运算。
 * 金额只能来自接口（整数分），前端只允许调用 formatCents() 之类的格式化函数。
 */
const MONEY_NAME = /(cents|unitprice|subtotal|discount|tax|total|amount|price)/i;
const ARITHMETIC = new Set(["+", "-", "*", "/", "%", "**"]);

function unwrap(node) {
  if (node && node.type === "ChainExpression") {
    return node.expression;
  }
  return node;
}

function isMoneyRef(node) {
  const target = unwrap(node);
  if (!target) return false;
  if (target.type === "Identifier") {
    return MONEY_NAME.test(target.name);
  }
  if (target.type === "MemberExpression") {
    if (!target.computed && target.property.type === "Identifier") {
      return MONEY_NAME.test(target.property.name);
    }
    if (target.computed && target.property.type === "Literal" && typeof target.property.value === "string") {
      return MONEY_NAME.test(target.property.value);
    }
  }
  return false;
}

function operatorOf(node) {
  if (node.type === "BinaryExpression") return node.operator;
  if (node.type === "AssignmentExpression") return node.operator.replace("=", "");
  if (node.type === "UpdateExpression") return node.operator;
  return "";
}

export default {
  meta: {
    type: "problem",
    docs: {
      description: "金额字段禁止在页面组件内做算术运算，只能格式化为字符串",
    },
    schema: [],
    messages: {
      noMoneyArithmetic:
        "金额字段「{{name}}」禁止在页面/组件内做算术运算（{{operator}}）。金额应由接口计算，前端只调用 formatCents() 格式化。",
    },
  },
  create(context) {
    function reportIfMoney(node, refs) {
      const operator = operatorOf(node);
      if (!operator || !ARITHMETIC.has(operator)) return;
      const ref = refs.find((candidate) => isMoneyRef(candidate));
      if (!ref) return;
      const name = ref.type === "Identifier" ? ref.name : String(ref.property.name ?? ref.property.value ?? "");
      context.report({
        node,
        messageId: "noMoneyArithmetic",
        data: { name, operator },
      });
    }

    return {
      BinaryExpression(node) {
        reportIfMoney(node, [node.left, node.right]);
      },
      AssignmentExpression(node) {
        reportIfMoney(node, [node.left]);
      },
      UpdateExpression(node) {
        reportIfMoney(node, [node.argument]);
      },
    };
  },
};
