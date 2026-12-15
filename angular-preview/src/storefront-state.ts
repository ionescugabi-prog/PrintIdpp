import { Injectable, computed, signal } from '@angular/core';
import { catalog, Client, Configurator, I18N, copy, type Locale, type Named, type Product, type Draft, type Value, type Field } from './generated/model.mjs';

@Injectable()
export class StorefrontState {
  readonly locale = signal<Locale>('ro');
  readonly category = signal('');
  readonly search = signal('');
  readonly selected = signal<Product | null>(null);
  readonly draft = signal<Draft | null>(null);
  readonly summary = signal(false);
  readonly categories = [{id:'',nameRo:'Toate',nameEn:'All'}, ...catalog.categories];
  readonly words = computed(() => copy[this.locale()]);
  readonly products = computed(() => Client.filterProducts(catalog, this.category(), this.search(), this.locale()));
  readonly fields = computed(() => {
    const p = this.selected(), d = this.draft();
    return p && d ? Configurator.fields(p, d) : [];
  });
  readonly issues = computed(() => {
    const p = this.selected(), d = this.draft();
    return p && d ? Configurator.validateDraft(p, d).map(issue => I18N.localizedIssue(issue, this.locale())) : [];
  });
  name(row: Named): string { return I18N.localizedName(row, this.locale()); }
  tr(text: string): string { return I18N.translate(text, this.locale()); }
  open(p: Product): void { this.selected.set(p); this.draft.set(Configurator.newDraft(p)); this.summary.set(false); }
  change(key: string, value: Value): void {
    const p = this.selected(), d = this.draft();
    if (p && d) this.draft.set(Configurator.changeDraft(p, d, key, value));
    this.summary.set(false);
  }
  value(f: Field): Value { return this.draft()?.[f.key] ?? ''; }
  display(f: Field): string {
    const value = this.value(f);
    if (typeof value === 'boolean') return this.words()[value ? 'yes' : 'no'];
    return this.tr(String(f.options?.find(o => o.value === value)?.label ?? value));
  }
  showSummary(): void { if (this.selected() && !this.issues().length) this.summary.set(true); }
}
