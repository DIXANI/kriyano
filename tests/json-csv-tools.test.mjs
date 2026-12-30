import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatJsonInput,
  sortJsonKeys,
  csvToJson,
  detectCsvDelimiter,
  parseCsvRows,
  jsonToCsv,
  guardFormulaInjection,
} from '../src/utils/json-csv-tools.mjs';

test('JSON formatter formats with 2-space, 4-space, and tab indentation', () => {
  const input = '{"b":1,"a":2}';
  const two = formatJsonInput(input, { indent: '2' });
  assert.equal(two.valid, true);
  assert.equal(two.formatted, '{\n  "b": 1,\n  "a": 2\n}');

  const four = formatJsonInput(input, { indent: '4' });
  assert.equal(four.valid, true);
  assert.equal(four.formatted, '{\n    "b": 1,\n    "a": 2\n}');

  const tab = formatJsonInput(input, { indent: 'tab' });
  assert.equal(tab.valid, true);
  assert.equal(tab.formatted, '{\n\t"b": 1,\n\t"a": 2\n}');
});

test('JSON formatter sortKeys sorts keys A-Z at every level while preserving array order', () => {
  const input = '{"z":1,"a":{"d":4,"b":2},"list":[{"y":1,"x":2}]}';
  const unsorted = formatJsonInput(input, { sortKeys: false });
  assert.equal(unsorted.valid, true);
  assert.deepEqual(Object.keys(unsorted.data), ['z', 'a', 'list']);

  const sorted = formatJsonInput(input, { sortKeys: true });
  assert.equal(sorted.valid, true);
  assert.deepEqual(Object.keys(sorted.data), ['a', 'list', 'z']);
  assert.deepEqual(Object.keys(sorted.data.a), ['b', 'd']);
  assert.deepEqual(Object.keys(sorted.data.list[0]), ['x', 'y']);
  assert.deepEqual(sortJsonKeys([3, 1, 2]), [3, 1, 2]);
});

test('JSON formatter reports exact line/column and plain-English likely causes for common errors', () => {
  const trailingComma = formatJsonInput('{\n  "a": 1,\n}');
  assert.equal(trailingComma.valid, false);
  assert.equal(trailingComma.line, 3);
  assert.match(trailingComma.likelyCause, /trailing comma/i);

  const singleQuotes = formatJsonInput("{\n  'a': 1\n}");
  assert.equal(singleQuotes.valid, false);
  assert.equal(singleQuotes.line, 2);
  assert.match(singleQuotes.likelyCause, /single quotes/i);

  const unquotedKey = formatJsonInput('{\n  name: "kriyano"\n}');
  assert.equal(unquotedKey.valid, false);
  assert.equal(unquotedKey.line, 2);
  assert.match(unquotedKey.likelyCause, /unquoted/i);

  const comments = formatJsonInput('{\n  // comment\n  "a": 1\n}');
  assert.equal(comments.valid, false);
  assert.equal(comments.line, 2);
  assert.match(comments.likelyCause, /comments/i);

  const missingComma = formatJsonInput('{\n  "a": 1\n  "b": 2\n}');
  assert.equal(missingComma.valid, false);
  assert.equal(missingComma.line, 3);
  assert.match(missingComma.likelyCause, /missing comma/i);

  const missingCloser = formatJsonInput('{\n  "a": [1, 2\n');
  assert.equal(missingCloser.valid, false);
  assert.match(missingCloser.likelyCause, /closing/i);
});

test('CSV parser handles quoted fields, escaped quotes, embedded commas and newlines, CRLF/LF, and BOM', () => {
  const csv = '\uFEFFid,note,amount\r\n"001","Hello, ""world""\nLine 2",100\r\n"002","Plain",200\n';
  const rows = parseCsvRows(csv, ',');
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], ['id', 'note', 'amount']);
  assert.deepEqual(rows[1], ['001', 'Hello, "world"\nLine 2', '100']);
  assert.deepEqual(rows[2], ['002', 'Plain', '200']);

  const res = csvToJson(csv);
  assert.equal(res.hadBom, true);
  assert.equal(res.rowCount, 2);
  assert.equal(res.columnCount, 3);
  assert.equal(res.data[0].id, '001');
  assert.equal(res.data[0].note, 'Hello, "world"\nLine 2');
});

test('CSV delimiter auto-detection works for comma, semicolon, tab, and pipe', () => {
  assert.equal(detectCsvDelimiter('a,b,c\n1,2,3'), ',');
  assert.equal(detectCsvDelimiter('a;b;c\n1;2;3'), ';');
  assert.equal(detectCsvDelimiter('a\tb\tc\n1\t2\t3'), '\t');
  assert.equal(detectCsvDelimiter('a|b|c\n1|2|3'), '|');

  const semi = csvToJson('a;b\n1;2');
  assert.equal(semi.detectedDelimiter, ';');
  assert.deepEqual(semi.data, [{ a: '1', b: '2' }]);

  const manual = csvToJson('a;b\n1;2', { delimiter: ',' });
  assert.equal(manual.usedDelimiter, ',');
  assert.deepEqual(manual.data, [{ 'a;b': '1;2' }]);
});

test('CSV to JSON reports duplicate headers and makes them unique with suffixes', () => {
  const res = csvToJson('id,name,name,name_2\n1,A,B,C');
  assert.deepEqual(res.duplicateHeaders, ['name', 'name_2']);
  assert.deepEqual(res.headers, ['id', 'name', 'name_2', 'name_2_2']);
  assert.ok(res.warnings.some((w) => /duplicate header/i.test(w)));
  assert.deepEqual(res.data, [{ id: '1', name: 'A', name_2: 'B', name_2_2: 'C' }]);
});

test('CSV to JSON reports ragged rows with row numbers', () => {
  const res = csvToJson('a,b,c\n1,2,3\n4,5\n6,7,8,9');
  assert.equal(res.raggedRows.length, 2);
  assert.deepEqual(res.raggedRows[0], { rowNumber: 3, found: 2, expected: 3 });
  assert.deepEqual(res.raggedRows[1], { rowNumber: 4, found: 4, expected: 3 });
  assert.ok(res.warnings.some((w) => w.includes('row 3') && w.includes('row 4')));
});

test('CSV to JSON type inference preserves leading zeros when off and converts primitives when on', () => {
  const input = 'code,qty,active,note\n00125,42,true,\n009,3.5,false,null';
  const stringsOnly = csvToJson(input, { inferTypes: false });
  assert.deepEqual(stringsOnly.data[0], { code: '00125', qty: '42', active: 'true', note: '' });

  const inferred = csvToJson(input, { inferTypes: true });
  assert.deepEqual(inferred.data[0], { code: 125, qty: 42, active: true, note: null });
  assert.deepEqual(inferred.data[1], { code: 9, qty: 3.5, active: false, note: null });
});

test('CSV to JSON supports no-header array-of-arrays mode and minified output', () => {
  const res = csvToJson('a,b\n1,2', { firstRowHeader: false, pretty: false });
  assert.deepEqual(res.data, [['a', 'b'], ['1', '2']]);
  assert.equal(res.json, '[["a","b"],["1","2"]]');
});

test('JSON to CSV flattens nested objects, preserves first-seen key order, and serializes arrays', () => {
  const input = JSON.stringify([
    { id: 1, address: { city: 'Austin', zip: '78701' }, tags: ['a', 'b'] },
    { id: 2, role: 'admin', address: { city: 'Boston' } },
  ]);
  const res = jsonToCsv(input, { flatten: true });
  assert.deepEqual(res.headers, ['id', 'address.city', 'address.zip', 'tags', 'role']);
  assert.equal(res.rowCount, 2);
  assert.equal(res.columnCount, 5);
  assert.match(res.csv, /"\[""a"",""b""\]"/);

  const unflattened = jsonToCsv(input, { flatten: false });
  assert.deepEqual(unflattened.headers, ['id', 'address', 'tags', 'role']);
  assert.match(unflattened.csv, /"{""city"":""Austin"",""zip"":""78701""}"/);
});

test('JSON to CSV supports single object and NDJSON, and reports NDJSON line errors', () => {
  const single = jsonToCsv('{"name":"Kriyano","port":8080}');
  assert.equal(single.detectedFormat, 'object');
  assert.equal(single.rowCount, 1);

  const ndjson = '{"id":1,"name":"A"}\n{"id":2,"name":"B"}\n';
  const nd = jsonToCsv(ndjson);
  assert.equal(nd.detectedFormat, 'ndjson');
  assert.equal(nd.rowCount, 2);
  assert.deepEqual(nd.headers, ['id', 'name']);

  assert.throws(
    () => jsonToCsv('{"id":1}\n{"id":2\n{"id":3}'),
    /line 2/i
  );
});

test('JSON to CSV formula-injection guard prefixes =, +, -, @ when enabled and can be toggled off', () => {
  assert.equal(guardFormulaInjection('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(guardFormulaInjection('+123'), "'+123");
  assert.equal(guardFormulaInjection('-5'), "'-5");
  assert.equal(guardFormulaInjection('@cmd'), "'@cmd");
  assert.equal(guardFormulaInjection('normal'), 'normal');

  const input = JSON.stringify([{ formula: '=1+1', neg: '-42', ok: 'hello' }]);
  const guarded = jsonToCsv(input, { formulaGuard: true });
  assert.equal(guarded.rows[0][0], "'=1+1");
  assert.equal(guarded.rows[0][1], "'-42");
  assert.equal(guarded.rows[0][2], 'hello');

  const unguarded = jsonToCsv(input, { formulaGuard: false });
  assert.equal(unguarded.rows[0][0], '=1+1');
  assert.equal(unguarded.rows[0][1], '-42');
});
