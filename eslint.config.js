import tsParser from "@typescript-eslint/parser";
import noMoneyArithmetic from "./eslint-rules/no-money-arithmetic.js";

export default [
  {
    ignores: ["dist/**", "node_modules/**", "coverage/**"],
  },
  {
    files: ["src/pages/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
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
