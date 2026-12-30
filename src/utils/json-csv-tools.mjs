/**
 * Shared browser-local pure functions for JSON formatting/validation,
 * CSV-to-JSON conversion, and JSON-to-CSV conversion.
 */

export const LARGE_INPUT_THRESHOLD = 5 * 1024 * 1024; // ~5 MB

/**
 * Strip a leading UTF-8 BOM if present.
 * @param {string} text
 * @returns {{ text: string, hadBom: boolean }}
 */
export function stripUtf8Bom(text) {
  if (typeof text !== 'string') return { text: '', hadBom: false };
  if (text.charCodeAt(0) === 0xfeff) {
    return { text: text.slice(1), hadBom: true };
  }
  return { text, hadBom: false };
}

/**
 * Convert a 0-based character offset in text into 1-based line and column.
 * @param {string} text
 * @param {number} offset
 * @returns {{ line: number, column: number }}
 */
export function offsetToLineColumn(text, offset) {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: clamped - lastNewline };
}

/**
 * Recursively sort object keys A-Z (using standard lexicographical code-unit order)
 * while preserving array element order.
 * @param {unknown} value
 * @returns {unknown}
 */
export function sortJsonKeys(value) {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const sorted = {};
    const keys = Object.keys(value).sort((a, b) => a.localeCompare(b, 'en'));
    for (const key of keys) {
      sorted[key] = sortJsonKeys(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Scan JSON text to locate the first likely syntax error position when
 * the runtime JSON.parse error message does not include line/column or position.
 * @param {string} text
 * @returns {{ line: number, column: number } | null}
 */
function findFallbackJsonErrorPosition(text) {
  let i = 0;
  const n = text.length;
  const stack = [];

  const skipWs = () => {
    while (i < n && /\s/.test(text[i])) i++;
  };

  while (i < n) {
    skipWs();
    if (i >= n) break;
    const ch = text[i];

    // Comments (invalid in JSON)
    if (ch === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
      return offsetToLineColumn(text, i);
    }
    // Single-quoted string
    if (ch === "'") {
      return offsetToLineColumn(text, i);
    }
    if (ch === '"') {
      i++;
      while (i < n) {
        if (text[i] === '\\') {
          i += 2;
        } else if (text[i] === '"') {
          i++;
          break;
        } else if (text.charCodeAt(i) < 0x20) {
          return offsetToLineColumn(text, i);
        } else {
          i++;
        }
      }
      continue;
    }
    if (ch === '{' || ch === '[') {
      stack.push({ ch, pos: i });
      i++;
      continue;
    }
    if (ch === '}' || ch === ']') {
      const top = stack[stack.length - 1];
      if (!top || (ch === '}' && top.ch !== '{') || (ch === ']' && top.ch !== '[')) {
        return offsetToLineColumn(text, i);
      }
      stack.pop();
      i++;
      continue;
    }
    i++;
  }

  return offsetToLineColumn(text, n);
}

/**
 * Diagnose common JSON syntax mistakes in plain English without modifying input.
 * @param {string} source
 * @param {number | null} offset
 * @returns {string}
 */
export function diagnoseJsonError(source, offset = null) {
  const trimmed = source.trimEnd();

  // Check for comments outside strings
  if (/^\s*\/\/|\/\*[\s\S]*?\*\//m.test(source) || /(?:^|[^:\\])\/\/.*$/m.test(source)) {
    return 'JSON does not allow comments (// or /* ... */). Remove comments to make it valid JSON.';
  }

  // Check for single-quoted keys or string values
  if (/([{,[]\s*)'[^'\\]*(?:\\.[^'\\]*)*'\s*:/.test(source) || /:\s*'[^'\\]*(?:\\.[^'\\]*)*'/.test(source)) {
    return 'Single quotes are not valid in JSON. Use double quotes (") for all property names and string values.';
  }

  // Check for trailing comma before } or ]
  if (/,\s*[}\]]/.test(source)) {
    return 'Trailing comma found before a closing bracket or brace. Remove the extra comma after the last item.';
  }

  // Check for unquoted object keys
  if (/([{,]\s*)[A-Za-z_$][A-Za-z0-9_$-]*\s*:/.test(source)) {
    return 'Unquoted property key found. Every object key in JSON must be wrapped in double quotes (").';
  }

  // Check for unclosed brackets/braces at end of input
  if (offset !== null && offset >= trimmed.length - 1) {
    const lastChar = trimmed[trimmed.length - 1];
    if (lastChar !== '}' && lastChar !== ']') {
      return 'Unexpected end of JSON — a closing brace (}) or bracket (]) appears to be missing.';
    }
  }
  const openBraces = (source.match(/\{/g) || []).length;
  const closeBraces = (source.match(/\}/g) || []).length;
  const openBrackets = (source.match(/\[/g) || []).length;
  const closeBrackets = (source.match(/\]/g) || []).length;
  if (openBraces > closeBraces || openBrackets > closeBrackets) {
    return 'Missing closing bracket (]) or brace (}). Check that every opening { and [ has a matching closer.';
  }

  // Check for missing comma between properties or array items
  if (offset !== null) {
    const before = source.slice(Math.max(0, offset - 40), offset);
    const after = source.slice(offset, Math.min(source.length, offset + 20));
    if (/(?:"[^"]*"|\d|true|false|null|\}|\])\s*$/.test(before) && /^\s*(?:"|\{|\[|\d|true|false|null)/.test(after)) {
      return 'Missing comma between items or properties. Add a comma (,) to separate adjacent elements.';
    }
  }

  return 'Syntax error in JSON. Check quotes, commas, colons, and matching brackets near the reported position.';
}

/**
 * Parse, validate, and optionally format JSON with indentation and key sorting.
 * Never silently repairs invalid JSON.
 * @param {string} source
 * @param {{ indent?: '2' | '4' | 'tab' | number, sortKeys?: boolean }} [options]
 * @returns {{ valid: true, formatted: string, data: unknown, stats: { inputChars: number, outputChars: number, inputLines: number, outputLines: number } } | { valid: false, line: number, column: number, likelyCause: string, rawMessage: string }}
 */
export function formatJsonInput(source, options = {}) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error('JSON input is empty.');
  }

  const { text } = stripUtf8Bom(source);
  const indentOption = options.indent ?? '2';
  const indent = indentOption === 'tab' ? '\t' : Number(indentOption) === 4 ? 4 : 2;
  const sortKeys = Boolean(options.sortKeys);

  try {
    const parsed = JSON.parse(text);
    const normalized = sortKeys ? sortJsonKeys(parsed) : parsed;
    const formatted = JSON.stringify(normalized, null, indent);
    return {
      valid: true,
      formatted,
      data: normalized,
      stats: {
        inputChars: source.length,
        outputChars: formatted.length,
        inputLines: source.split(/\r?\n/).length,
        outputLines: formatted.split('\n').length,
      },
    };
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message : 'Invalid JSON.';
    let line = 1;
    let column = 1;
    let offset = null;

    const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    const posMatch = rawMessage.match(/position\s+(\d+)/i);

    if (posMatch) {
      offset = Number(posMatch[1]);
    }
    if (lineColMatch) {
      line = Number(lineColMatch[1]);
      column = Number(lineColMatch[2]);
    } else if (offset !== null) {
      const lc = offsetToLineColumn(text, offset);
      line = lc.line;
      column = lc.column;
    } else {
      const fallback = findFallbackJsonErrorPosition(text);
      if (fallback) {
        line = fallback.line;
        column = fallback.column;
      }
    }

    const atEof = offset !== null && offset >= text.trimEnd().length;
    const likelyCause = !atEof && /Expected ','/i.test(rawMessage)
      ? 'Missing comma between items or properties. Add a comma (,) to separate adjacent elements.'
      : diagnoseJsonError(text, offset);
    return {
      valid: false,
      line,
      column,
      likelyCause,
      rawMessage,
    };
  }
}

/* ============================================================================
 * CSV Parsing & CSV -> JSON Conversion
 * ========================================================================== */

export const DELIMITER_LABELS = {
  ',': 'Comma (,)',
  ';': 'Semicolon (;)',
  '\t': 'Tab (\\t)',
  '|': 'Pipe (|)',
};

/**
 * Auto-detect the most likely CSV delimiter from candidate delimiters
 * while ignoring characters inside quoted fields.
 * @param {string} text
 * @returns {',' | ';' | '\t' | '|'}
 */
export function detectCsvDelimiter(text) {
  const candidates = [',', ';', '\t', '|'];
  const sampleLines = [];
  let inQuotes = false;
  let current = '';

  for (let i = 0; i < text.length && sampleLines.length < 10; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '""';
        i++;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      if (current.trim().length > 0) sampleLines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0 && sampleLines.length < 10) {
    sampleLines.push(current);
  }

  if (sampleLines.length === 0) return ',';

  let bestDelimiter = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => {
      let count = 0;
      let quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i + 1] === '"') i++;
          else quoted = !quoted;
        } else if (ch === delim && !quoted) {
          count++;
        }
      }
      return count;
    });

    const total = counts.reduce((a, b) => a + b, 0);
    if (total === 0) continue;

    // Prefer delimiters that appear consistently across lines
    const first = counts[0];
    const consistent = counts.filter((c) => c === first && c > 0).length;
    const score = consistent * 100 + total;
    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return /** @type {',' | ';' | '\t' | '|'} */ (bestDelimiter);
}

/**
 * Parse RFC-4180 CSV text into a 2D array of string fields.
 * Handles quoted fields, escaped quotes (""), embedded delimiters and newlines,
 * CRLF and LF, and strips UTF-8 BOM.
 * @param {string} source
 * @param {string} delimiter
 * @returns {string[][]}
 */
export function parseCsvRows(source, delimiter = ',') {
  const { text } = stripUtf8Bom(source);
  if (!text) return [];

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (ch === delimiter) {
      row.push(field);
      field = '';
      fieldStarted = false;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      fieldStarted = false;
      continue;
    }

    field += ch;
    fieldStarted = true;
  }

  if (fieldStarted || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Drop trailing completely empty line caused by final newline
  if (
    rows.length > 0 &&
    rows[rows.length - 1].length === 1 &&
    rows[rows.length - 1][0] === ''
  ) {
    rows.pop();
  }

  return rows;
}

/**
 * Infer primitive JSON type from a CSV string cell when type inference is enabled.
 * @param {string} value
 * @returns {string | number | boolean | null}
 */
export function inferCsvCellType(value) {
  if (value === '') return null;
  const trimmed = value.trim();
  if (trimmed === 'null') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return value;
}

/**
 * Convert CSV text into JSON data and diagnostics.
 * @param {string} source
 * @param {{ delimiter?: 'auto' | ',' | ';' | '\t' | '|', firstRowHeader?: boolean, inferTypes?: boolean, pretty?: boolean }} [options]
 */
export function csvToJson(source, options = {}) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error('CSV input is empty.');
  }

  const { text, hadBom } = stripUtf8Bom(source);
  const requestedDelimiter = options.delimiter ?? 'auto';
  const detectedDelimiter = detectCsvDelimiter(text);
  const delimiter = requestedDelimiter === 'auto' ? detectedDelimiter : requestedDelimiter;

  const firstRowHeader = options.firstRowHeader !== false;
  const inferTypes = Boolean(options.inferTypes);
  const pretty = options.pretty !== false;

  const rawRows = parseCsvRows(text, delimiter);
  if (rawRows.length === 0) {
    throw new Error('No CSV rows found.');
  }

  const warnings = [];
  const convertCell = (val) => (inferTypes ? inferCsvCellType(val) : val);

  if (firstRowHeader) {
    const rawHeaders = rawRows[0];
    const seen = new Map();
    const duplicateHeaders = [];
    const headers = rawHeaders.map((rawName, idx) => {
      const base = rawName === '' ? `column_${idx + 1}` : rawName;
      const count = seen.get(base) ?? 0;
      if (count === 0) {
        seen.set(base, 1);
        return base;
      }
      duplicateHeaders.push(base);
      let suffix = count + 1;
      let candidate = `${base}_${suffix}`;
      while (seen.has(candidate)) {
        suffix++;
        candidate = `${base}_${suffix}`;
      }
      seen.set(base, suffix);
      seen.set(candidate, 1);
      return candidate;
    });

    if (duplicateHeaders.length > 0) {
      const uniqueDupes = [...new Set(duplicateHeaders)];
      warnings.push(
        `Duplicate header${uniqueDupes.length > 1 ? 's' : ''} found (${uniqueDupes.join(', ')}); renamed with numeric suffixes so no columns are lost.`
      );
    }

    const expectedCols = headers.length;
    const raggedRows = [];
    const dataRows = rawRows.slice(1);
    const objects = dataRows.map((row, idx) => {
      const rowNumber = idx + 2; // 1-based line/row index including header
      if (row.length !== expectedCols) {
        raggedRows.push({ rowNumber, found: row.length, expected: expectedCols });
      }
      const obj = {};
      for (let col = 0; col < expectedCols; col++) {
        const key = headers[col];
        obj[key] = col < row.length ? convertCell(row[col]) : null;
      }
      for (let extra = expectedCols; extra < row.length; extra++) {
        obj[`extra_${extra + 1}`] = convertCell(row[extra]);
      }
      return obj;
    });

    if (raggedRows.length > 0) {
      const summary = raggedRows
        .slice(0, 10)
        .map((r) => `row ${r.rowNumber} (${r.found} of ${r.expected})`)
        .join(', ');
      const more = raggedRows.length > 10 ? ` and ${raggedRows.length - 10} more` : '';
      warnings.push(`Ragged rows detected: ${summary}${more}.`);
    }

    const json = pretty ? JSON.stringify(objects, null, 2) : JSON.stringify(objects);
    return {
      data: objects,
      json,
      headers,
      previewRows: dataRows.slice(0, 10).map((r) => r.map(convertCell)),
      rowCount: objects.length,
      columnCount: expectedCols,
      detectedDelimiter,
      usedDelimiter: delimiter,
      hadBom,
      duplicateHeaders: [...new Set(duplicateHeaders)],
      raggedRows,
      warnings,
    };
  }

  // Array of arrays mode
  const expectedCols = rawRows[0].length;
  const raggedRows = [];
  const arrayData = rawRows.map((row, idx) => {
    const rowNumber = idx + 1;
    if (row.length !== expectedCols) {
      raggedRows.push({ rowNumber, found: row.length, expected: expectedCols });
    }
    return row.map(convertCell);
  });

  if (raggedRows.length > 0) {
    const summary = raggedRows
      .slice(0, 10)
      .map((r) => `row ${r.rowNumber} (${r.found} of ${r.expected})`)
      .join(', ');
    const more = raggedRows.length > 10 ? ` and ${raggedRows.length - 10} more` : '';
    warnings.push(`Ragged rows detected: ${summary}${more}.`);
  }

  const headers = Array.from({ length: expectedCols }, (_, i) => `Column ${i + 1}`);
  const json = pretty ? JSON.stringify(arrayData, null, 2) : JSON.stringify(arrayData);
  return {
    data: arrayData,
    json,
    headers,
    previewRows: arrayData.slice(0, 10),
    rowCount: arrayData.length,
    columnCount: expectedCols,
    detectedDelimiter,
    usedDelimiter: delimiter,
    hadBom,
    duplicateHeaders: [],
    raggedRows,
    warnings,
  };
}

/* ============================================================================
 * JSON / NDJSON -> CSV Conversion
 * ========================================================================== */

/**
 * Flatten a plain object using dot-notation keys. Arrays and primitives are kept as-is.
 * @param {Record<string, unknown>} obj
 * @param {string} [prefix]
 * @returns {Record<string, unknown>}
 */
export function flattenObject(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      const entries = Object.entries(value);
      if (entries.length === 0) {
        result[nextKey] = {};
      } else {
        Object.assign(result, flattenObject(/** @type {Record<string, unknown>} */ (value), nextKey));
      }
    } else {
      result[nextKey] = value;
    }
  }
  return result;
}

/**
 * Parse JSON (array of objects, single object) or NDJSON (one object per line).
 * Reports exact error position or NDJSON line number on invalid input.
 * @param {string} source
 * @returns {{ records: Record<string, unknown>[], format: 'array' | 'object' | 'ndjson' }}
 */
export function parseJsonOrNdjson(source) {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error('JSON input is empty.');
  }

  const { text } = stripUtf8Bom(source);
  const trimmed = text.trim();

  // Try standard JSON first
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      if (parsed.length === 0) {
        throw new Error('JSON array is empty. Provide at least one object.');
      }
      for (let i = 0; i < parsed.length; i++) {
        if (parsed[i] === null || typeof parsed[i] !== 'object' || Array.isArray(parsed[i])) {
          throw new Error(`Item at index ${i} is not an object. JSON to CSV expects an array of objects or a single object.`);
        }
      }
      return { records: parsed, format: 'array' };
    }
    if (parsed !== null && typeof parsed === 'object') {
      return { records: [parsed], format: 'object' };
    }
    throw new Error('JSON root value must be an object or an array of objects.');
  } catch (jsonErr) {
    // Check if it looks like NDJSON (multiple lines, not starting with [ or single-line)
    const lines = text.split(/\r?\n/);
    const nonEmptyLines = lines
      .map((line, idx) => ({ line: line.trim(), lineNumber: idx + 1 }))
      .filter((entry) => entry.line.length > 0);

    if (nonEmptyLines.length > 1 && nonEmptyLines[0].line.startsWith('{')) {
      const records = [];
      for (const entry of nonEmptyLines) {
        try {
          const item = JSON.parse(entry.line);
          if (item === null || typeof item !== 'object' || Array.isArray(item)) {
            throw new Error(`NDJSON line ${entry.lineNumber} must be a JSON object.`);
          }
          records.push(item);
        } catch (lineErr) {
          const msg = lineErr instanceof Error ? lineErr.message : 'Invalid JSON';
          throw new Error(`Invalid NDJSON on line ${entry.lineNumber}: ${msg}`);
        }
      }
      return { records, format: 'ndjson' };
    }

    // Standard JSON error with line & column
    const rawMsg = jsonErr instanceof Error ? jsonErr.message : 'Invalid JSON.';
    if (rawMsg.startsWith('JSON ') || rawMsg.startsWith('Item at index')) {
      throw jsonErr;
    }
    const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    const posMatch = rawMsg.match(/position\s+(\d+)/i);
    if (lineColMatch) {
      throw new Error(`Invalid JSON at line ${lineColMatch[1]}, column ${lineColMatch[2]}: ${rawMsg}`);
    }
    if (posMatch) {
      const lc = offsetToLineColumn(text, Number(posMatch[1]));
      throw new Error(`Invalid JSON at line ${lc.line}, column ${lc.column}: ${rawMsg}`);
    }
    const fallback = findFallbackJsonErrorPosition(text);
    const loc = fallback ? ` at line ${fallback.line}, column ${fallback.column}` : '';
    throw new Error(`Invalid JSON${loc}: ${rawMsg}`);
  }
}

/**
 * Guard against spreadsheet formula injection by prefixing values starting with =, +, -, or @.
 * @param {string} text
 * @returns {string}
 */
export function guardFormulaInjection(text) {
  if (/^[=+\-@]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

/**
 * Serialize a single cell value to a CSV string field.
 * @param {string} raw
 * @param {string} delimiter
 * @param {boolean} quoteAll
 * @returns {string}
 */
function formatCsvField(raw, delimiter, quoteAll) {
  const needsQuotes =
    quoteAll ||
    raw.includes(delimiter) ||
    raw.includes('"') ||
    raw.includes('\n') ||
    raw.includes('\r');
  if (!needsQuotes) return raw;
  return `"${raw.replace(/"/g, '""')}"`;
}

/**
 * Convert JSON (array of objects, single object, or NDJSON) into CSV text and preview data.
 * @param {string} source
 * @param {{ flatten?: boolean, delimiter?: ',' | ';' | '\t' | '|', quoteAll?: boolean, formulaGuard?: boolean }} [options]
 */
export function jsonToCsv(source, options = {}) {
  const flatten = options.flatten !== false;
  const delimiter = options.delimiter ?? ',';
  const quoteAll = Boolean(options.quoteAll);
  const formulaGuard = options.formulaGuard !== false;

  const { records, format } = parseJsonOrNdjson(source);
  const normalizedRecords = flatten
    ? records.map((rec) => flattenObject(rec))
    : records;

  // Union of all keys in first-seen order
  const headers = [];
  const headerSet = new Set();
  for (const rec of normalizedRecords) {
    for (const key of Object.keys(rec)) {
      if (!headerSet.has(key)) {
        headerSet.add(key);
        headers.push(key);
      }
    }
  }

  const formatCellValue = (val) => {
    if (val === undefined || val === null) return '';
    let str;
    if (typeof val === 'object') {
      str = JSON.stringify(val);
    } else {
      str = String(val);
    }
    if (formulaGuard) {
      str = guardFormulaInjection(str);
    }
    return str;
  };

  const rows = normalizedRecords.map((rec) =>
    headers.map((header) => formatCellValue(rec[header]))
  );

  const csvLines = [
    headers.map((h) => formatCsvField(formulaGuard ? guardFormulaInjection(h) : h, delimiter, quoteAll)).join(delimiter),
    ...rows.map((row) => row.map((cell) => formatCsvField(cell, delimiter, quoteAll)).join(delimiter)),
  ];

  return {
    csv: csvLines.join('\r\n'),
    headers,
    rows,
    previewRows: rows.slice(0, 10),
    rowCount: rows.length,
    columnCount: headers.length,
    detectedFormat: format,
  };
}
