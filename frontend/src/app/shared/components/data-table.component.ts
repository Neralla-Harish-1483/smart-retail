import { Component, input } from '@angular/core';

/**
 * Card shell for tables: toolbar slot, horizontally scrollable body, footer (pagination) slot.
 * Usage:
 *   <app-data-table>
 *     <div table-toolbar>…filters…</div>
 *     <table class="table">…</table>
 *     <app-pagination table-footer … />
 *   </app-data-table>
 */
@Component({
  selector: 'app-data-table',
  template: `
    <div class="card overflow-hidden">
      <ng-content select="[table-toolbar]" />
      <div class="table-wrap" [class.max-h-[70vh]]="stickyHeader()" [class.overflow-y-auto]="stickyHeader()">
        <ng-content />
      </div>
      <div class="border-t border-slate-100 empty:hidden"><ng-content select="[table-footer]" /></div>
    </div>
  `,
})
export class DataTableComponent {
  readonly stickyHeader = input(false);
}
