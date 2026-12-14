import { Component, input } from '@angular/core';
import { Order, ShopSettings } from '../../models';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../core/utils/pricing';
import { InrPipe, WhenPipe } from '../pipes/format.pipes';

/**
 * 80 mm thermal-style receipt. Has the .print-area class, so window.print()
 * prints only this element (see styles.css @media print).
 */
@Component({
  selector: 'app-receipt',
  imports: [TranslatePipe, InrPipe, WhenPipe],
  template: `
    <div class="print-area mx-auto w-full max-w-[320px] bg-white p-5 font-mono text-[12px] leading-relaxed text-slate-800" [class.shadow-card]="framed()" [class.rounded-xl]="framed()" [class.ring-1]="framed()" [class.ring-slate-200]="framed()">
      <div class="text-center">
        <div class="text-sm font-bold uppercase">{{ settings()?.name }}</div>
        <div class="text-[11px] text-slate-500">{{ settings()?.address }}</div>
        <div class="text-[11px] text-slate-500">{{ settings()?.phone }}</div>
        @if (settings()?.showGstOnReceipt && settings()?.gstin) { <div class="text-[11px]">{{ 'pos.gstin' | t }}: {{ settings()?.gstin }}</div> }
        @if (settings()?.receiptHeader) { <div class="mt-1 text-[11px] italic">{{ settings()?.receiptHeader }}</div> }
      </div>
      <div class="my-2 border-t border-dashed border-slate-400"></div>
      <div class="flex justify-between"><span>{{ 'pos.billNo' | t }}: {{ order().number }}</span><span>{{ order().createdAt | when: 'date' }}</span></div>
      <div class="flex justify-between"><span>{{ order().customerName || ('om.walkIn' | t) }}</span><span>{{ order().createdAt | when: 'time' }}</span></div>
      @if (order().mobile) { <div>{{ order().mobile }}</div> }
      <div class="my-2 border-t border-dashed border-slate-400"></div>
      <div class="flex font-bold"><span class="flex-1">{{ 'common.items' | t }}</span><span class="w-10 text-right">{{ 'common.qty' | t }}</span><span class="w-20 text-right">{{ 'common.total' | t }}</span></div>
      @for (i of order().items; track i.productId) {
        <div class="flex">
          <span class="flex-1 truncate pr-1">{{ i.name }}</span>
          <span class="w-10 text-right">{{ i.qty }}</span>
          <span class="w-20 text-right">{{ unit(i) * i.qty | inr: true }}</span>
        </div>
      }
      <div class="my-2 border-t border-dashed border-slate-400"></div>
      <div class="flex justify-between"><span>{{ 'cart.subtotal' | t }}</span><span>{{ order().subtotal | inr: true }}</span></div>
      @if (order().discount) { <div class="flex justify-between"><span>{{ 'cart.discount' | t }}</span><span>-{{ order().discount | inr: true }}</span></div> }
      @if (settings()?.showGstOnReceipt) { <div class="flex justify-between"><span>{{ 'cart.tax' | t }}</span><span>{{ order().tax | inr: true }}</span></div> }
      <div class="mt-1 flex justify-between text-sm font-bold"><span>{{ 'cart.grandTotal' | t }}</span><span>{{ order().grandTotal | inr: true }}</span></div>
      <div class="my-2 border-t border-dashed border-slate-400"></div>
      <div class="flex justify-between"><span>{{ 'om.payment' | t }}</span><span>{{ 'pay.' + order().paymentMethod | t }} · {{ 'paystatus.' + order().paymentStatus | t }}</span></div>
      @if (order().cashReceived) {
        <div class="flex justify-between"><span>{{ 'pos.received' | t }}</span><span>{{ order().cashReceived! | inr: true }}</span></div>
        <div class="flex justify-between"><span>{{ 'pos.change' | t }}</span><span>{{ order().cashReceived! - order().grandTotal | inr: true }}</span></div>
      }
      <div class="my-2 border-t border-dashed border-slate-400"></div>
      <div class="text-center text-[11px]">{{ settings()?.receiptFooter }}</div>
      <div class="mt-1 text-center font-bold">{{ 'pos.thankYou' | t }}</div>
    </div>
  `,
})
export class ReceiptComponent {
  readonly order = input.required<Order>();
  readonly settings = input<ShopSettings | undefined>();
  readonly framed = input(true);
  unit(i: Order['items'][number]): number { return finalUnitPrice(i.unitPrice, i.discountPct, i.gstPct); }
}
