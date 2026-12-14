import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import { ORDER_TYPES, OrderType, PAYMENT_METHODS, PaymentMethod } from '../../../models';
import { StoreContextService } from '../../../core/services/store-context.service';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/order.service';
import { PaymentService } from '../../../core/services/payment.service';
import { CustomerIdentityService } from '../../../core/services/customer-identity.service';
import { ToastService } from '../../../core/services/ui.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../../core/utils/pricing';
import { InrPipe } from '../../../shared/pipes/format.pipes';
import { FieldErrorComponent } from '../../../shared/components/field-error.component';
import { OrderSummaryComponent } from '../../../shared/components/order-summary.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';

export const MOBILE_PATTERN = /^[6-9]\d{9}$/;

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe,
    FieldErrorComponent, OrderSummaryComponent, EmptyStateComponent],
  templateUrl: './checkout.component.html',
})
export class CheckoutComponent {
  readonly ctx = inject(StoreContextService);
  readonly cart = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly payments = inject(PaymentService);
  private readonly identity = inject(CustomerIdentityService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly orderTypes = ORDER_TYPES;
  readonly methods: { key: PaymentMethod; icon: string; hint: string }[] = [
    { key: 'Cash', icon: 'banknote', hint: 'co.payCashHint' },
    { key: 'UPI', icon: 'smartphone', hint: 'co.payUpiHint' },
    { key: 'Online', icon: 'credit-card', hint: 'co.payOnlineHint' },
  ];
  readonly stage = signal<'idle' | 'paying' | 'placing'>('idle');

  readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.identity.me().name, [Validators.required, Validators.minLength(2)]],
    mobile: [this.identity.me().mobile, [Validators.required, Validators.pattern(MOBILE_PATTERN)]],
    orderType: ['Takeaway' as OrderType, Validators.required],
    paymentMethod: ['UPI' as PaymentMethod, Validators.required],
  });

  unit(p: { sellingPrice: number; discountPct: number; gstPct: number }): number {
    return finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error(this.i18n.t('val.fixErrors'));
      return;
    }
    if (this.cart.stockIssues().length) {
      this.toast.error(this.i18n.t('cart.stockChanged'));
      this.router.navigate(['/shop', this.ctx.shopId(), 'cart']);
      return;
    }
    const v = this.form.getRawValue();
    this.stage.set(v.paymentMethod === 'Cash' ? 'placing' : 'paying');

    // DEMO: PaymentService simulates the gateway – no money is charged.
    this.payments.process(v.paymentMethod, this.cart.totals().grandTotal).pipe(
      switchMap(pay => {
        this.stage.set('placing');
        return this.orders.place({
          shopId: this.ctx.shopId(),
          channel: 'qr',
          customerName: v.name,
          mobile: v.mobile,
          orderType: v.orderType,
          lines: this.cart.lines(),
          paymentMethod: v.paymentMethod,
          paymentStatus: pay.status,
          paymentRef: pay.reference,
        });
      }),
    ).subscribe({
      next: order => {
        this.identity.remember(v.name.trim(), v.mobile);
        this.cart.clear();
        this.stage.set('idle');
        this.router.navigate(['/shop', this.ctx.shopId(), 'order', order.id], { replaceUrl: true });
      },
      error: (err: Error) => {
        this.stage.set('idle');
        const reason = err.message.startsWith('INSUFFICIENT_STOCK')
          ? this.i18n.t('cart.stockChanged') : this.i18n.t('common.error');
        this.toast.error(this.i18n.t('co.failed', { reason }));
      },
    });
  }
}
