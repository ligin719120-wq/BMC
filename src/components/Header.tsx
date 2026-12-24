import {
  Save,
  Check,
  FileText,
  Sparkles,
  Building2,
  ExternalLink,
  Calendar,
  Sun,
  Moon,
  Upload,
  FileCode2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onOpenPdf: () => void;
  onOpenUpload: () => void;
  onDownloadHtml?: () => void;
  onSaveData: () => void;
  isSaved: boolean;
  hasUnsavedChanges: boolean;
  lastSavedTime: string | null;
  projectionActive: boolean;
  onToggleProjection: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  subtitleText: string;
  totalMonthsCount: number;
  pendingMonthsCount: number;
  uploadedFileName: string | null;
}

export function Header({
  onOpenPdf,
  onOpenUpload,
  onDownloadHtml,
  onSaveData,
  isSaved,
  hasUnsavedChanges,
  lastSavedTime,
  projectionActive,
  onToggleProjection,
  isDarkMode,
  onToggleTheme,
  subtitleText,
  pendingMonthsCount,
  uploadedFileName,
}: HeaderProps) {
  return (
    <header
      className={`sticky top-0 z-30 transition-colors duration-200 border-b shadow-sm ${
        isDarkMode
          ? 'bg-slate-900 text-white border-slate-800 shadow-md'
          : 'bg-white text-slate-900 border-slate-200 shadow-slate-100'
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between py-3.5 gap-4">
          {/* Hospital Branding */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-sky-600 to-teal-500 flex items-center justify-center shadow-md shadow-sky-600/20 border border-sky-400/40 flex-shrink-0 text-white">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-xs uppercase tracking-wider font-bold px-2 py-0.5 rounded border ${
                    isDarkMode
                      ? 'bg-sky-950/80 text-sky-300 border-sky-800'
                      : 'bg-sky-50 text-sky-800 border-sky-200'
                  }`}
                >
                  BMCA • Alappuzha Health Park
                </span>
                <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  → Referrals to Thiruvalla Campus
                </span>
              </div>
              <h1
                className={`text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5 ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                Inpatient (IP) Referrals &amp; Revenue Trend Analysis
              </h1>
              <p
                className={`text-xs flex items-center gap-1.5 mt-0.5 flex-wrap ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-teal-500 flex-shrink-0" />
                <span>{subtitleText}</span>
                {uploadedFileName && (
                  <span
                    className={`text-[11px] font-medium px-1.5 py-0.2 rounded border ${
                      isDarkMode
                        ? 'bg-slate-800 text-slate-300 border-slate-700'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    File: {uploadedFileName}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Action Tools & Save Button */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Install App (PWA) Button */}
            <PWAInstallButton isDarkMode={isDarkMode} />

            {/* Day / Night Mode Switcher Button */}
            <button
              onClick={onToggleTheme}
              className={`text-xs font-semibold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
                isDarkMode
                  ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200'
              }`}
              title={isDarkMode ? 'Switch to Bright Day Mode' : 'Switch to Dark Night Mode'}
            >
              {isDarkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Day Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-sky-700" />
                  <span>Night Mode</span>
                </>
              )}
            </button>

            {/* Upload Excel Button */}
            <button
              onClick={onOpenUpload}
              className="text-xs font-bold px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 transition-all shadow-sm flex items-center gap-1.5"
              title="Upload Excel (.xlsx, .xls, .csv) with monthly IP referral trends and payer categories"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel</span>
            </button>

            {/* Projections Toggle (only shown when pending months exist or projections are active) */}
            {(pendingMonthsCount > 0 || projectionActive) && (
              <button
                onClick={onToggleProjection}
                className={`text-xs font-semibold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 ${
                  projectionActive
                    ? isDarkMode
                      ? 'bg-amber-500/20 text-amber-200 border-amber-500/40 hover:bg-amber-500/30 ring-1 ring-amber-500/50'
                      : 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200 ring-1 ring-amber-400/50'
                    : isDarkMode
                    ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                title="Toggle projections for pending months in the uploaded dataset"
              >
                <Sparkles className={`w-3.5 h-3.5 ${projectionActive ? 'text-amber-500' : 'text-slate-400'}`} />
                <span>{projectionActive ? 'Projections: On' : 'Simulate Pending'}</span>
              </button>
            )}

            {/* Save Data Button */}
            <button
              onClick={onSaveData}
              className={`text-xs font-bold px-3.5 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 animate-pulse'
                  : isSaved
                  ? isDarkMode
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
              title={
                lastSavedTime
                  ? `Last saved: ${lastSavedTime}. Data persists after reopening.`
                  : 'Save all changes to device memory so data persists after reopening'
              }
            >
              {isSaved && !hasUnsavedChanges ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>Saved to App</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{hasUnsavedChanges ? 'Save Changes *' : 'Save Data'}</span>
                </>
              )}
            </button>

            {/* Download Standalone HTML Button (hidden when already opened as file://) */}
            {onDownloadHtml && typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
              <button
                onClick={onDownloadHtml}
                className={`text-xs font-bold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border-indigo-500/40'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                }`}
                title="Download as a single standalone HTML file that opens offline in any browser"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Download HTML</span>
              </button>
            )}

            {/* PDF Viewer */}
            <button
              onClick={onOpenPdf}
              className="text-xs font-bold px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Original PDF</span>
              <ExternalLink className="w-3 h-3 text-sky-200" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
