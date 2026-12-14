import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ShopService } from '../services/shop.service';

/** Owner pages require an owner session. */
export const ownerGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isOwner()) return true;
  return inject(Router).createUrlTree(['/owner/login'], { queryParams: { returnUrl: state.url } });
};

/** Logged-in owners skip the login page. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isOwner() ? inject(Router).createUrlTree(['/owner/dashboard']) : true;
};

/** Storefront routes need a valid shop ID from the QR code. */
export const shopGuard: CanActivateFn = route => {
  const id = (route.paramMap.get('shopId') ?? '').toUpperCase();
  if (inject(ShopService).getShop(id)) return true;
  return inject(Router).createUrlTree(['/shop-not-found']);
};
