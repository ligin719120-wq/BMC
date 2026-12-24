import * as XLSX from 'xlsx';
import {
  MonthlyReferralRecord,
  PayerRecord,
  classifyPayerGroup,
} from '../data/referralData';

export interface ParsedExcelResult {
  referrals: MonthlyReferralRecord[];
  payers: PayerRecord[];
  months: string[];
  referralMonths: string[];
  payerMonths: string[];
  fileName: string;
  sheetNames: string[];
  warnings: string[];
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

export function normalizeMonth(raw: unknown): { month: string; monthLabel: string } | null {
  if (raw === null || raw === undefined) return null;

  // JS Date object (fallback if ever passed)
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    const safe = new Date(raw.getTime() + 12 * 3600 * 1000);
    const mIdx = safe.getUTCMonth();
    const fullYear = safe.getUTCFullYear();
    const shortYear = String(fullYear).slice(-2);
    return {
      month: `${MONTH_SHORT[mIdx]}-${shortYear}`,
      monthLabel: `${MONTH_FULL[mIdx]} ${fullYear}`,
    };
  }

  // Excel serial date number (approx year 1990–2100) decoded with SheetJS SSF (zero timezone shift)
  if (typeof raw === 'number' && raw > 32874 && raw < 73050) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.m >= 1 && parsed.m <= 12 && parsed.y >= 1990 && parsed.y <= 2100) {
      const mIdx = parsed.m - 1;
      const fullYear = parsed.y;
      const shortYear = String(fullYear).slice(-2);
      return {
        month: `${MONTH_SHORT[mIdx]}-${shortYear}`,
        monthLabel: `${MONTH_FULL[mIdx]} ${fullYear}`,
      };
    }
  }

  const str = String(raw).trim();
  if (!str) return null;

  const lower = str.toLowerCase().replace(/\s+/g, ' ');

  // Skip total/header/summary labels
  if (isTotalRow(lower)) return null;

  // Match patterns like "Mar-26", "March 2026", "Mar'26", "Mar 26", "March-2026"
  const m1 = str.match(/^([a-zA-Z]{3,9})[\s\-'/.,]*(\d{2,4})$/);
  if (m1) {
    const mKey = m1[1].toLowerCase();
    if (mKey in MONTH_NAME_MAP) {
      const mIdx = MONTH_NAME_MAP[mKey];
      const yNum = Number(m1[2]);
      const fullYear = yNum < 100 ? 2000 + yNum : yNum;
      const shortYear = String(fullYear).slice(-2);
      return {
        month: `${MONTH_SHORT[mIdx]}-${shortYear}`,
        monthLabel: `${MONTH_FULL[mIdx]} ${fullYear}`,
      };
    }
  }

  // Match patterns like "2026-03", "2026/03", "2026-03-01"
  const m2 = str.match(/^(\d{4})[\-/](\d{1,2})(?:[\-/]\d{1,2})?$/);
  if (m2) {
    const fullYear = Number(m2[1]);
    const mIdx = Number(m2[2]) - 1;
    if (mIdx >= 0 && mIdx <= 11) {
      const shortYear = String(fullYear).slice(-2);
      return {
        month: `${MONTH_SHORT[mIdx]}-${shortYear}`,
        monthLabel: `${MONTH_FULL[mIdx]} ${fullYear}`,
      };
    }
  }

  // Match patterns like "03/2026", "03-26"
  const m3 = str.match(/^(\d{1,2})[\-/](\d{2,4})$/);
  if (m3) {
    const mIdx = Number(m3[1]) - 1;
    const yNum = Number(m3[2]);
    if (mIdx >= 0 && mIdx <= 11 && yNum >= 20 && yNum <= 2100) {
      const fullYear = yNum < 100 ? 2000 + yNum : yNum;
      const shortYear = String(fullYear).slice(-2);
      return {
        month: `${MONTH_SHORT[mIdx]}-${shortYear}`,
        monthLabel: `${MONTH_FULL[mIdx]} ${fullYear}`,
      };
    }
  }

  // Standalone month name like "March" or "Mar"
  if (lower in MONTH_NAME_MAP) {
    const mIdx = MONTH_NAME_MAP[lower];
    return {
      month: MONTH_SHORT[mIdx],
      monthLabel: MONTH_FULL[mIdx],
    };
  }

  return null;
}

function isTotalRow(label: string): boolean {
  const clean = label.trim().toLowerCase();
  if (!clean) return false;
  return (
    clean === 'total' ||
    clean === 'totals' ||
    clean === 'grand total' ||
    clean === 'overall total' ||
    clean === 'sum' ||
    clean === 'average' ||
    clean === 'avg' ||
    clean === 'mean' ||
    clean.startsWith('total ') ||
    clean.startsWith('grand total') ||
    clean.startsWith('overall ') ||
    clean.startsWith('cumulative') ||
    clean.startsWith('sub total') ||
    clean.startsWith('subtotal')
  );
}

function parseNumeric(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return isNaN(val) ? null : val;
  }
  const str = String(val).trim();
  if (!str) return null;
  const lower = str.toLowerCase();
  if (
    lower === '-' ||
    lower === '—' ||
    lower === '–' ||
    lower === 'nil' ||
    lower === 'null' ||
    lower === 'n/a' ||
    lower === 'na' ||
    lower === 'pending' ||
    lower === 'tbd'
  ) {
    return null;
  }
  // Remove currency symbols, Indian/standard commas, spaces, parentheses for negative
  const isParenNegative = /^\(.*\)$/.test(str);
  const cleaned = str.replace(/[₹$€£,\s()]/g, '').replace(/^(rs\.?|inr)/i, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (isNaN(num)) return null;
  return isParenNegative ? -num : num;
}

function firstNonEmptyCell(row: unknown[]): { idx: number; text: string } | null {
  for (let i = 0; i < row.length; i++) {
    const val = row[i];
    if (val !== null && val !== undefined) {
      const text = String(val).trim();
      if (text !== '') return { idx: i, text };
    }
  }
  return null;
}

type ReferralMetricKey =
  | 'patients'
  | 'pharmacy'
  | 'lab'
  | 'radiology'
  | 'services'
  | 'invoice'
  | 'discount'
  | 'netIncome';

function matchReferralMetric(label: string): ReferralMetricKey | null {
  const clean = label
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return null;

  // Exclude per-patient derived rows/columns
  if (clean.includes('per patient') || clean.includes('per pt') || clean.includes('/pt')) {
    return null;
  }
  // Exclude percentage rows/columns
  if (clean.includes('percent') || clean.includes('%') || clean.includes('rate')) {
    return null;
  }

  // Exclude title banners like "BMCA - 4 MONTH IP REFEERALS TREND ANALYSIS"
  if (clean.includes('trend analysis') || clean.includes('refeeral') || (clean.includes('referral') && clean.includes('month'))) {
    return null;
  }

  if (
    clean.includes('patient') ||
    clean === 'no of patient' ||
    clean === 'no patient' ||
    clean === 'no patients' ||
    clean.includes('ip count') ||
    clean === 'ip' ||
    clean === 'count' ||
    clean === 'no pt' ||
    clean === 'no pts'
  ) {
    return 'patients';
  }
  if (clean.includes('pharm') || clean.includes('medicine') || clean.includes('drug')) {
    return 'pharmacy';
  }
  if (clean.includes('lab') || clean.includes('diagnos') || clean.includes('patholog')) {
    return 'lab';
  }
  if (
    clean.includes('radiol') ||
    clean.includes('imaging') ||
    clean.includes('x ray') ||
    clean.includes('xray') ||
    clean.includes('scan') ||
    clean.includes('ct ') ||
    clean.includes('mri')
  ) {
    return 'radiology';
  }
  if (clean.includes('service') || clean.includes('nursing') || clean.includes('clinical') || clean.includes('procedure')) {
    return 'services';
  }
  if (
    clean.includes('net income') ||
    clean.includes('net revenue') ||
    clean.includes('realized') ||
    clean === 'net' ||
    clean.includes('net amt') ||
    clean.includes('net amount') ||
    clean.includes('net total')
  ) {
    return 'netIncome';
  }
  if (
    clean.includes('discount') ||
    clean.includes('concession') ||
    clean.includes('waiver') ||
    clean.includes('deduction')
  ) {
    return 'discount';
  }
  if (
    clean.includes('gross') ||
    clean.includes('invoice') ||
    clean.includes('total bill') ||
    clean.includes('billed')
  ) {
    return 'invoice';
  }

  return null;
}

function isRowEmpty(row: unknown[]): boolean {
  return !row || row.every((cell) => cell === null || cell === undefined || String(cell).trim() === '');
}

function isPayerHeaderRow(row: unknown[]): boolean {
  let hasPayerLabel = false;
  let monthCount = 0;

  for (const cell of row) {
    if (cell === null || cell === undefined) continue;
    const str = String(cell).trim();
    if (!str) continue;
    const lower = str.toLowerCase();

    if (
      lower.includes('payer') ||
      lower.includes('payor') ||
      lower.includes('payer category') ||
      lower === 'category'
    ) {
      hasPayerLabel = true;
      continue;
    }

    if (normalizeMonth(cell) !== null) {
      monthCount++;
    }
  }

  return hasPayerLabel && monthCount >= 1;
}

function isPayerTitleRow(row: unknown[]): boolean {
  const nonEmpty = row.filter((c) => c !== null && c !== undefined && String(c).trim() !== '');
  if (nonEmpty.length !== 1) return false;
  const text = String(nonEmpty[0]).toLowerCase();
  return text.includes('payer') || text.includes('payor');
}

function isLikelyPayerHeader(row: unknown[]): boolean {
  if (isPayerHeaderRow(row) || isPayerTitleRow(row)) return true;
  const first = firstNonEmptyCell(row);
  if (!first) return false;
  const lower = first.text.toLowerCase();
  return (
    lower.includes('payer category') ||
    lower === 'payer' ||
    lower === 'payor' ||
    lower.includes('no. of payers') ||
    lower.includes('no of payers')
  );
}

/**
 * Splits a sheet into logical table blocks while tolerating blank rows right after
 * a title row or header row (e.g., blank row between "PAYER CATEGORY | Mar-26..."
 * and the first payer row "SELF PAY").
 */
function splitIntoBlocks(rows: unknown[][]): unknown[][][] {
  const blocks: unknown[][][] = [];
  let current: unknown[][] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    if (isRowEmpty(row)) {
      if (current.length === 0) continue;

      // Keep going if the current block is only a title or header row awaiting its data rows
      const lastNonEmpty = [...current].reverse().find((r) => !isRowEmpty(r));
      const onlyTitleOrHeader =
        current.length <= 2 &&
        lastNonEmpty &&
        (isPayerHeaderRow(lastNonEmpty) ||
          isPayerTitleRow(lastNonEmpty) ||
          isReferralHeaderRow(lastNonEmpty));

      if (onlyTitleOrHeader) {
        // Skip the blank separator inside the table and continue collecting data rows
        continue;
      }

      blocks.push(current);
      current = [];
    } else {
      current.push(row);
    }
  }

  if (current.length > 0) {
    blocks.push(current);
  }
  return blocks;
}

function isReferralHeaderRow(row: unknown[]): boolean {
  let hits = 0;
  for (const cell of row) {
    if (cell !== null && cell !== undefined && matchReferralMetric(String(cell))) {
      hits++;
    }
  }
  return hits >= 2;
}

function isLikelyReferralBlock(block: unknown[][]): boolean {
  if (block.length < 2) return false;

  // Check top rows (standard layout: each row is a month, columns are metrics)
  for (let r = 0; r < Math.min(4, block.length); r++) {
    if (isReferralHeaderRow(block[r])) return true;
  }

  // Check first non-empty column (transposed layout)
  let metricHits = 0;
  for (const row of block) {
    const first = firstNonEmptyCell(row);
    if (first && matchReferralMetric(first.text)) {
      metricHits++;
    }
  }
  return metricHits >= 2;
}

function isLikelyPayerBlock(block: unknown[][]): boolean {
  if (block.length < 2) return false;
  for (let r = 0; r < Math.min(4, block.length); r++) {
    if (isPayerHeaderRow(block[r])) return true;
  }
  // Check if rows contain known payer names in their first non-empty column
  let payerNameHits = 0;
  for (const row of block) {
    const first = firstNonEmptyCell(row);
    if (!first) continue;
    const label = first.text.toLowerCase();
    if (
      label.includes('self pay') ||
      label.includes('medisep') ||
      label.includes('echs') ||
      label.includes('tpa') ||
      label.includes('insurance') ||
      label.includes('insuranc') ||
      label.includes('karunya') ||
      label.includes('iffco') ||
      label.includes('tokio') ||
      label.includes('bajaj') ||
      label.includes('sbi') ||
      label.includes('icici') ||
      label.includes('healthind') ||
      label.includes('staff') ||
      label.includes('camp')
    ) {
      payerNameHits++;
    }
  }
  return payerNameHits >= 2;
}

function parseReferralBlock(block: unknown[][]): MonthlyReferralRecord[] {
  // Strategy 1: Standard layout (each row is a month, columns are metrics — supports offset columns like G–O)
  let headerRowIdx = -1;
  let metricColMap: Partial<Record<ReferralMetricKey, number>> = {};
  let monthColIdx = -1;

  for (let r = 0; r < Math.min(5, block.length); r++) {
    const row = block[r];
    const tempMap: Partial<Record<ReferralMetricKey, number>> = {};
    let mCol = -1;
    let firstColWithValue = -1;

    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === null || val === undefined) continue;
      const cellStr = String(val).trim();
      if (!cellStr) continue;
      if (firstColWithValue === -1) firstColWithValue = c;

      const lower = cellStr.toLowerCase();
      if (
        mCol === -1 &&
        (lower === 'month' || lower === 'period' || lower === 'date' || lower === 'months')
      ) {
        mCol = c;
        continue;
      }
      const key = matchReferralMetric(cellStr);
      if (key && tempMap[key] === undefined) {
        tempMap[key] = c;
      }
    }

    if (Object.keys(tempMap).length >= 2) {
      headerRowIdx = r;
      metricColMap = tempMap;
      monthColIdx = mCol !== -1 ? mCol : Math.max(0, firstColWithValue);
      break;
    }
  }

  if (headerRowIdx !== -1) {
    const records: MonthlyReferralRecord[] = [];
    for (let r = headerRowIdx + 1; r < block.length; r++) {
      const row = block[r];
      const rawMonth = row[monthColIdx];
      if (rawMonth === null || rawMonth === undefined || String(rawMonth).trim() === '') continue;
      if (isTotalRow(String(rawMonth))) continue;

      const normalized = normalizeMonth(rawMonth);
      // Stop if we accidentally hit a payer header row inside the same block
      if (!normalized && isLikelyPayerHeader(row)) break;

      const monthInfo = normalized ?? {
        month: String(rawMonth).trim(),
        monthLabel: String(rawMonth).trim(),
      };

      const patients = metricColMap.patients !== undefined ? parseNumeric(row[metricColMap.patients]) : null;
      const pharmacy = metricColMap.pharmacy !== undefined ? parseNumeric(row[metricColMap.pharmacy]) : null;
      const lab = metricColMap.lab !== undefined ? parseNumeric(row[metricColMap.lab]) : null;
      const radiology = metricColMap.radiology !== undefined ? parseNumeric(row[metricColMap.radiology]) : null;
      const services = metricColMap.services !== undefined ? parseNumeric(row[metricColMap.services]) : null;
      const invoice = metricColMap.invoice !== undefined ? parseNumeric(row[metricColMap.invoice]) : null;
      // Convert negative discount cells (e.g. -1,99,043) to positive stored amounts
      const rawDiscount = metricColMap.discount !== undefined ? parseNumeric(row[metricColMap.discount]) : null;
      const discount = rawDiscount !== null ? Math.abs(rawDiscount) : null;
      const netIncome = metricColMap.netIncome !== undefined ? parseNumeric(row[metricColMap.netIncome]) : null;

      const allNull =
        patients === null &&
        pharmacy === null &&
        lab === null &&
        radiology === null &&
        services === null &&
        invoice === null &&
        discount === null &&
        netIncome === null;

      records.push({
        month: monthInfo.month,
        monthLabel: monthInfo.monthLabel,
        isPending: allNull,
        patients,
        pharmacy,
        lab,
        radiology,
        services,
        invoice,
        discount,
        netIncome,
      });
    }
    return records;
  }

  // Strategy 2: Transposed layout (columns are months, rows are metrics)
  let monthHeaderRowIdx = -1;
  let monthCols: { colIdx: number; month: string; monthLabel: string }[] = [];
  let labelColIdx = 0;

  for (let r = 0; r < Math.min(5, block.length); r++) {
    const row = block[r];
    const first = firstNonEmptyCell(row);
    const startCol = first ? first.idx + 1 : 1;
    const found: { colIdx: number; month: string; monthLabel: string }[] = [];
    for (let c = startCol; c < row.length; c++) {
      const normalized = normalizeMonth(row[c]);
      if (normalized) {
        found.push({ colIdx: c, ...normalized });
      }
    }
    if (found.length >= 1) {
      monthHeaderRowIdx = r;
      monthCols = found;
      labelColIdx = first ? first.idx : 0;
      break;
    }
  }

  if (monthHeaderRowIdx !== -1 && monthCols.length > 0) {
    const records: MonthlyReferralRecord[] = monthCols.map((m) => ({
      month: m.month,
      monthLabel: m.monthLabel,
      isPending: true,
      patients: null,
      pharmacy: null,
      lab: null,
      radiology: null,
      services: null,
      invoice: null,
      discount: null,
      netIncome: null,
    }));

    for (let r = monthHeaderRowIdx + 1; r < block.length; r++) {
      const row = block[r];
      const metricKey = matchReferralMetric(String(row[labelColIdx] ?? ''));
      if (!metricKey) continue;

      monthCols.forEach((m, idx) => {
        const val = parseNumeric(row[m.colIdx]);
        if (val !== null) {
          records[idx][metricKey] = metricKey === 'discount' ? Math.abs(val) : val;
          records[idx].isPending = false;
        }
      });
    }

    return records;
  }

  return [];
}

function parsePayerBlock(block: unknown[][]): { payers: PayerRecord[]; months: string[] } {
  let headerRowIdx = -1;
  let categoryColIdx = 0;
  let groupColIdx = -1;
  let monthCols: { colIdx: number; month: string; monthLabel: string }[] = [];

  for (let r = 0; r < Math.min(5, block.length); r++) {
    const row = block[r];
    const foundMonths: { colIdx: number; month: string; monthLabel: string }[] = [];
    let catIdx = -1;
    let grpIdx = -1;

    for (let c = 0; c < row.length; c++) {
      const cellVal = row[c];
      if (cellVal === null || cellVal === undefined) continue;
      const cellStr = String(cellVal).trim();
      if (!cellStr) continue;
      const lower = cellStr.toLowerCase();

      if (lower === 'total' || lower === 'grand total' || lower === '% share' || lower === 'share') {
        continue;
      }

      if (
        catIdx === -1 &&
        (lower.includes('payer') ||
          lower.includes('payor') ||
          lower.includes('category') ||
          lower.includes('insurance') ||
          lower.includes('scheme'))
      ) {
        catIdx = c;
        continue;
      }

      if (
        grpIdx === -1 &&
        (lower === 'group' || lower.includes('classification') || lower.includes('type'))
      ) {
        grpIdx = c;
        continue;
      }

      const norm = normalizeMonth(cellVal);
      if (norm) {
        foundMonths.push({ colIdx: c, ...norm });
      }
    }

    if (foundMonths.length >= 1) {
      headerRowIdx = r;
      if (catIdx !== -1) {
        categoryColIdx = catIdx;
      } else {
        const first = firstNonEmptyCell(row);
        categoryColIdx = first && first.idx < foundMonths[0].colIdx ? first.idx : Math.max(0, foundMonths[0].colIdx - 1);
      }
      groupColIdx = grpIdx;
      monthCols = foundMonths;
      break;
    }
  }

  if (headerRowIdx === -1 || monthCols.length === 0) {
    return { payers: [], months: [] };
  }

  const payers: PayerRecord[] = [];
  for (let r = headerRowIdx + 1; r < block.length; r++) {
    const row = block[r];
    if (isRowEmpty(row)) continue;

    const rawCategory = String(row[categoryColIdx] ?? '').trim();
    if (!rawCategory) continue;
    if (isTotalRow(rawCategory)) continue;

    const explicitGroup = groupColIdx !== -1 ? String(row[groupColIdx] ?? '').trim() : undefined;
    const monthlyCounts: Record<string, number | null> = {};
    let total = 0;

    for (const m of monthCols) {
      const num = parseNumeric(row[m.colIdx]);
      monthlyCounts[m.month] = num;
      if (num !== null) total += num;
    }

    payers.push({
      category: rawCategory,
      group: classifyPayerGroup(rawCategory, explicitGroup),
      monthlyCounts,
      total,
    });
  }

  return {
    payers,
    months: monthCols.map((m) => m.month),
  };
}

export async function parseExcelFile(file: File): Promise<ParsedExcelResult> {
  const arrayBuffer = await file.arrayBuffer();
  // cellDates: false prevents browser timezone offsets from shifting Excel month dates (e.g., Mar-26 -> Feb-26)
  const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: false });
  const sheetNames = workbook.SheetNames;
  const warnings: string[] = [];

  let referrals: MonthlyReferralRecord[] = [];
  let payers: PayerRecord[] = [];
  let payerMonths: string[] = [];

  for (const sheetName of sheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      blankrows: true,
      raw: true,
    });

    const lowerSheet = sheetName.toLowerCase();
    if (lowerSheet.includes('instruction') || lowerSheet.includes('guide') || lowerSheet.includes('readme')) {
      continue;
    }

    const blocks = splitIntoBlocks(rawRows);
    const refinedBlocks: unknown[][][] = [];

    // Also split if a referral table and payer table sit right on top of each other without a blank line
    for (const block of blocks) {
      let splitIdx = -1;
      for (let r = 1; r < block.length; r++) {
        if (isLikelyPayerHeader(block[r]) && !isLikelyPayerHeader(block[0])) {
          splitIdx = r;
          break;
        }
      }
      if (splitIdx !== -1) {
        refinedBlocks.push(block.slice(0, splitIdx));
        refinedBlocks.push(block.slice(splitIdx));
      } else {
        refinedBlocks.push(block);
      }
    }

    for (const block of refinedBlocks) {
      const sheetHintPayer =
        lowerSheet.includes('payer') ||
        lowerSheet.includes('payor') ||
        lowerSheet.includes('insurance') ||
        lowerSheet.includes('scheme');
      const sheetHintReferral =
        lowerSheet.includes('referral') ||
        lowerSheet.includes('trend') ||
        lowerSheet.includes('income') ||
        lowerSheet.includes('monthly') ||
        lowerSheet.includes('ip ');

      if (payers.length === 0 && (sheetHintPayer || isLikelyPayerBlock(block)) && !isLikelyReferralBlock(block)) {
        const res = parsePayerBlock(block);
        if (res.payers.length > 0) {
          payers = res.payers;
          payerMonths = res.months;
          continue;
        }
      }

      if (referrals.length === 0 && (sheetHintReferral || isLikelyReferralBlock(block))) {
        const res = parseReferralBlock(block);
        if (res.length > 0) {
          referrals = res;
          continue;
        }
      }

      // Fallback check if sheet hints were ambiguous
      if (referrals.length === 0) {
        const refRes = parseReferralBlock(block);
        if (refRes.length > 0) {
          referrals = refRes;
          continue;
        }
      }
      if (payers.length === 0) {
        const payRes = parsePayerBlock(block);
        if (payRes.payers.length > 0) {
          payers = payRes.payers;
          payerMonths = payRes.months;
          continue;
        }
      }
    }
  }

  const referralMonths = referrals.map((r) => r.month);

  // Preserve unified month order across referrals and payers
  const monthOrder: string[] = [];
  for (const m of referralMonths) {
    if (!monthOrder.includes(m)) monthOrder.push(m);
  }
  for (const m of payerMonths) {
    if (!monthOrder.includes(m)) monthOrder.push(m);
  }

  if (referrals.length === 0 && payers.length === 0) {
    throw new Error(
      'Could not detect monthly referral trend columns (Month, NO. PATIENT, PHARMACY, LAB, RADIOLOGY, SERVICES, INVOICE, DISCOUNT, NET INCOME) or payer category rows (PAYER CATEGORY + month columns) in this file. Please download the template to verify the format.'
    );
  }

  if (referrals.length === 0) {
    warnings.push(
      'No IP Referral revenue table was detected. Payer category data was imported; you can add IP revenue rows manually in the Master Ledger.'
    );
  }

  if (payers.length === 0) {
    warnings.push(
      'No Payer Category table ("No. of Payers" / "PAYER CATEGORY") was found. IP Referral trends were imported; payer breakdown will stay nil until a payer table is included.'
    );
  }

  if (referrals.length > 0 && payers.length > 0 && referralMonths.length !== payerMonths.length) {
    warnings.push(
      `IP Referral Trends covers ${referralMonths.length} months (${referralMonths[0]} – ${referralMonths[referralMonths.length - 1]}) while Payer Categories covers ${payerMonths.length} months (${payerMonths[0]} – ${payerMonths[payerMonths.length - 1]}). Both tabs will display their exact respective month ranges.`
    );
  }

  return {
    referrals,
    payers,
    months: monthOrder,
    referralMonths,
    payerMonths,
    fileName: file.name,
    sheetNames,
    warnings,
  };
}

export function downloadExcelTemplate(): void {
  const wb = XLSX.utils.book_new();

  // Single-sheet layout matching the exact BMCA Excel format
  const sheetData = [
    ['BMCA - 4 MONTH IP REFERRALS TREND ANALYSIS'],
    ['Month', 'NO. PATIENT', 'PHARMACY', 'LAB', 'RADIOLOGY', 'SERVICES', 'INVOICE', 'DISCOUNT', 'NET INCOME'],
    ['Mar-26', '', '', '', '', '', '', '', ''],
    ['Apr-26', '', '', '', '', '', '', '', ''],
    ['May-26', '', '', '', '', '', '', '', ''],
    ['Jun-26', '', '', '', '', '', '', '', ''],
    [],
    ['No. of Payers'],
    ['PAYER CATEGORY', 'Mar-26', 'Apr-26', 'May-26', 'Jun-26', 'Jul-26', 'Aug-26'],
    ['SELF PAY', '', '', '', '', '', ''],
    ['TOKIO', '', '', '', '', '', ''],
    ['MEDISEP', '', '', '', '', '', ''],
    ['STAFF', '', '', '', '', '', ''],
    ['ECHS', '', '', '', '', '', ''],
    ['Bajaj Finance Limited', '', '', '', '', '', ''],
    ['Insurance', '', '', '', '', '', ''],
    ['Believers Karunya', '', '', '', '', '', ''],
    ['HEALTHIND', '', '', '', '', '', ''],
    ['CAMP', '', '', '', '', '', ''],
    ['INTL Self Pay', '', '', '', '', '', ''],
    ['SBI General Insurance', '', '', '', '', '', ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 7, c: 0 }, e: { r: 7, c: 6 } },
  ];
  ws['!cols'] = [
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

  XLSX.writeFile(wb, 'BMCA_Referral_Trends_Template.xlsx');
}
