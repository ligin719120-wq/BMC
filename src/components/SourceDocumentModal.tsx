import { X, ExternalLink, FileText, CheckCircle, Upload, FileSpreadsheet } from 'lucide-react';
import {
  PDF_ASSET_PATH,
  MonthlyReferralRecord,
  PayerRecord,
  DatasetMeta,
  formatINR,
  formatNumber,
} from '../data/referralData';

interface SourceDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
  data: MonthlyReferralRecord[];
  payers: PayerRecord[];
  meta: DatasetMeta;
  onOpenUpload: () => void;
}

export function SourceDocumentModal({
  isOpen,
  onClose,
  isDarkMode,
  data,
  payers,
  meta,
  onOpenUpload,
}: SourceDocumentModalProps) {
  if (!isOpen) return null;

  const totalPayers = payers.reduce((acc, p) => acc + (p.total || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div
        className={`border rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden transition-colors ${
          isDarkMode
            ? 'bg-slate-900 border-slate-700 text-slate-300'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`p-4 sm:p-5 border-b flex items-center justify-between gap-2 flex-wrap ${
            isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                isDarkMode
                  ? 'bg-sky-500/20 text-sky-400 border-sky-500/30'
                  : 'bg-sky-50 text-sky-600 border-sky-200'
              }`}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3
                className={`text-base font-extrabold tracking-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                Source Document &amp; Active Dataset Summary
              </h3>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                BMCA Alappuzha Health Park → Believers Hospital Thiruvalla
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenUpload();
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 transition shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel</span>
            </button>
            <a
              href={PDF_ASSET_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1.5 transition shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open PDF</span>
            </a>
            <button
              onClick={onClose}
              className={`p-1.5 rounded-lg transition ${
                isDarkMode
                  ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {/* Active Excel Dataset Summary */}
          <div
            className={`p-4 rounded-xl border space-y-2 ${
              isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-sky-50/50 border-sky-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs flex-wrap gap-2">
              <span className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                {meta.fileName ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    Active Excel File: {meta.fileName}
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-4 h-4 text-sky-500" />
                    Active Dataset: Nil — No Excel uploaded yet
                  </>
                )}
              </span>
              {meta.uploadedAt && (
                <span className="text-slate-500 font-mono">Imported: {meta.uploadedAt}</span>
              )}
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[11px]">
              All pre-loaded figures have been cleared to nil by default. Upload an Excel workbook to dynamically update every trend, payer mix chart, and summary card. The original reference PDF remains attached below for archival viewing.
            </p>
          </div>

          {/* Live Loaded Data Audit Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Loaded Monthly Referrals */}
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div
                className={`flex items-center justify-between pb-2 border-b ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <span className="font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400 text-xs">
                  Monthly Referral Ledger ({data.length})
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-bold border border-sky-300 dark:border-sky-800">
                  {data.length > 0 ? 'Loaded' : 'Nil'}
                </span>
              </div>
              {data.length === 0 ? (
                <p className="text-[11px] text-slate-500 italic">
                  No monthly referral records loaded.
                </p>
              ) : (
                <ul className="space-y-1.5 text-[11px] max-h-48 overflow-y-auto pr-1">
                  {data.map((row) => (
                    <li
                      key={row.month}
                      className={`flex justify-between pb-1 border-b ${
                        isDarkMode
                          ? 'border-slate-800/40 text-slate-300'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-semibold">{row.month}:</span>
                      <span className={row.isPending ? 'italic text-amber-600 dark:text-amber-300' : 'font-mono'}>
                        {row.isPending
                          ? 'Pending (Nil)'
                          : `${formatNumber(row.patients)} pts | ${formatINR(row.invoice)} Gross | ${formatINR(row.netIncome)} Net`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Loaded Payer Categories */}
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div
                className={`flex items-center justify-between pb-2 border-b ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <span className="font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400 text-xs">
                  Payer Categories ({payers.length})
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-bold border border-teal-300 dark:border-teal-800">
                  {payers.length > 0 ? `${formatNumber(totalPayers)} Total` : 'Nil'}
                </span>
              </div>
              {payers.length === 0 ? (
                <p className="text-[11px] text-slate-500 italic">
                  No payer categories loaded.
                </p>
              ) : (
                <ul className="space-y-1.5 text-[11px] max-h-48 overflow-y-auto pr-1">
                  {payers.map((p, idx) => (
                    <li
                      key={`${p.category}-${idx}`}
                      className={`flex justify-between pb-1 border-b ${
                        isDarkMode
                          ? 'border-slate-800/40 text-slate-300'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="truncate pr-2">{p.category}</span>
                      <span className="font-bold font-mono flex-shrink-0">
                        {formatNumber(p.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Embedded Reference PDF Preview Frame */}
          <div className="space-y-2">
            <span
              className={`font-bold text-xs block ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Reference PDF Document Embed:
            </span>
            {typeof window !== 'undefined' && window.location.protocol === 'file:' ? (
              <div
                className={`w-full p-5 rounded-xl border text-center text-xs ${
                  isDarkMode
                    ? 'border-slate-800 bg-slate-950 text-slate-400'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                You are viewing the standalone offline HTML file. Uploaded Excel data and charts work completely offline; open the online app link to view the archived reference PDF.
              </div>
            ) : (
              <div
                className={`w-full h-72 rounded-xl overflow-hidden border flex flex-col items-center justify-center ${
                  isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-100'
                }`}
              >
                <iframe
                  src={PDF_ASSET_PATH}
                  title="BMCA IP Referrals PDF"
                  className="w-full h-full border-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div
          className={`p-4 border-t flex items-center justify-between text-xs ${
            isDarkMode
              ? 'border-slate-800 bg-slate-950 text-slate-400'
              : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          <span>Reference: {PDF_ASSET_PATH}</span>
          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-lg font-bold transition ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
            }`}
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
}
