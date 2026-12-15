import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorefrontState } from './storefront-state';
import type { Locale, Product } from './generated/model.mjs';

@Component({
 selector: 'pi-storefront',
 standalone: true,
 providers: [StorefrontState],
 templateUrl: './storefront.html'
})
export class Storefront {
 readonly state = inject(StorefrontState);
 private readonly document = inject(DOCUMENT);
 private readonly config = viewChild<ElementRef<HTMLElement>>('config');
 locale(value: Locale): void {
   this.state.locale.set(value);
   this.document.documentElement.lang = value;
   this.state.summary.set(false);
 }
 open(p: Product): void {
   this.state.open(p);
   requestAnimationFrame(() => this.config()?.nativeElement.scrollIntoView({block:'start'}));
 }
 search(event: Event): void { this.state.search.set((event.target as HTMLInputElement).value); }
 number(key: string, event: Event): void { this.state.change(key, (event.target as HTMLInputElement).valueAsNumber); }
 select(key: string, event: Event): void { this.state.change(key, (event.target as HTMLSelectElement).value); }
 check(key: string, event: Event): void { this.state.change(key, (event.target as HTMLInputElement).checked); }
}
