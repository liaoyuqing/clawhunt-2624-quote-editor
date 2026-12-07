/**
 * 金额格式化：接口一律返回「分」的整数，前端只做字符串格式化。
 * 实现刻意不使用除法/浮点运算，避免精度问题，也让「页面不做金额算术」易于审计：
 * 先把分值补齐为至少 3 位，最后两位是角分，其余按千分位分组。
 */
export function formatCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) {
    return "—";
  }
  const whole = Math.trunc(cents);
  const negative = whole < 0;
  const digits = Math.abs(whole).toString().padStart(3, "0");
  const yuan = digits.slice(0, -2);
  const fen = digits.slice(-2);
  const grouped = yuan.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${grouped}.${fen}`;
}

/** 展示用：空值显示占位符，非整数分值也按整数处理（接口约定为整数分）。 */
export function formatCentsOrDash(cents: number | null | undefined): string {
  return cents === null || cents === undefined ? "—" : formatCents(cents);
}
