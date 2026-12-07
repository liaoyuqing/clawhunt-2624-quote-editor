// 反向对照：故意在页面组件外形的代码里对金额字段做加法，规则必须报错。
export function badSubtotal(item: { subtotalCents: number }): number {
  return item.subtotalCents + 1;
}
