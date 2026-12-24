import { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  RotateCcw,
  Sliders,
  Info,
  Save,
  Check,
  Upload,
  Plus,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import { MonthlyReferralRecord, formatINR } from '../data/referralData';
import { normalizeMonth } from '../utils/excelParser';

interface ForecastSimulatorProps {
  currentData: MonthlyReferralRecord[];
  onApplyForecast: (updatedData: MonthlyReferralRecord[]) => void;
  onAddMonth: (record: MonthlyReferralRecord) => void;
  onUpdateMonthData: (month: string, updated: Partial<MonthlyReferralRecord>) => void;
  onDeleteMonth: (month: string) => void;
  onOpenUpload: () => void;
  onResetToBlank: () => void;
  onSaveData: () => void;
  isSaved: boolean;
  hasUnsavedChanges: boolean;
  projectionActive: boolean;
  isDarkMode: boolean;
}

export function ForecastSimulator({
  currentData,
  onApplyForecast,
  onAddMonth,
  onUpdateMonthData,
  onDeleteMonth,
  onOpenUpload,
  onResetToBlank,
  onSaveData,
  isSaved,
  hasUnsavedChanges,
  isDarkMode,
}: ForecastSimulatorProps) {
  const [newMonthName, setNewMonthName] = useState('');
  const [newMonthError, setNewMonthError] = useState<string | null>(null);

  const completedMonths = currentData.filter((d) => !d.isPending);
  const pendingMonths = currentData.filter((d) => d.isPending);
  const lastCompleted =
    completedMonths.length > 0 ? completedMonths[completedMonths.length - 1] : null;

  const handleFieldChange = (
    month: string,
    field: keyof MonthlyReferralRecord,
    rawValue: string
  ) => {
    const row = currentData.find((d) => d.month === month);
    if (!row) return;
    const numericVal = rawValue === '' ? null : Number(rawValue);
    const updatedRow: MonthlyReferralRecord = {
      ...row,
      [field]: numericVal,
    };
    const allEmpty =
      updatedRow.patients === null &&
      updatedRow.pharmacy === null &&
      updatedRow.lab === null &&
      updatedRow.radiology === null &&
      updatedRow.services === null &&
      updatedRow.invoice === null &&
      updatedRow.discount === null &&
      updatedRow.netIncome === null;

    onUpdateMonthData(month, {
      [field]: numericVal,
      isPending: allEmpty,
    });
  };

  const handleAddNewMonth = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMonthName.trim();
    if (!trimmed) {
      setNewMonthError('Enter a month label (e.g., Sep-26 or March 2026).');
      return;
    }
    const normalized = normalizeMonth(trimmed);
    const monthKey = normalized ? normalized.month : trimmed;
    const monthLabel = normalized ? normalized.monthLabel : trimmed;

    if (currentData.some((d) => d.month.toLowerCase() === monthKey.toLowerCase())) {
      setNewMonthError(`"${monthKey}" already exists.`);
      return;
    }

    onAddMonth({
      month: monthKey,
      monthLabel,
      isPending: true,
      patients: null,
      pharmacy: null,
      lab: null,
      radiology: null,
      services: null,
      invoice: null,
      discount: null,
      netIncome: null,
    });
    setNewMonthName('');
    setNewMonthError(null);
  };

  const applyPresetToPending = (preset: 'growth' | 'steady' | 'conservative') => {
    if (!lastCompleted || pendingMonths.length === 0) return;
    const stepGrowth = preset === 'growth' ? 0.08 : preset === 'steady' ? 0 : -0.15;
    let pendingIdx = 0;

    const updated = currentData.map((row) => {
      if (!row.isPending) return row;
      pendingIdx += 1;
      const mult =
        preset === 'growth'
          ? 1 + stepGrowth * pendingIdx
          : preset === 'conservative'
          ? 0.85
          : 1.0;

      const scale = (v: number | null) => (v !== null ? Math.round(v * mult) : null);

      return {
        ...row,
        isPending: false,
        patients: scale(lastCompleted.patients),
        pharmacy: scale(lastCompleted.pharmacy),
        lab: scale(lastCompleted.lab),
        radiology: scale(lastCompleted.radiology),
        services: scale(lastCompleted.services),
        invoice: scale(lastCompleted.invoice),
        discount: scale(lastCompleted.discount),
        netIncome: scale(lastCompleted.netIncome),
      };
    });

    onApplyForecast(updated);
  };

  const inputClass = `w-full rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-sky-500 border ${
    isDarkMode
      ? 'bg-slate-900 border-slate-700 text-white'
      : 'bg-white border-slate-300 text-slate-900'
  }`;

  const labelClass = `text-[11px] block mb-1 font-semibold ${
    isDarkMode ? 'text-slate-400' : 'text-slate-600'
  }`;

  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 shadow-sm space-y-6 transition-colors duration-200 ${
        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      {/* Header */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b gap-3 ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div>
          <h3
            className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}
          >
            <Sparkles className="w-5 h-5 text-amber-500" />
            Monthly Data Entry, Excel Upload &amp; Permanent Save
          </h3>
          <p
            className={`text-xs mt-0.5 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Upload an Excel file or add/edit months manually below. Saved records stay permanently stored even after closing and reopening the app.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {currentData.length > 0 && (
            <button
              onClick={onResetToBlank}
              className={`text-xs px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 text-rose-300 border-slate-700'
                  : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All to Nil</span>
            </button>
          )}

          <button
            onClick={onSaveData}
            className="text-xs px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold flex items-center gap-1.5 shadow-sm transition"
          >
            {isSaved && !hasUnsavedChanges ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved to App</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save All (Persist in APK)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Top Row: Upload Excel Card + Add Month Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDarkMode
              ? 'bg-indigo-950/25 border-indigo-500/30'
              : 'bg-indigo-50/70 border-indigo-200'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-indigo-600 text-white flex-shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold">Import Entire Excel Workbook</h4>
              <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-300' : 'text-indigo-900/80'}`}>
                Upload monthly IP referral trends &amp; payer categories at once. Includes a downloadable Excel template.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenUpload}
            className="flex-shrink-0 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Excel</span>
          </button>
        </div>

        <form
          onSubmit={handleAddNewMonth}
          className={`p-4 rounded-xl border flex flex-col justify-center gap-2 ${
            isDarkMode
              ? 'bg-slate-950/60 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <label className="text-xs font-bold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-sky-500" />
            Add a New Month Manually
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newMonthName}
              onChange={(e) => {
                setNewMonthName(e.target.value);
                setNewMonthError(null);
              }}
              placeholder="e.g. Mar-26, Apr-26, or July 2026"
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs border focus:outline-none focus:border-sky-500 ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {newMonthError && <p className="text-[11px] text-rose-500">{newMonthError}</p>}
        </form>
      </div>

      {/* Dynamic Quick Simulation Templates (only when pending months exist and there is a completed baseline month) */}
      {pendingMonths.length > 0 && lastCompleted && (
        <div
          className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs ${
            isDarkMode
              ? 'bg-slate-950/70 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span
            className={`font-bold flex items-center gap-1.5 ${
              isDarkMode ? 'text-slate-300' : 'text-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            Simulate Pending ({pendingMonths.map((p) => p.month).join(', ')}) from {lastCompleted.month}:
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => applyPresetToPending('growth')}
              className={`px-3 py-1.5 rounded-lg border transition font-bold flex items-center gap-1.5 ${
                isDarkMode
                  ? 'bg-sky-950/80 hover:bg-sky-900 text-sky-300 border-sky-800'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-sky-500" />
              <span>Sustained Growth (+8%/mo)</span>
            </button>
            <button
              onClick={() => applyPresetToPending('steady')}
              className={`px-3 py-1.5 rounded-lg border transition font-bold ${
                isDarkMode
                  ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border-emerald-800'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}
            >
              <span>{lastCompleted.month} Run-Rate (1.0x)</span>
            </button>
            <button
              onClick={() => applyPresetToPending('conservative')}
              className={`px-3 py-1.5 rounded-lg border transition font-bold ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
              }`}
            >
              <span>Conservative (0.85x)</span>
            </button>
          </div>
        </div>
      )}

      {/* Editable Cards for Every Month */}
      {currentData.length === 0 ? (
        <div
          className={`p-10 rounded-xl border-2 border-dashed text-center text-xs ${
            isDarkMode
              ? 'border-slate-800 bg-slate-950/40 text-slate-400'
              : 'border-slate-200 bg-sky-50/30 text-slate-500'
          }`}
        >
          <p className={`text-sm font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            No Months Added Yet (All Values Nil)
          </p>
          <p className="mt-1">
            Use &quot;Upload Excel&quot; above to import your full multi-month workbook, or add individual months manually.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {currentData.map((row) => (
            <div
              key={row.month}
              className={`p-4 rounded-xl border space-y-3 ${
                row.isPending
                  ? isDarkMode
                    ? 'bg-amber-950/15 border-amber-500/30'
                    : 'bg-amber-50/50 border-amber-300'
                  : isDarkMode
                  ? 'bg-slate-950/50 border-slate-800/80'
                  : 'bg-slate-50 border-slate-200 shadow-xs'
              }`}
            >
              <div
                className={`flex items-center justify-between pb-2 border-b ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <span
                  className={`font-extrabold text-sm flex items-center gap-2 ${
                    row.isPending
                      ? isDarkMode
                        ? 'text-amber-300'
                        : 'text-amber-800'
                      : isDarkMode
                      ? 'text-sky-300'
                      : 'text-sky-900'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      row.isPending ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  {row.monthLabel} ({row.month})
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    Net:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                      {formatINR(row.netIncome, { inLakhs: true })}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteMonth(row.month)}
                    className="p-1 rounded text-slate-400 hover:text-rose-500 transition"
                    title={`Delete ${row.month}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>No. of Patients</label>
                  <input
                    type="number"
                    value={row.patients ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'patients', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Pharmacy (₹)</label>
                  <input
                    type="number"
                    value={row.pharmacy ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'pharmacy', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Lab Diagnostics (₹)</label>
                  <input
                    type="number"
                    value={row.lab ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'lab', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Radiology (₹)</label>
                  <input
                    type="number"
                    value={row.radiology ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'radiology', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Hospital Services (₹)</label>
                  <input
                    type="number"
                    value={row.services ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'services', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Gross Invoice (₹)</label>
                  <input
                    type="number"
                    value={row.invoice ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'invoice', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Discounts (₹)</label>
                  <input
                    type="number"
                    value={row.discount ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'discount', e.target.value)}
                    className={`${inputClass} ${isDarkMode ? 'text-rose-300' : 'text-rose-600'}`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Net Income (₹)</label>
                  <input
                    type="number"
                    value={row.netIncome ?? ''}
                    placeholder="Nil"
                    onChange={(e) => handleFieldChange(row.month, 'netIncome', e.target.value)}
                    className={`${inputClass} font-extrabold ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                    }`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs pt-3 border-t gap-2 ${
          isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          Clicking &quot;Save All (Persist in APK)&quot; stores all uploaded or edited records directly in device memory.
        </span>
        <button
          onClick={onSaveData}
          className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-extrabold flex items-center gap-1"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save &amp; Keep Data On App Reopen →</span>
        </button>
      </div>
    </div>
  );
}
