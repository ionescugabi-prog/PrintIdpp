import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StorefrontState } from './storefront-state';
import { artworkCopy, inspectArtworkMarkers, templateCopy, templateGeometry, buildArtworkTemplate, type ArtworkStatus, type Locale, type Product } from './generated/model.mjs';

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
 private readonly artworkFile = viewChild<ElementRef<HTMLInputElement>>('artworkFile');
 private artworkGeneration = 0;
 readonly artwork = signal<{code: ArtworkStatus; name: string; size: number}>({code:'empty',name:'',size:0});
 readonly artworkWords = computed(() => artworkCopy[this.state.locale()]);
 readonly artworkFilename = computed(() => {
   const a = this.artwork();
   return a.name ? a.name+' · '+new Intl.NumberFormat(this.state.locale(),{maximumFractionDigits:2}).format(a.size/1000000)+' MB' : '';
 });
 readonly templateWords = computed(() => templateCopy[this.state.locale()]);
 readonly geometry = computed(() => templateGeometry(this.state.selected(),this.state.draft()));
 readonly templateFailed = signal(false);
 readonly templateDescription = computed(() => {
   const g = this.geometry(), t = this.templateWords();
   if (this.templateFailed()) return t.error;
   if ('error' in g) return t[g.error];
   return g.w+' × '+g.h+' mm · '+(g.w+2*g.b)+' × '+(g.h+2*g.b)+' mm PDF'+(g.folds.length?' · '+t.fold:'')+(g.master?' · '+t.master:'');
 });
 readonly templateDisabled = computed(() => 'error' in this.geometry());
 clearArtwork(code: ArtworkStatus = 'empty'): void {
   this.artworkGeneration++;
   const input = this.artworkFile()?.nativeElement;
   if (input) input.value = '';
   this.artwork.set({code,name:'',size:0});
 }
 private invalidateArtwork(): void {
   if (!['empty','stale'].includes(this.artwork().code)) this.clearArtwork('stale');
   this.templateFailed.set(false);
 }
 async selectArtwork(event: Event): Promise<void> {
   const file = (event.target as HTMLInputElement).files?.[0];
   if (!file) { this.clearArtwork(); return; }
   const generation = ++this.artworkGeneration;
   this.artwork.set({code:'checking',name:file.name,size:file.size});
   const code = await inspectArtworkMarkers(file);
   if (generation === this.artworkGeneration) this.artwork.set({code,name:file.name,size:file.size});
 }
 downloadTemplate(guides: boolean): void {
   const g = this.geometry(), p = this.state.selected();
   if ('error' in g || !p) return;
   this.templateFailed.set(false);
   let url: string | undefined;
   try {
     const blob = new Blob([buildArtworkTemplate(g,guides)],{type:'application/pdf'});
     url = URL.createObjectURL(blob);
     const anchor = this.document.createElement('a');
     anchor.href = url;
     anchor.download = 'printidoo-'+p.id+'-'+g.w+'x'+g.h+(guides?'-guides':'-blank')+'.pdf';
     this.document.body.append(anchor);
     try { anchor.click(); } finally { anchor.remove(); }
   } catch { this.templateFailed.set(true); }
   finally { if (url) { const released = url; setTimeout(() => URL.revokeObjectURL(released),1000); } }
 }
 locale(value: Locale): void {
   this.state.locale.set(value);
   this.document.documentElement.lang = value;
   this.state.summary.set(false);
 }
 open(p: Product): void {
   this.clearArtwork();
   this.templateFailed.set(false);
   this.state.open(p);
   requestAnimationFrame(() => this.config()?.nativeElement.scrollIntoView({block:'start'}));
 }
 search(event: Event): void { this.state.search.set((event.target as HTMLInputElement).value); }
 number(key: string, event: Event): void { this.invalidateArtwork(); this.state.change(key, (event.target as HTMLInputElement).valueAsNumber); }
 select(key: string, event: Event): void { this.invalidateArtwork(); this.state.change(key, (event.target as HTMLSelectElement).value); }
 check(key: string, event: Event): void { this.invalidateArtwork(); this.state.change(key, (event.target as HTMLInputElement).checked); }
}
