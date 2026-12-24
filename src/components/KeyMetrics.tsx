import {
  Users,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  AlertCircle,
  Sparkles,
  Building,
  Upload,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import { formatINR, formatNumber, SummaryMetrics } from '../data/referralData';

interface KeyMetricsProps {
  metrics: SummaryMetrics;
  projectionActive: boolean;
  onActivateProjection: () => void;
  onSelectAspect: (aspectId: string) => void;
  onOpenUpload: () => void;
  uploadedFileName: string | null;
  isDarkMode: boolean;
}

export function KeyMetrics({
  metrics,
  projectionActive,
  onActivateProjection,
  onSelectAspect,
  onOpenUpload,
  uploadedFileName,
  isDarkMode,
}: KeyMetricsProps) {
  const monthNoun = metrics.totalMonthsCount === 1 ? 'Month' : 'Months';
  const completedNoun = metrics.completedMonthsCount === 1 ? 'Month' : 'Months';
  const growthPeriodLabel =
    metrics.firstMonth && metrics.lastMonth && metrics.firstMonth !== metrics.lastMonth
      ? `${metrics.firstMonth} → ${metrics.lastMonth} Growth`
      : 'Period Growth';

  return (
    <div className="space-y-4">
      {/* Dynamic Status Banner */}
      {!metrics.hasAnyData ? (
        <div
          className={`border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors duration-200 ${
            isDarkMode
              ? 'bg-gradient-to-r from-sky-950/50 via-indigo-950/30 to-slate-900 border-sky-500/30 text-slate-200'
              : 'bg-sky-50/80 border-sky-200 text-sky-950 shadow-xs'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border flex-shrink-0 mt-0.5 ${
                isDarkMode
                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                  : 'bg-sky-100 text-sky-700 border-sky-200'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-bold text-sm ${
                    isDarkMode ? 'text-sky-300' : 'text-sky-900'
                  }`}
                >
                  Dashboard Ready — All Values Currently Nil
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isDarkMode
                      ? 'bg-sky-400/10 text-sky-300 border-sky-400/20'
                      : 'bg-white text-sky-800 border-sky-200'
                  }`}
                >
                  Awaiting Upload
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isDarkMode ? 'text-slate-300' : 'text-sky-800'
                }`}
              >
                Upload an Excel file (.xlsx, .xls, or .csv) containing monthly IP referral trends and payer categories.
                Every title, chart, and total will automatically adapt to the exact number of months in your file (e.g., 4-month, 6-month, or 12-month trends).
              </p>
            </div>
          </div>

          <button
            onClick={onOpenUpload}
            className="flex-shrink-0 text-xs font-bold px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Excel File</span>
          </button>
        </div>
      ) : metrics.pendingMonthsCount > 0 ? (
        <div
          className={`border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors duration-200 ${
            isDarkMode
              ? 'bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-slate-900 border-amber-500/30 text-slate-200'
              : 'bg-amber-50/80 border-amber-200/90 text-amber-950 shadow-xs'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border flex-shrink-0 mt-0.5 ${
                isDarkMode
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-amber-100 text-amber-700 border-amber-200'
              }`}
            >
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-bold text-sm ${
                    isDarkMode ? 'text-amber-300' : 'text-amber-900'
                  }`}
                >
                  {metrics.totalMonthsCount}-{monthNoun} Trend Loaded • {metrics.pendingMonthsCount} Pending{' '}
                  {metrics.pendingMonthsCount === 1 ? 'Month' : 'Months'} ({metrics.pendingMonthNames.join(', ')})
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isDarkMode
                      ? 'bg-amber-400/10 text-amber-300 border-amber-400/20'
                      : 'bg-amber-200 text-amber-900 border-amber-300'
                  }`}
                >
                  Awaiting Closure
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isDarkMode ? 'text-slate-300' : 'text-amber-800'
                }`}
              >
                {metrics.completedMonthsCount} finalized {completedNoun.toLowerCase()} detected across {metrics.periodRangeLabel}.
                Pending month slots ({metrics.pendingMonthNames.join(', ')}) are preserved for manual entry or quick simulation.
              </p>
            </div>
          </div>

          <button
            onClick={onActivateProjection}
            className={`flex-shrink-0 text-xs font-bold px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-sm ${
              projectionActive
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
                : 'bg-white hover:bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{projectionActive ? 'Projections Enabled' : 'Simulate Pending Months'}</span>
          </button>
        </div>
      ) : (
        <div
          className={`border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors duration-200 ${
            isDarkMode
              ? 'bg-gradient-to-r from-emerald-950/40 via-teal-950/20 to-slate-900 border-emerald-500/30 text-slate-200'
              : 'bg-emerald-50/70 border-emerald-200 text-emerald-950 shadow-xs'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border flex-shrink-0 mt-0.5 ${
                isDarkMode
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-bold text-sm ${
                    isDarkMode ? 'text-emerald-300' : 'text-emerald-900'
                  }`}
                >
                  {metrics.totalMonthsCount}-{monthNoun} Trends Loaded ({metrics.periodRangeLabel})
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    isDarkMode
                      ? 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  }`}
                >
                  All {metrics.completedMonthsCount} {completedNoun} Filled
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  isDarkMode ? 'text-slate-300' : 'text-emerald-800'
                }`}
              >
                {uploadedFileName
                  ? `Showing live analytics imported from ${uploadedFileName}. `
                  : 'Showing saved monthly records from device storage. '}
                Upload a new Excel file anytime to replace with a different period or dataset.
              </p>
            </div>
          </div>

          <button
            onClick={onOpenUpload}
            className={`flex-shrink-0 text-xs font-bold px-3.5 py-2 rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
                : 'bg-white hover:bg-sky-50 text-sky-800 border-sky-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload New Excel</span>
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Patient Count */}
        <div
          onClick={() => onSelectAspect('patients')}
          className={`group relative p-5 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-sky-500/50'
              : 'bg-white hover:bg-sky-50/30 border-slate-200 hover:border-sky-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Total Inpatients Referred
            </span>
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center group-hover:scale-105 transition-transform ${
                isDarkMode
                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                  : 'bg-sky-50 text-sky-600 border-sky-200'
              }`}
            >
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span
              className={`text-3xl font-extrabold tracking-tight ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {metrics.hasAnyData ? formatNumber(metrics.totalPatients) : '0'}
            </span>
            <span
              className={`text-xs font-semibold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {metrics.hasAnyData
                ? `Patients (${metrics.completedMonthsCount} ${completedNoun})`
                : 'Nil (No data)'}
            </span>
          </div>
          <div
            className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
              isDarkMode ? 'border-slate-800/80 text-slate-400' : 'border-slate-100 text-slate-500'
            }`}
          >
            <span>Peak Month</span>
            <span className="font-bold text-sky-600 dark:text-sky-400">
              {metrics.peakPatientMonth
                ? `${formatNumber(metrics.peakPatientMonth.value)} (${metrics.peakPatientMonth.month})`
                : '—'}
            </span>
          </div>
          <div
            className={`mt-1 flex items-center justify-between text-xs ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>{growthPeriodLabel}</span>
            <span
              className={`font-bold flex items-center gap-0.5 ${
                metrics.completedMonthsCount < 2
                  ? 'text-slate-400'
                  : metrics.patientGrowth >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {metrics.completedMonthsCount >= 2 ? (
                <>
                  {metrics.patientGrowth >= 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {metrics.patientGrowth >= 0 ? `+${metrics.patientGrowth}%` : `${metrics.patientGrowth}%`}
                </>
              ) : (
                '—'
              )}
            </span>
          </div>
        </div>

        {/* Card 2: Net Realized Income */}
        <div
          onClick={() => onSelectAspect('netIncome')}
          className={`group relative p-5 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-emerald-500/50'
              : 'bg-white hover:bg-emerald-50/30 border-slate-200 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Net Realized Income
            </span>
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center group-hover:scale-105 transition-transform ${
                isDarkMode
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-emerald-50 text-emerald-600 border-emerald-200'
              }`}
            >
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
              {formatINR(metrics.totalNet, { inLakhs: true })}
            </span>
            <span
              className={`text-xs font-medium ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              ({formatINR(metrics.totalNet)})
            </span>
          </div>
          <div
            className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
              isDarkMode ? 'border-slate-800/80 text-slate-400' : 'border-slate-100 text-slate-500'
            }`}
          >
            <span>Peak Net Month</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {metrics.peakNetMonth
                ? `${formatINR(metrics.peakNetMonth.value, { inLakhs: true })} (${metrics.peakNetMonth.month})`
                : '—'}
            </span>
          </div>
          <div
            className={`mt-1 flex items-center justify-between text-xs ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>Net Period Velocity</span>
            <span
              className={`font-bold flex items-center gap-0.5 ${
                metrics.completedMonthsCount < 2
                  ? 'text-slate-400'
                  : metrics.netGrowth >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {metrics.completedMonthsCount >= 2 ? (
                <>
                  {metrics.netGrowth >= 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {metrics.netGrowth >= 0 ? `+${metrics.netGrowth}%` : `${metrics.netGrowth}%`}
                </>
              ) : (
                '—'
              )}
            </span>
          </div>
        </div>

        {/* Card 3: Gross Invoiced & Concessions */}
        <div
          onClick={() => onSelectAspect('invoice')}
          className={`group relative p-5 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-indigo-500/50'
              : 'bg-white hover:bg-indigo-50/30 border-slate-200 hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Gross Hospital Invoicing
            </span>
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center group-hover:scale-105 transition-transform ${
                isDarkMode
                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                  : 'bg-indigo-50 text-indigo-600 border-indigo-200'
              }`}
            >
              <Building className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span
              className={`text-3xl font-extrabold tracking-tight ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {formatINR(metrics.totalGross, { inLakhs: true })}
            </span>
            <span
              className={`text-xs font-semibold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Cumulative
            </span>
          </div>
          <div
            className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
              isDarkMode ? 'border-slate-800/80 text-slate-400' : 'border-slate-100 text-slate-500'
            }`}
          >
            <span>Discounts &amp; Schemes</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">
              {metrics.totalDiscount > 0 ? `-${formatINR(metrics.totalDiscount, { inLakhs: true })}` : formatINR(0, { inLakhs: true })}
            </span>
          </div>
          <div
            className={`mt-1 flex items-center justify-between text-xs ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>Overall Concession %</span>
            <span className="font-bold text-rose-600 dark:text-rose-300">
              {metrics.avgDiscountRate}%
            </span>
          </div>
        </div>

        {/* Card 4: Average Revenue per Inpatient */}
        <div
          onClick={() => onSelectAspect('netIncome')}
          className={`group relative p-5 rounded-xl border transition-all cursor-pointer shadow-sm hover:shadow-md ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-teal-500/50'
              : 'bg-white hover:bg-teal-50/30 border-slate-200 hover:border-teal-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Avg Realization / Patient
            </span>
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center group-hover:scale-105 transition-transform ${
                isDarkMode
                  ? 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                  : 'bg-teal-50 text-teal-600 border-teal-200'
              }`}
            >
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span className="text-3xl font-extrabold text-teal-700 dark:text-teal-300 tracking-tight">
              {formatINR(metrics.avgNetPerPatient)}
            </span>
            <span
              className={`text-xs font-medium ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              / Admitted IP
            </span>
          </div>
          <div
            className={`mt-3 pt-3 border-t flex items-center justify-between text-xs ${
              isDarkMode ? 'border-slate-800/80 text-slate-400' : 'border-slate-100 text-slate-500'
            }`}
          >
            <span>Avg Gross / IP</span>
            <span
              className={`font-semibold ${
                isDarkMode ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              {formatINR(metrics.avgGrossPerPatient)}
            </span>
          </div>
          <div
            className={`mt-1 flex items-center justify-between text-xs ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span>{metrics.firstMonth ? `${metrics.firstMonth} baseline` : 'First-month baseline'}</span>
            <span className="font-semibold text-slate-500">
              {metrics.baselineNetPerPatient !== null
                ? `${formatINR(metrics.baselineNetPerPatient)} / pt`
                : '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
