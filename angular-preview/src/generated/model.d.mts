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

export type MarkerStatus = 'extension' | 'size' | 'header' | 'tail' | 'unreadable' | 'candidate';
export type ArtworkStatus = MarkerStatus | 'empty' | 'checking' | 'stale';
export const artworkCopy: Record<Locale, Record<ArtworkStatus | 'title' | 'privacy' | 'label' | 'clear' | 'pending', string>>;
export function inspectArtworkMarkers(file: File): Promise<MarkerStatus>;
export interface ValidTemplate { w: number; h: number; b: number; safe: number; folds: number[]; master: boolean; }
export type TemplateGeometry = ValidTemplate | {error: 'invalid' | 'tiny'};
export const templateCopy: Record<Locale, Record<'title'|'note'|'guide'|'clean'|'invalid'|'tiny'|'fold'|'master'|'error', string>>;
export function templateGeometry(p: Product | null, d: Draft | null): TemplateGeometry;
export function artworkGeometry(input: {w:number; h:number; b:number; safe:number; profile:string; foldType?:string}): TemplateGeometry;
export function buildArtworkTemplate(g: ValidTemplate, guides: boolean, pages?: number): string;
