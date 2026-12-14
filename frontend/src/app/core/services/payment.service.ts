import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { PaymentMethod, PaymentStatus } from '../../models';

export interface PaymentResult {
  status: PaymentStatus;
  reference?: string;
  /** Always true in this build: no money moves. */
  simulated: true;
}

/**
 * DEMO ONLY. No payment gateway is connected and no real transaction happens.
 * UPI/Online are marked Paid after a short delay so the flow can be shown;
 * replace `process` with the gateway integration (e.g. Razorpay via FastAPI).
 */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  process(method: PaymentMethod, amount: number): Observable<PaymentResult> {
    if (method === 'Cash') {
      return of<PaymentResult>({ status: 'Pending', simulated: true }).pipe(delay(300));
    }
    const reference = `DEMO-${Date.now().toString().slice(-8)}`;
    void amount;
    return of<PaymentResult>({ status: 'Paid', reference, simulated: true }).pipe(delay(900));
  }
}
