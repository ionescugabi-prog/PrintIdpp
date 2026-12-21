import test from 'node:test';
import assert from 'node:assert/strict';
import { I18N, Client, Configurator, catalog, inspectArtworkMarkers, templateGeometry, artworkGeometry, buildArtworkTemplate } from '../src/generated/model.mjs';
test('public demo catalog remains noncommercial and bilingual', () => {
 assert.equal(catalog.products.length, 40);
 assert.equal(catalog.categories.length, 10);
 assert.ok(catalog.products.every(p => p.commercialEnabled === false && p.nameRo && p.nameEn));
 assert.equal(new Set(catalog.products.map(p => p.id)).size, 40);
});
test('existing search and draft validation are reused', () => {
 const [p] = Client.filterProducts(catalog, '', 'carti de vizita', 'ro');
 assert.equal(p.id, 'business-card');
 assert.equal(I18N.localizedName(p,'en'), 'Business cards');
 const d = Configurator.newDraft(p);
 assert.equal(d.quantity, 500);
 assert.deepEqual(Configurator.validateDraft(p,d), []);
 assert.ok(Configurator.validateDraft(p,Configurator.changeDraft(p,d,'quantity',0)).length);
});

test('local PDF checks use only bounded marker reads and do not claim approval', async () => {
 const file = (name, data) => new File([data],name,{type:'application/pdf'});
 assert.equal(await inspectArtworkMarkers(file('sample.PDF','%PDF-1.7\n%%EOF\n')),'candidate');
 assert.equal(await inspectArtworkMarkers(file('sample.txt','%PDF-1.7\n%%EOF\n')),'extension');
 assert.equal(await inspectArtworkMarkers(file('empty.pdf','')),'size');
 assert.equal(await inspectArtworkMarkers(file('invalid.pdf','not PDF')),'header');
 assert.equal(await inspectArtworkMarkers(file('truncated.pdf','%PDF-1.7\npartial')),'tail');
 assert.equal(await inspectArtworkMarkers({name:'large.pdf',size:20000001,slice(){throw Error('must not read');}}),'size');
 const reads=[];
 const large={name:'bounded.pdf',size:20000000,slice(start,end){reads.push([start,end]);return new Blob([start===0?'%PDF-1.7\n':'%%EOF\n']);}};
 assert.equal(await inspectArtworkMarkers(large),'candidate');
 assert.deepEqual(reads,[[0,16],[19995904,undefined]]);
});
test('template geometry and PDF bytes are the existing public demo model', () => {
 const p = catalog.products.find(x=>x.id==='business-card');
 const d = Configurator.newDraft(p);
 const g = templateGeometry(p,d);
 assert.deepEqual(g,{w:90,h:50,b:2,safe:3,folds:[],master:false});
 const guide=buildArtworkTemplate(g,true), blank=buildArtworkTemplate(g,false);
 assert.match(guide,/\/TrimBox \[5\.66929 5\.66929 260\.78740 147\.40157\]/);
 assert.match(guide,/1 0 0 RG/);
 assert.doesNotMatch(blank,/1 0 0 RG/);
 assert.equal(guide.slice(Number(guide.match(/startxref\n(\d+)/)[1]),).startsWith('xref'),true);
 assert.equal(templateGeometry(p,Configurator.changeDraft(p,d,'widthMm',0)).error,'invalid');
 const folded = catalog.products.find(x=>x.id==='leaflet');
 const foldedDraft=Configurator.newDraft(folded);
 const geometry=templateGeometry(folded,foldedDraft);
 assert.ok(geometry.folds.length>=1);
});

test('shared 3mm geometry and bounded multi-page PDF object graph', () => {
 const g=artworkGeometry({w:90,h:50,b:3,safe:3,profile:'flat'});
 assert.deepEqual(g,{w:90,h:50,b:3,safe:3,folds:[],master:false});
 for(const pages of [1,2,8,16,40,200]) for(const guides of [true,false]){
  const pdf=buildArtworkTemplate(g,guides,pages);
  assert.equal((pdf.match(/\/Type \/Page /g)||[]).length,pages);
  assert.equal((pdf.match(/\/TrimBox \[8\.50394 8\.50394 263\.62205 150\.23622\]/g)||[]).length,pages);
  assert.ok(pdf.includes('/Count '+pages+' >>'));
  assert.ok(pdf.includes('/Info '+(2*pages+3)+' 0 R'));
  const start=Number(pdf.match(/startxref\n(\d+)/)[1]);
  const xref=pdf.slice(start).split('\n');
  for(let id=1;id<=2*pages+3;id++){
   const off=Number(xref[id+2].slice(0,10));
   assert.ok(pdf.slice(off).startsWith(id+' 0 obj\n'));
  }
  assert.equal((pdf.match(/1 0 0 RG/g)||[]).length,guides?pages:0);
 }
 for(const pages of [0,-1,1.5,201,NaN,'2']) assert.throws(()=>buildArtworkTemplate(g,true,pages),RangeError);
 for(const bad of [{...g,w:Infinity},{...g,folds:[80,20]},{...g,safe:30}])assert.throws(()=>buildArtworkTemplate(bad,false),RangeError);
 assert.equal(artworkGeometry({w:10,h:5,b:3,safe:3,profile:'flat'}).error,'tiny');
 assert.equal(artworkGeometry({w:90,h:50,b:3,safe:3,profile:'unknown'}).error,'invalid');
});
