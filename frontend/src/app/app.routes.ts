import { Routes } from '@angular/router';
import { guestGuard, ownerGuard, shopGuard } from './core/guards/auth.guards';
import { CustomerLayoutComponent } from './layouts/customer-layout/customer-layout.component';
import { OwnerLayoutComponent } from './layouts/owner-layout/owner-layout.component';

export const DEFAULT_SHOP = 'ABC001';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: `shop/${DEFAULT_SHOP}` },

  // ---------- Customer storefront (opened from the shop's QR code) ----------
  {
    path: 'shop/:shopId',
    component: CustomerLayoutComponent,
    canActivate: [shopGuard],
    children: [
      { path: '', title: 'Home', loadComponent: () => import('./features/customer/home/home.component').then(m => m.HomeComponent) },
      { path: 'products', title: 'Products', loadComponent: () => import('./features/customer/product-list/product-list.component').then(m => m.ProductListComponent) },
      { path: 'product/:productId', title: 'Product', loadComponent: () => import('./features/customer/product-detail/product-detail.component').then(m => m.ProductDetailComponent) },
      { path: 'categories', title: 'Categories', loadComponent: () => import('./features/customer/categories/categories.component').then(m => m.CustomerCategoriesComponent) },
      { path: 'cart', title: 'Cart', loadComponent: () => import('./features/customer/cart/cart.component').then(m => m.CartComponent) },
      { path: 'checkout', title: 'Checkout', loadComponent: () => import('./features/customer/checkout/checkout.component').then(m => m.CheckoutComponent) },
      { path: 'order/:orderId', title: 'Order confirmed', loadComponent: () => import('./features/customer/order-confirmation/order-confirmation.component').then(m => m.OrderConfirmationComponent) },
      { path: 'orders', title: 'My orders', loadComponent: () => import('./features/customer/order-history/order-history.component').then(m => m.OrderHistoryComponent) },
    ],
  },
  { path: 'shop-not-found', title: 'Shop not found', loadComponent: () => import('./features/customer/shop-not-found.component').then(m => m.ShopNotFoundComponent) },

  // ---------- Owner ----------
  { path: 'owner/login', title: 'Owner login', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  {
    path: 'owner',
    component: OwnerLayoutComponent,
    canActivate: [ownerGuard],
    canActivateChild: [ownerGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard', loadComponent: () => import('./features/owner-dashboard/owner-dashboard').then(m => m.OwnerDashboardComponent) },
      { path: 'products', title: 'Products', loadComponent: () => import('./features/products/product-list.component').then(m => m.OwnerProductListComponent) },
      { path: 'products/new', title: 'New product', loadComponent: () => import('./features/products/product-form.component').then(m => m.ProductFormComponent) },
      { path: 'products/:id/edit', title: 'Edit product', loadComponent: () => import('./features/products/product-form.component').then(m => m.ProductFormComponent) },
      { path: 'products/:id', title: 'Product', loadComponent: () => import('./features/products/product-view.component').then(m => m.ProductViewComponent) },
      { path: 'categories', title: 'Categories', loadComponent: () => import('./features/categories/categories.component').then(m => m.CategoriesComponent) },
      { path: 'inventory', title: 'Inventory', loadComponent: () => import('./features/inventory/inventory.component').then(m => m.InventoryComponent) },
      { path: 'orders', title: 'Orders', loadComponent: () => import('./features/orders/orders.component').then(m => m.OrdersComponent) },
      { path: 'pos', title: 'POS Billing', loadComponent: () => import('./features/pos/pos.component').then(m => m.PosComponent) },
      { path: 'customers', title: 'Customers', loadComponent: () => import('./features/customers/customers.component').then(m => m.CustomersComponent) },
      { path: 'reports', title: 'Reports', loadComponent: () => import('./features/reports/reports.component').then(m => m.ReportsComponent) },
      { path: 'qr', title: 'QR Management', loadComponent: () => import('./features/qr-management/qr-management.component').then(m => m.QrManagementComponent) },
      { path: 'settings', title: 'Settings', loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent) },
    ],
  },

  { path: '**', loadComponent: () => import('./features/customer/shop-not-found.component').then(m => m.ShopNotFoundComponent), data: { notFound: true } },
];
