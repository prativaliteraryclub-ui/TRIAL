import type { ColumnFormat, Worksheet } from '../types/sheetcraft';

export function colIndexToLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function letterToColIndex(letters: string): number {
  let sum = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    sum = sum * 26 + (upper.charCodeAt(i) - 64);
  }
  return sum - 1;
}

export function parseCellRef(ref: string): { col: number; row: number } | null {
  const m = ref.trim().toUpperCase().match(/^\$?([A-Z]+)\$?(\d+)$/);
  if (!m) return null;
  const col = letterToColIndex(m[1]);
  const row = parseInt(m[2], 10) - 2; // Row 1 is header row, data rows start at row 2 (index 0)
  return { col, row };
}

function getRawCellValue(sheets: Worksheet[], activeSheetIdx: number, col: number, row: number): string {
  const sheet = sheets[activeSheetIdx];
  if (!sheet || row < 0 || col < 0) return '';
  if (row === -1) return sheet.columns[col]?.header ?? '';
  return sheet.rows[row]?.[col] ?? '';
}

function toNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val !== 'string') return 0;
  const cleaned = val.replace(/[$,%\s,]/g, '');
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function expandRangeValues(
  rangeExpr: string,
  sheets: Worksheet[],
  activeSheetIdx: number,
  visited: Set<string>
): (string | number)[] {
  const sheetSplit = rangeExpr.split('!');
  let targetSheetIdx = activeSheetIdx;
  let refPart = rangeExpr;

  if (sheetSplit.length === 2) {
    const cleanName = sheetSplit[0].replace(/^'|'$/g, '').trim().toLowerCase();
    const found = sheets.findIndex((s) => s.name.trim().toLowerCase() === cleanName);
    if (found >= 0) targetSheetIdx = found;
    refPart = sheetSplit[1];
  }

  const parts = refPart.split(':');
  if (parts.length === 1) {
    const p = parseCellRef(parts[0]);
    if (!p) return [];
    const val = evaluateCellValue(sheets, targetSheetIdx, p.row, p.col, visited);
    return [val];
  }
  const start = parseCellRef(parts[0]);
  const end = parseCellRef(parts[1]);
  if (!start || !end) return [];

  const minR = Math.min(start.row, end.row);
  const maxR = Math.max(start.row, end.row);
  const minC = Math.min(start.col, end.col);
  const maxC = Math.max(start.col, end.col);

  const out: (string | number)[] = [];
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      out.push(evaluateCellValue(sheets, targetSheetIdx, r, c, visited));
    }
  }
  return out;
}

function splitTopLevelArgs(argsStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let inQuote = false;
  let current = '';
  for (let i = 0; i < argsStr.length; i++) {
    const ch = argsStr[i];
    if (ch === '"') inQuote = !inQuote;
    else if (!inQuote) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

function evaluateExpression(
  expr: string,
  sheets: Worksheet[],
  activeSheetIdx: number,
  visited: Set<string>
): string | number {
  const trimmed = expr.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1);
  }

  // Handle common Excel functions: SUM, AVERAGE, AVG, MIN, MAX, COUNT, COUNTA, IF, ROUND
  const fnMatch = trimmed.match(/^([A-Z]+)\((.*)\)$/i);
  if (fnMatch) {
    const fnName = fnMatch[1].toUpperCase();
    const args = splitTopLevelArgs(fnMatch[2]);

    const collectNumbers = (): number[] => {
      const nums: number[] = [];
      for (const arg of args) {
        if (arg.includes(':')) {
          for (const v of expandRangeValues(arg, sheets, activeSheetIdx, visited)) {
            if (typeof v === 'number' && Number.isFinite(v)) nums.push(v);
            else if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v.replace(/[$,%\s,]/g, '')))) {
              nums.push(toNumber(v));
            }
          }
        } else {
          const v = evaluateExpression(arg, sheets, activeSheetIdx, visited);
          if (typeof v === 'number' && Number.isFinite(v)) nums.push(v);
          else if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v.replace(/[$,%\s,]/g, '')))) {
            nums.push(toNumber(v));
          }
        }
      }
      return nums;
    };

    if (fnName === 'SUM') return collectNumbers().reduce((a, b) => a + b, 0);
    if (fnName === 'AVERAGE' || fnName === 'AVG') {
      const nums = collectNumbers();
      return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    }
    if (fnName === 'MIN') {
      const nums = collectNumbers();
      return nums.length ? Math.min(...nums) : 0;
    }
    if (fnName === 'MAX') {
      const nums = collectNumbers();
      return nums.length ? Math.max(...nums) : 0;
    }
    if (fnName === 'COUNT') return collectNumbers().length;
    if (fnName === 'COUNTA') {
      let count = 0;
      for (const arg of args) {
        if (arg.includes(':')) {
          for (const v of expandRangeValues(arg, sheets, activeSheetIdx, visited)) {
            if (String(v ?? '').trim() !== '') count++;
          }
        } else if (String(evaluateExpression(arg, sheets, activeSheetIdx, visited) ?? '').trim() !== '') {
          count++;
        }
      }
      return count;
    }
    if (fnName === 'ROUND' && args.length >= 1) {
      const num = toNumber(evaluateExpression(args[0], sheets, activeSheetIdx, visited));
      const digits = args[1] ? Math.round(toNumber(evaluateExpression(args[1], sheets, activeSheetIdx, visited))) : 0;
      const factor = Math.pow(10, digits);
      return Math.round(num * factor) / factor;
    }
    if (fnName === 'IF' && args.length >= 2) {
      const condExpr = args[0];
      const m = condExpr.match(/^(.+?)(>=|<=|<>|!=|=|>|<)(.+)$/);
      let truthy = false;
      if (m) {
        const left = evaluateExpression(m[1], sheets, activeSheetIdx, visited);
        const right = evaluateExpression(m[3], sheets, activeSheetIdx, visited);
        const op = m[2];
        const lNum = toNumber(left);
        const rNum = toNumber(right);
        const bothNum =
          String(left).trim() !== '' &&
          String(right).trim() !== '' &&
          !Number.isNaN(Number(String(left).replace(/[$,%\s,]/g, ''))) &&
          !Number.isNaN(Number(String(right).replace(/[$,%\s,]/g, '')));
        if (op === '>') truthy = lNum > rNum;
        else if (op === '<') truthy = lNum < rNum;
        else if (op === '>=') truthy = lNum >= rNum;
        else if (op === '<=') truthy = lNum <= rNum;
        else if (op === '=') truthy = bothNum ? lNum === rNum : String(left).toLowerCase() === String(right).toLowerCase();
        else if (op === '<>' || op === '!=') truthy = bothNum ? lNum !== rNum : String(left).toLowerCase() !== String(right).toLowerCase();
      } else {
        truthy = Boolean(toNumber(evaluateExpression(condExpr, sheets, activeSheetIdx, visited)));
      }
      return evaluateExpression(truthy ? args[1] : args[2] ?? '""', sheets, activeSheetIdx, visited);
    }
  }

  // Replace standalone cell refs and nested function calls in arithmetic expressions safely
  const substituted = trimmed.replace(
    /((?:'[^']+'|[A-Za-z0-9_]+)!)?\$?[A-Z]+\$?\d+/gi,
    (match) => {
      const split = match.split('!');
      let tIdx = activeSheetIdx;
      let ref = match;
      if (split.length === 2) {
        const name = split[0].replace(/^'|'$/g, '').trim().toLowerCase();
        const found = sheets.findIndex((s) => s.name.trim().toLowerCase() === name);
        if (found >= 0) tIdx = found;
        ref = split[1];
      }
      const p = parseCellRef(ref);
      if (!p) return '0';
      const val = evaluateCellValue(sheets, tIdx, p.row, p.col, visited);
      return String(toNumber(val));
    }
  );

  // Only evaluate strict numeric arithmetic characters (safe parser, no arbitrary JS execution)
  if (/^[\d\s+\-*/().]+$/.test(substituted)) {
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function(`"use strict"; return (${substituted});`)();
      if (typeof result === 'number' && Number.isFinite(result)) return result;
      return 0;
    } catch {
      return '#ERR';
    }
  }

  const singleRef = parseCellRef(trimmed);
  if (singleRef) {
    return evaluateCellValue(sheets, activeSheetIdx, singleRef.row, singleRef.col, visited);
  }

  return trimmed;
}

export function evaluateCellValue(
  sheets: Worksheet[],
  sheetIdx: number,
  rowIdx: number,
  colIdx: number,
  visited: Set<string> = new Set()
): string | number {
  const key = `${sheetIdx}:${rowIdx}:${colIdx}`;
  if (visited.has(key)) return '#CYCLE';

  const raw = getRawCellValue(sheets, sheetIdx, colIdx, rowIdx);
  if (!raw.startsWith('=')) {
    const cleaned = raw.replace(/[$,\s]/g, '');
    if (cleaned && /^-?\d+(\.\d+)?$/.test(cleaned)) {
      return Number(cleaned);
    }
    return raw;
  }

  const nextVisited = new Set(visited);
  nextVisited.add(key);
  try {
    return evaluateExpression(raw.slice(1), sheets, sheetIdx, nextVisited);
  } catch {
    return '#ERR';
  }
}

export function formatDisplayValue(
  val: string | number,
  format: ColumnFormat = 'text',
  currency = 'USD'
): string {
  if (val === '#ERR' || val === '#CYCLE') return val;
  if (typeof val === 'number' && Number.isFinite(val)) {
    if (format === 'currency') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency === 'USD' ? 'USD' : currency,
        maximumFractionDigits: Math.abs(val) >= 100 ? 0 : 2,
      }).format(val);
    }
    if (format === 'percent') {
      const pct = Math.abs(val) <= 1 ? val * 100 : val;
      return `${pct.toFixed(1)}%`;
    }
    if (format === 'number') {
      return new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 2,
      }).format(val);
    }
    return Number.isInteger(val) ? val.toLocaleString('en-US') : val.toFixed(2);
  }
  return String(val ?? '');
}

export function countFormulas(sheets: Worksheet[]): number {
  let total = 0;
  for (const s of sheets) {
    for (const r of s.rows) {
      for (const c of r) {
        if (typeof c === 'string' && c.trim().startsWith('=')) total++;
      }
    }
  }
  return total;
}

export function countRows(sheets: Worksheet[]): number {
  return sheets.reduce((sum, s) => sum + s.rows.length, 0);
}
