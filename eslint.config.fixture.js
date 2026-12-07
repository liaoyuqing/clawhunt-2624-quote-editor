import tsParser from "@typescript-eslint/parser";
import noMoneyArithmetic from "./eslint-rules/no-money-arithmetic.js";

// 仅用于证明自定义规则不是空转：对故意违规的 fixture 应当报错。
export default [
  {
    files: ["lint-fixtures/**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      quote: {
        rules: {
          "no-money-arithmetic": noMoneyArithmetic,
        },
      },
    },
    rules: {
      "quote/no-money-arithmetic": "error",
    },
  },
];
