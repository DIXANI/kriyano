// Bounded longest common subsequence, shared by the line and word passes.
function align(a, b) {
  const grid = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      grid[i][j] = a[i] === b[j] ? 1 + grid[i+1][j+1] : Math.max(grid[i+1][j], grid[i][j+1]);
    }
  }
  let i = 0, j = 0;
  const pairs = [];
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (grid[i+1][j] >= grid[i][j+1]) i++;
    else j++;
  }
  return pairs;
}

export function compareText(original, changed, options = {}) {
  const key = s => {
    if (options.space) s = s.replace(/\s+/g, '');
    return options.fold ? s.toLowerCase() : s;
  };
  function lines(text) {
    if (!text) throw Error('Enter text on both sides to compare.');
    if (text.length > 50000) throw Error('Use up to 50,000 characters per side.');
    const list = text.split(/\r\n?|\n/);
    if (list.length > 1000) throw Error('Use up to 1,000 lines per side.');
    return options.blank ? list.filter(line => line.trim()) : list;
  }
  const a = lines(original), b = lines(changed);
  const matches = align(a.map(key), b.map(key));
  const unchanged = matches.length;
  const rows = [];
  let budget = 1000000;
  let i = 0, j = 0;
  for (const [x,y] of [...matches, [a.length,b.length]]) {
    const removed = a.slice(i,x).map(text => ({ sign: '-', text }));
    const added = b.slice(j,y).map(text => ({ sign: '+', text }));
    for (let k = 0; k < Math.min(removed.length, added.length); k++) {
      const pair = [removed[k],added[k]];
      const [left,right] = pair.map(row => row.text.match(/\s+|[^\s]+/gu) ?? []);
      // Fall back to whole-line highlighting for unusually long pairs.
      if (left.length + right.length > 1000 || left.length * right.length > budget) continue;
      budget -= left.length * right.length;
      const common = align(left.map(key),right.map(key));
      [left,right].forEach((tokens, side) => {
        const keep = new Set(common.map(p => p[side]));
        pair[side].words = tokens.map((text,n) => ({ text, highlight: !keep.has(n) }));
      });
    }
    rows.push(...removed,...added);
    if (x < a.length) rows.push({ sign: ' ', text: a[x] });
    i = x+1;
    j = y+1;
  }
  const similarity = a.length+b.length ? Math.round(200*unchanged/(a.length+b.length)) : 100;
  const unified = ['--- original','+++ changed',
    '@@ -'+Number(!!a.length)+','+a.length+' +'+Number(!!b.length)+','+b.length+' @@',
    ...rows.map(row => row.sign + row.text)].join('\n');
  return { rows, unified, unchanged, added: b.length-unchanged, removed: a.length-unchanged, similarity };
}
