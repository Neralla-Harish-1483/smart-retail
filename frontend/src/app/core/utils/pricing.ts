import { OrderItem, Totals } from '../../models';

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Price per unit after the product discount, excluding GST. */
export const discountedPrice = (price: number, discountPct: number): number =>
  round2(price * (1 - discountPct / 100));

/** Price a customer pays per unit, including GST. */
export const finalUnitPrice = (price: number, discountPct: number, gstPct: number): number =>
  round2(discountedPrice(price, discountPct) * (1 + gstPct / 100));

/**
 * Bill totals. Selling prices exclude GST.
 *  subtotal   = Σ price × qty
 *  discount   = Σ product discounts + bill-level discount
 *  tax        = Σ GST on the discounted line value (bill discount is applied after tax)
 *  grandTotal = subtotal − discount + tax
 */
export function calcTotals(items: Pick<OrderItem, 'unitPrice' | 'discountPct' | 'gstPct' | 'qty'>[], extraDiscount = 0): Totals {
  let subtotal = 0;
  let discount = 0;
  let tax = 0;
  for (const i of items) {
    const line = i.unitPrice * i.qty;
    const lineDisc = line * (i.discountPct / 100);
    subtotal += line;
    discount += lineDisc;
    tax += (line - lineDisc) * (i.gstPct / 100);
  }
  const beforeExtra = subtotal - discount + tax;
  const extra = Math.min(Math.max(extraDiscount, 0), beforeExtra);
  return {
    subtotal: round2(subtotal),
    discount: round2(discount + extra),
    tax: round2(tax),
    grandTotal: round2(beforeExtra - extra),
  };
}

export const uid = (prefix = ''): string =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
