export function testPattern({ pattern, flags, text, replacement }) {
  if (pattern.length > 500 || text.length > 20000 || (replacement?.length ?? 0) > 500)
    throw Error('Limit the pattern and replacement to 500 characters each and test text to 20,000.');
  const re = new RegExp(pattern, flags);
  const matches = [];
  let size = 0;
  // matchAll advances after empty matches, including Unicode code points.
  const iterator = re.global ? text.matchAll(re) : [re.exec(text)];
  for (const match of iterator) {
    if (!match) break;
    if (matches.length === 200) return { matches, literal: re.toString(), truncated: true };
    const groups = match.slice(1).map((v,i) => '$'+(i+1)+' = '+(v ?? '(unmatched)'));
    for (const [name,value] of Object.entries(match.groups ?? {}))
      groups.push(name+' = '+(value ?? '(unmatched)'));
    size += groups.reduce((sum,g) => sum+g.length,0);
    if (size > 200000) throw Error('Too much capture data. Shorten the test text or reduce the groups.');
    matches.push({ index: match.index, value: match[0], groups });
  }
  re.lastIndex = 0;
  // Bound expansion from repeated captures and prefix/suffix substitutions.
  if (replacement !== undefined && matches.length * (replacement.match(/\$[1-9<&\x60']/g)?.length ?? 0) * text.length > 8000000)
    throw Error('Replacement could be too large. Shorten the replacement or test text.');
  return { matches, literal: re.toString(), preview: replacement === undefined ? undefined : text.replace(re,replacement) };
}
