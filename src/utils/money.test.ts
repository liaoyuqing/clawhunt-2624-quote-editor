import { describe, expect, it } from "vitest";
import { formatCents, formatCentsOrDash } from "./money";

describe("formatCents（接口金额：分 → 千分位两位小数）", () => {
  it("123456 分显示为 1,234.56", () => {
    expect(formatCents(123456)).toBe("1,234.56");
  });

  it("0 分显示为 0.00", () => {
    expect(formatCents(0)).toBe("0.00");
  });

  it("不足一元的分值保留两位小数", () => {
    expect(formatCents(5)).toBe("0.05");
    expect(formatCents(50)).toBe("0.50");
    expect(formatCents(99)).toBe("0.99");
  });

  it("千分位按三位分组，支持百万级金额", () => {
    expect(formatCents(100000000)).toBe("1,000,000.00");
    expect(formatCents(380000)).toBe("3,800.00");
    expect(formatCents(18367680)).toBe("183,676.80");
  });

  it("负数金额保留负号", () => {
    expect(formatCents(-123456)).toBe("-1,234.56");
  });

  it("空值与非法值显示占位符，不抛异常", () => {
    expect(formatCents(null)).toBe("—");
    expect(formatCents(undefined)).toBe("—");
    expect(formatCents(Number.NaN)).toBe("—");
    expect(formatCentsOrDash(null)).toBe("—");
  });
});
