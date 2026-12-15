export type Locale = 'ro' | 'en';
export type Value = string | number | boolean;
export type Draft = Record<string, Value>;
export interface Named { id: string; nameRo: string; nameEn: string; }
export interface Product extends Named { categoryId: string; commercialEnabled: boolean; }
export interface Catalog { categories: Named[]; products: Product[]; }
export interface Field { key: string; label: string; type: 'number' | 'select' | 'checkbox'; options?: { value: string; label: string }[]; min?: number; max?: number; step?: number; }
export const I18N: { translate(text: string, locale: Locale): string; localizedName(row: Named, locale: Locale): string; localizedIssue(text: string, locale: Locale): string };
export const Client: { filterProducts(c: Catalog, category: string, search: string, locale: Locale): Product[] };
export const Configurator: { newDraft(p: Product): Draft; fields(p: Product, d: Draft): Field[]; validateDraft(p: Product, d: Draft): string[]; changeDraft(p: Product, d: Draft, key: string, value: Value): Draft };
export const catalog: Catalog;
export const copy: Record<Locale, Record<string, string>>;
