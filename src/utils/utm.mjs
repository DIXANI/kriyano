import { parseCsvRows, jsonToCsv } from './json-csv-tools.mjs';

export const presets = {
  Pinterest: ['pinterest','social'],
  Instagram: ['instagram','social'],
  Facebook: ['facebook','social'],
  Newsletter: ['newsletter','email'],
  WhatsApp: ['whatsapp','messaging']
};
export const fields = ['source','medium','campaign','term','content'];

export function buildLink(input, values, normalize = true) {
  let url;
  try {
    if (!/^https?:\/\//i.test(input.trim())) throw Error();
    url = new URL(input.trim());
  } catch {
    throw Error('Enter a complete http:// or https:// URL.');
  }
  const changes = [];
  const tags = new URLSearchParams();
  for (const name of fields) {
    const raw = values[name] ?? '';
    if (!raw.trim() && !['term','content'].includes(name)) throw Error('Missing '+name+'.');
    const value = normalize ? raw.trim().toLowerCase().replace(/\s+/g,'_') : raw;
    if (value !== raw) changes.push(name+' “'+raw+'” → “'+value+'”');
    if (value) tags.set('utm_'+name,value);
  }
  // Keep original query encoding and duplicate non-campaign parameters intact.
  const keep = url.search.slice(1).split('&').filter(part => {
    const key = new URLSearchParams(part).keys().next().value;
    return part && !/^utm_/i.test(key);
  });
  url.search = [...keep,tags.toString()].join('&');
  return { link: url.href, changes };
}

export function bulkLinks(text, shared, normalize = true) {
  const lines = text.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const header = parseCsvRows(lines[0],delimiter)[0]?.map(s => s.trim().toLowerCase()) ?? [];
  const table = header.includes('url');
  const rows = table ? parseCsvRows(text.replace(/^\uFEFF/,''),delimiter).slice(1) : lines.map(url => [url]);
  const seen = new Map();
  const results = [];
  rows.forEach((cells,index) => {
    if (cells.length === 1 && !cells[0].trim()) return;
    const row = index + (table ? 2 : 1);
    const url = cells[table ? header.indexOf('url') : 0] ?? '';
    try {
      if (table && cells.length > header.length) throw Error('Extra cells. Quote URLs containing commas.');
      const values = { ...shared };
      if (table) for (const name of fields) {
        const value = cells[header.indexOf(name)];
        if (value?.trim()) values[name] = value;
      }
      const result = buildLink(url,values,normalize);
      const duplicate = seen.get(result.link);
      if (!duplicate) seen.set(result.link,row);
      results.push({ row, url, ...result, duplicate });
    } catch (error) {
      results.push({ row, url, error: error.message });
    }
  });
  if (!results.length) throw Error('Add at least one URL or data row.');
  return results;
}

export function exportLinks(rows) {
  return jsonToCsv(JSON.stringify(rows.map(({row,url,link,error,duplicate}) => ({
    row, url, link: link ?? '', error: error ?? '', duplicateOf: duplicate ?? ''
  }))), { formulaGuard: true }).csv;
}
