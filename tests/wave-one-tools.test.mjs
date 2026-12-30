import test from 'node:test';
import assert from 'node:assert/strict';
import { compareText } from '../src/utils/text-diff.mjs';
import { testPattern } from '../src/utils/regex-tester.mjs';
import { generate, randomIndex, settings, words } from '../src/utils/secrets.mjs';
import { buildLink, bulkLinks, exportLinks, presets } from '../src/utils/utm.mjs';

test('diff aligns lines, pairs changed words and emits unified text', () => {
  const r = compareText('Release notes\nShip Friday','Release notes\nShip Monday\nNotify team');
  assert.deepEqual([r.added,r.removed,r.unchanged,r.similarity],[2,1,1,40]);
  assert.equal(r.unified,'--- original\n+++ changed\n@@ -1,2 +1,3 @@\n Release notes\n-Ship Friday\n+Ship Monday\n+Notify team');
  assert.deepEqual(r.rows[1].words.filter(w => w.highlight).map(w => w.text),['Friday']);
  assert.equal(r.rows[2].words[2].highlight,true);
});

test('diff filters whitespace, case and blank lines independently', () => {
  assert.equal(compareText('x y','xy',{space:true}).similarity,100);
  assert.equal(compareText('A','a',{fold:true}).unchanged,1);
  assert.equal(compareText('a\n \nb','a\nb',{blank:true}).removed,0);
  assert.equal(compareText('a\nb','a\nc\nb').added,1);
  assert.equal(compareText('a\nb','b').removed,1);
});

test('diff rejects empty or excessive input', () => {
  for (const text of ['', 'a'.repeat(50001),'\n'.repeat(1000)]) assert.throws(() => compareText(text,'a'));
});

test('named and numbered captures are visible and usable in replacements', () => {
  const r = testPattern({ pattern:'(?<year>\\d{4})-(\\d{2})-(\\d{2})',flags:'g',text:'2026-12-30',replacement:'$3/$2/$<year>' });
  assert.equal(r.preview,'30/12/2026');
  assert.deepEqual(r.matches[0].groups,['$1 = 2026','$2 = 12','$3 = 30','year = 2026']);
});

test('zero-width matches advance over Unicode and stop at the cap', () => {
  const run = text => testPattern({pattern:'(?=)',flags:'gu',text});
  assert.deepEqual(run('😀').matches.map(m => m.index),[0,2]);
  assert.equal(run('x'.repeat(500)).matches.length,200);
  assert.equal(run('x'.repeat(500)).truncated,true);
});

test('sticky replacement starts at zero and literals escape slashes', () => {
  const r = testPattern({pattern:'a/b',flags:'y',text:'a/b a/b',replacement:'x'});
  assert.equal(r.preview,'x a/b');
  assert.equal(r.literal,'/a\\/b/y');
});

test('regex guard rejects invalid syntax and excessive length', () => {
  for (const pattern of ['[','x'.repeat(501)]) assert.throws(() => testPattern({pattern,text:''}));
  assert.throws(() => testPattern({pattern:'x',text:'x'.repeat(20001)}));
});

const config = {length:8,lower:true,upper:true,digits:true,symbols:true,exclude:true};
test('password batches guarantee all selected sets and exclude ambiguous symbols', () => {
  const batch = generate(config,50);
  assert.equal(batch.length,50);
  for (const value of batch) {
    assert.equal(value.length,8);
    for (const re of [/[a-z]/,/[A-Z]/,/\d/,/[^a-zA-Z0-9]/]) assert.match(value,re);
    assert.doesNotMatch(value,/[0O1lI]/);
  }
  assert.match(generate({length:128,digits:true})[0],/^\d{128}$/);
});

test('out-of-range settings and empty selections fail', () => {
  assert.throws(() => generate({length:20}));
  assert.throws(() => generate(config,51));
  for (const length of [7,129,8.5]) assert.throws(() => generate({...config,length}));
});

test('rejection sampling discards the incomplete range', () => {
  const samples = [65535,42];
  assert.equal(randomIndex(10,a => a[0]=samples.shift()),2);
  assert.equal(samples.length,0);
});

test('passphrases use distinct dictionary entries and requested format', () => {
  assert.ok(words.length >= 512);
  assert.equal(new Set(words).size,words.length);
  const phrase = generate({mode:'phrase',count:10,separator:'_',capitalise:true,number:true})[0];
  assert.match(phrase,/^(?:[A-Z][a-z]+_){9}[A-Z][a-z]+\d$/);
  assert.ok('fold drop deer muffin'.split(' ').every(w => words.includes(w)));
});

test('tokens encode exact requested byte lengths', () => {
  for (const bytes of [16,32,64]) {
    const token = {mode:'token',bytes};
    assert.equal(settings(token).bits,bytes*8);
    const hex = generate({...token,format:'hex'})[0];
    assert.match(hex,/^[a-f0-9]+$/);
    assert.equal(hex.length,bytes*2);
    const base = generate({...token,format:'base64url'})[0];
    assert.match(base,/^[\w-]+$/);
    assert.equal(Buffer.from(base,'base64url').length,bytes);
  }
});

const shared = {source:'Newsletter',medium:'Email',campaign:'Winter Sale'};
test('UTM worked example preserves query and fragment and lists changes', () => {
  const r = buildLink('https://example.org/shop?size=m#sale',shared);
  assert.equal(r.link,'https://example.org/shop?size=m&utm_source=newsletter&utm_medium=email&utm_campaign=winter_sale#sale');
  assert.equal(r.changes.length,3);
});

test('old tags are replaced and unrelated repeated keys keep their encoding', () => {
  const r = buildLink('https://example.org/?a=a%20b&utm_source=x&a=c&UTM_SOURCE=y&utm_old=t',shared,false);
  assert.equal(r.link,'https://example.org/?a=a%20b&a=c&utm_source=Newsletter&utm_medium=Email&utm_campaign=Winter+Sale');
  assert.deepEqual(r.changes,[]);
});

test('all five presets supply both fields', () => {
  assert.deepEqual(Object.keys(presets),['Pinterest','Instagram','Facebook','Newsletter','WhatsApp']);
  for (const [source,medium] of Object.values(presets)) {
    assert.ok(buildLink('https://example.org',{source,medium,campaign:'a'}).link.includes('utm_medium='+medium));
  }
});

test('bulk links track errors, duplicates and spreadsheet injection', () => {
  const rows = bulkLinks('https://example.org\n=1+1\nhttps://example.org/',shared);
  assert.equal(rows[1].row,2);
  assert.match(rows[1].error,/URL/);
  assert.equal(rows[2].duplicate,1);
  assert.match(exportLinks(rows),/'=1\+1/);
});

test('CSV and TSV combine overrides with shared values', () => {
  for (const d of [',','\t']) {
    const [r] = bulkLinks(['url','source','medium','campaign','term','content'].join(d)+'\n'+
      ['"https://example.org/a,b"','Site','','','Tea','Box'].join(d),shared);
    assert.equal(r.row,2);
    assert.equal(r.link,'https://example.org/a,b?utm_source=site&utm_medium=email&utm_campaign=winter_sale&utm_term=tea&utm_content=box');
  }
});
