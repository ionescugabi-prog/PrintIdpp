import test from 'node:test';
import assert from 'node:assert/strict';
import { I18N, Client, Configurator, catalog } from '../src/generated/model.mjs';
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
