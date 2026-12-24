import { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Table2,
  CreditCard,
} from 'lucide-react';
import {
  parseExcelFile,
  downloadExcelTemplate,
  ParsedExcelResult,
} from '../utils/excelParser';
import { formatINR, formatNumber } from '../data/referralData';

interface ExcelUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (result: ParsedExcelResult) => void;
  isDarkMode: boolean;
}

export function ExcelUploadModal({
  isOpen,
  onClose,
  onImport,
  isDarkMode,
}: ExcelUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedExcelResult | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setError(null);
    setParsedResult(null);
    setIsDragging(false);
    setIsParsing(false);
    onClose();
  };

  const processFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
      setError('Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file.');
      return;
    }

    setError(null);
    setParsedResult(null);
    setIsParsing(true);

    try {
      const result = await parseExcelFile(file);
      setParsedResult(result);
    } catch (err: any) {
      setError(err?.message || 'Unable to parse this Excel file. Please check the column layout.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedResult) return;
    onImport(parsedResult);
    handleClose();
  };

  const totalPreviewPatients = parsedResult
    ? parsedResult.referrals.reduce((acc, r) => acc + (r.patients || 0), 0)
    : 0;
  const totalPreviewNet = parsedResult
    ? parsedResult.referrals.reduce((acc, r) => acc + (r.netIncome || 0), 0)
    : 0;
  const totalPreviewPayerCount = parsedResult
    ? parsedResult.payers.reduce((acc, p) => acc + p.total, 0)
    : 0;
  const completedCount = parsedResult
    ? parsedResult.referrals.filter((r) => !r.isPending).length
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors ${
          isDarkMode
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`p-4 sm:p-5 border-b flex items-center justify-between ${
            isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                isDarkMode
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-emerald-50 text-emerald-600 border-emerald-200'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">
                Upload Excel File — Monthly Trends &amp; Payers
              </h3>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Supports .xlsx, .xls, or .csv — dashboard adapts automatically to the exact number of months in your file.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className={`p-1.5 rounded-lg transition ${
              isDarkMode
                ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-7 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-sky-500 bg-sky-500/10'
                : isDarkMode
                ? 'border-slate-700 bg-slate-950/60 hover:border-sky-500/70 hover:bg-slate-950'
                : 'border-slate-300 bg-sky-50/30 hover:border-sky-500 hover:bg-sky-50/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />

            {isParsing ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
                <p className="font-bold text-sm">Reading Excel workbook...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    isDarkMode ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-100 text-sky-600'
                  }`}
                >
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-sm">
                    {parsedResult ? 'Choose a different Excel file' : 'Drag & drop your Excel file here'}
                  </p>
                  <p className={`mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    or <span className="text-sky-600 dark:text-sky-400 font-bold underline">browse from device</span> (.xlsx, .xls, .csv)
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Error Alert */}
          {error && (
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
                isDarkMode
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          {/* Parsed Preview */}
          {parsedResult && (
            <div
              className={`p-4 rounded-xl border space-y-4 ${
                isDarkMode
                  ? 'bg-slate-950/80 border-emerald-500/40'
                  : 'bg-emerald-50/50 border-emerald-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <div>
                    <p className="font-extrabold text-sm text-emerald-700 dark:text-emerald-300">
                      Ready to Import: {parsedResult.fileName}
                    </p>
                    <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      {parsedResult.referralMonths.length > 0 && (
                        <>
                          IP Trends: <strong>{parsedResult.referralMonths.length} Mo</strong> (
                          {parsedResult.referralMonths[0]}
                          {parsedResult.referralMonths.length > 1
                            ? ` – ${parsedResult.referralMonths[parsedResult.referralMonths.length - 1]}`
                            : ''}
                          )
                        </>
                      )}
                      {parsedResult.referralMonths.length > 0 && parsedResult.payerMonths.length > 0 && ' • '}
                      {parsedResult.payerMonths.length > 0 && (
                        <>
                          Payers: <strong>{parsedResult.payerMonths.length} Mo</strong> (
                          {parsedResult.payerMonths[0]}
                          {parsedResult.payerMonths.length > 1
                            ? ` – ${parsedResult.payerMonths[parsedResult.payerMonths.length - 1]}`
                            : ''}
                          )
                        </>
                      )}
                      {' • '}Sheets: {parsedResult.sheetNames.join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-3 rounded-lg border ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                    <Table2 className="w-3.5 h-3.5" />
                    IP Referral Trends
                  </div>
                  <div className="mt-1.5 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Months found:</span>
                      <span className="font-bold">
                        {parsedResult.referrals.length} ({completedCount} filled)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Patients:</span>
                      <span className="font-bold font-mono">{formatNumber(totalPreviewPatients)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total Net Income:</span>
                      <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {formatINR(totalPreviewNet, { inLakhs: true })}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                    <CreditCard className="w-3.5 h-3.5" />
                    Payer Categories
                  </div>
                  <div className="mt-1.5 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Payer categories:</span>
                      <span className="font-bold">{parsedResult.payers.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Total payer counts:</span>
                      <span className="font-bold font-mono">{formatNumber(totalPreviewPayerCount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Month columns:</span>
                      <span className="font-bold truncate max-w-[140px]">
                        {parsedResult.payerMonths.length > 0
                          ? parsedResult.payerMonths.join(', ')
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {parsedResult.warnings.length > 0 && (
                <div
                  className={`p-3 rounded-lg border space-y-1 ${
                    isDarkMode
                      ? 'bg-amber-950/30 border-amber-500/30 text-amber-200'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {parsedResult.warnings.map((w, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-[11px]">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Template & Format Info */}
          <div
            className={`p-4 rounded-xl border space-y-2.5 ${
              isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-bold text-xs">Expected Excel Layout (Flexible)</span>
              <button
                type="button"
                onClick={downloadExcelTemplate}
                className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition self-start sm:self-auto ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
                    : 'bg-white hover:bg-sky-50 text-sky-700 border-sky-200 shadow-xs'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Template (.xlsx)</span>
              </button>
            </div>
            <ul className={`space-y-1 text-[11px] list-disc pl-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              <li>
                <strong>Top Table (IP Referrals Trend Analysis):</strong> Columns <em>Month, NO. PATIENT, PHARMACY, LAB, RADIOLOGY, SERVICES, INVOICE, DISCOUNT, NET INCOME</em>. Negative discounts (e.g. -1,99,043) and Indian commas are supported automatically.
              </li>
              <li>
                <strong>Bottom Table (No. of Payers):</strong> Same sheet (or separate sheet) with <em>PAYER CATEGORY</em> followed by month columns (e.g. <em>Mar-26</em> to <em>Aug-26</em>). Blank rows between headers and payer rows are handled automatically.
              </li>
              <li>
                <strong>Independent Month Ranges:</strong> If IP Referrals has 4 months and Payers has 6 months, each tab automatically shows its exact month range and totals. Offset columns (like starting at column G) also work seamlessly.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`p-4 border-t flex items-center justify-end gap-2.5 ${
            isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={handleClose}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition ${
              isDarkMode
                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsedResult}
            onClick={handleConfirmImport}
            className={`px-5 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 shadow-sm ${
              parsedResult
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                : 'bg-slate-400/40 text-slate-500 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Import &amp; Save to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}
