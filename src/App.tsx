import { useState, useEffect, useMemo } from 'react';
import {
  MonthlyReferralRecord,
  PayerRecord,
  DatasetMeta,
  EMPTY_DATASET_META,
  calculateSummaryMetrics,
  loadSavedDashboardData,
  saveDashboardDataToStorage,
  resetDashboardDataStorage,
} from './data/referralData';
import { ParsedExcelResult } from './utils/excelParser';
import { downloadStandaloneHtml } from './utils/htmlExporter';
import { Header } from './components/Header';
import { KeyMetrics } from './components/KeyMetrics';
import { AspectTrends } from './components/AspectTrends';
import { PayerAnalysis } from './components/PayerAnalysis';
import { ComparisonMatrix } from './components/ComparisonMatrix';
import { ForecastSimulator } from './components/ForecastSimulator';
import { SourceDocumentModal } from './components/SourceDocumentModal';
import { ExcelUploadModal } from './components/ExcelUploadModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  TrendingUp,
  CreditCard,
  Table as TableIcon,
  Sparkles,
  Hospital,
  ChevronRight,
  CheckCircle2,
  Save,
  RotateCcw,
  Upload,
  FileCode2,
} from 'lucide-react';

export default function App() {
  const initialStored = useMemo(() => loadSavedDashboardData(), []);

  // All baseline data starts nil/empty unless previously saved in device storage
  const [data, setData] = useState<MonthlyReferralRecord[]>(initialStored.data);
  const [payers, setPayers] = useState<PayerRecord[]>(initialStored.payers);
  const [datasetMeta, setDatasetMeta] = useState<DatasetMeta>(initialStored.meta);

  // Keep a snapshot when toggling quick simulation so turning it off restores pending rows cleanly
  const [preProjectionData, setPreProjectionData] = useState<MonthlyReferralRecord[] | null>(null);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(initialStored.isCustomSaved);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(initialStored.lastSaved);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'trends' | 'payers' | 'ledger' | 'forecast'>('trends');
  const [selectedAspectId, setSelectedAspectId] = useState<string>('patients');
  const [projectionActive, setProjectionActive] = useState<boolean>(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // Day / Night Mode: Default to Day Mode (bright, clean white and light blue)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('bmca_theme');
    if (saved) return saved === 'dark';
    return false;
  });

  useEffect(() => {
    localStorage.setItem('bmca_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleToggleTheme = () => {
    setIsDarkMode((prev) => !prev);
  };

  const metrics = useMemo(() => calculateSummaryMetrics(data), [data]);

  // Exact month list for the Payer table (can differ from referral rows, e.g., 4 referral months & 6 payer months)
  const payerMonths = useMemo(() => {
    if (datasetMeta.payerMonths && datasetMeta.payerMonths.length > 0) {
      return datasetMeta.payerMonths;
    }
    const set = new Set<string>();
    payers.forEach((p) => Object.keys(p.monthlyCounts || {}).forEach((m) => set.add(m)));
    if (set.size > 0) return Array.from(set);
    if (data.length > 0) return data.map((d) => d.month);
    return datasetMeta.months;
  }, [data, datasetMeta.months, datasetMeta.payerMonths, payers]);

  const showToast = (msg: string, duration = 5000) => {
    setSaveSuccessMessage(msg);
    setTimeout(() => {
      setSaveSuccessMessage((prev) => (prev === msg ? null : prev));
    }, duration);
  };

  // Save current data state permanently to device storage
  const handleSaveData = (
    dataToSave?: MonthlyReferralRecord[],
    payersToSave?: PayerRecord[],
    metaToSave?: DatasetMeta,
    customMessage?: string
  ) => {
    const targetData = dataToSave ?? data;
    const targetPayers = payersToSave ?? payers;
    const targetMeta: DatasetMeta = metaToSave ?? {
      ...datasetMeta,
      months:
        datasetMeta.months.length > 0
          ? datasetMeta.months
          : targetData.map((d) => d.month),
      referralMonths: targetData.map((d) => d.month),
      payerMonths:
        datasetMeta.payerMonths && datasetMeta.payerMonths.length > 0
          ? datasetMeta.payerMonths
          : payerMonths,
    };

    try {
      const timestamp = saveDashboardDataToStorage(targetData, targetPayers, targetMeta);
      setDatasetMeta(targetMeta);
      setHasUnsavedChanges(false);
      setIsSaved(targetData.length > 0 || targetPayers.length > 0);
      setLastSavedTime(timestamp);
      showToast(
        customMessage ||
          `Data successfully saved to app storage at ${timestamp}. Reopening the app will retain these numbers.`
      );
    } catch (err) {
      console.error('Failed to save to local storage', err);
    }
  };

  // Import parsed Excel workbook & immediately persist
  const handleImportExcel = (result: ParsedExcelResult) => {
    const uploadedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const newMeta: DatasetMeta = {
      fileName: result.fileName,
      sheetNames: result.sheetNames,
      months: result.months,
      referralMonths: result.referralMonths,
      payerMonths: result.payerMonths,
      uploadedAt,
    };

    setData(result.referrals);
    setPayers(result.payers);
    setDatasetMeta(newMeta);
    setPreProjectionData(null);
    setProjectionActive(false);

    // Switch to payers tab automatically if the file only contained payer data
    if (result.referrals.length === 0 && result.payers.length > 0) {
      setActiveTab('payers');
    } else if (result.referrals.length > 0 && activeTab === 'forecast') {
      setActiveTab('trends');
    }

    const monthCountLabel =
      result.months.length > 0 ? `${result.months.length}-month dataset` : 'dataset';
    handleSaveData(
      result.referrals,
      result.payers,
      newMeta,
      `Imported ${monthCountLabel} from ${result.fileName} (${result.referrals.length} monthly ${
        result.referrals.length === 1 ? 'row' : 'rows'
      }, ${result.payers.length} payer ${
        result.payers.length === 1 ? 'category' : 'categories'
      }) and saved to device.`
    );
  };

  // Add a new month manually
  const handleAddMonth = (newRecord: MonthlyReferralRecord) => {
    const updated = [...data, newRecord];
    setData(updated);
    setHasUnsavedChanges(true);
    setPreProjectionData(null);
    handleSaveData(updated);
  };

  // Update specific month from ledger inline edit or entry lab
  const handleUpdateMonthData = (
    month: string,
    updatedRecord: Partial<MonthlyReferralRecord>
  ) => {
    const updated = data.map((d) => (d.month === month ? { ...d, ...updatedRecord } : d));
    setData(updated);
    setHasUnsavedChanges(true);
    setPreProjectionData(null);
    setProjectionActive(false);
    handleSaveData(updated);
  };

  // Delete a month row
  const handleDeleteMonth = (month: string) => {
    const updated = data.filter((d) => d.month !== month);
    setData(updated);
    setHasUnsavedChanges(true);
    setPreProjectionData(null);
    handleSaveData(updated);
  };

  // Quick simulation toggle for pending months only (scales dynamically from last completed month)
  const handleToggleProjection = () => {
    if (projectionActive) {
      if (preProjectionData) {
        setData(preProjectionData);
        setPreProjectionData(null);
      }
      setProjectionActive(false);
      setHasUnsavedChanges(false);
      return;
    }

    const completed = data.filter((d) => !d.isPending);
    const pending = data.filter((d) => d.isPending);
    if (completed.length === 0 || pending.length === 0) return;

    const lastCompleted = completed[completed.length - 1];
    setPreProjectionData(data);

    let pendingIdx = 0;
    const simulated = data.map((d) => {
      if (!d.isPending) return d;
      pendingIdx += 1;
      const mult = 1 + 0.08 * pendingIdx;
      const scale = (v: number | null) => (v !== null ? Math.round(v * mult) : null);
      return {
        ...d,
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

    setData(simulated);
    setProjectionActive(true);
    setHasUnsavedChanges(true);
  };

  const handleApplyForecast = (updatedData: MonthlyReferralRecord[]) => {
    if (!preProjectionData) {
      setPreProjectionData(data);
    }
    setData(updatedData);
    setHasUnsavedChanges(true);
    setProjectionActive(true);
  };

  const handleResetToNil = () => {
    setData([]);
    setPayers([]);
    setDatasetMeta({ ...EMPTY_DATASET_META });
    setPreProjectionData(null);
    resetDashboardDataStorage();
    setHasUnsavedChanges(false);
    setIsSaved(false);
    setLastSavedTime(null);
    setProjectionActive(false);
    showToast('Dashboard cleared to nil. Upload an Excel file anytime to load trends.', 4000);
  };

  const handleSelectAspect = (id: string) => {
    setSelectedAspectId(id);
    setActiveTab('trends');
    window.scrollTo({ top: 380, behavior: 'smooth' });
  };

  // Dynamic Header subtitle — strictly reflects the actual IP referral month count and range
  const headerSubtitle = useMemo(() => {
    if (!metrics.hasAnyData) {
      if (payers.length > 0 && payerMonths.length > 0) {
        return `${payerMonths.length}-Month Payer Review: ${payerMonths[0]}${
          payerMonths.length > 1 ? ` – ${payerMonths[payerMonths.length - 1]}` : ''
        }`;
      }
      return 'Awaiting Excel Upload • All Metrics Set to Nil';
    }

    const activeCount =
      metrics.completedMonthsCount > 0 ? metrics.completedMonthsCount : metrics.totalMonthsCount;
    const monthWord = activeCount === 1 ? 'Month' : 'Months';
    const rangeText =
      metrics.completedMonthsCount > 0 && metrics.firstMonthLabel && metrics.lastMonthLabel
        ? metrics.firstMonthLabel === metrics.lastMonthLabel
          ? metrics.firstMonthLabel
          : `${metrics.firstMonthLabel} – ${metrics.lastMonthLabel}`
        : metrics.periodRangeLabel;

    return `${activeCount}-${monthWord} Operational Review: ${rangeText}`;
  }, [metrics, payers.length, payerMonths]);

  const handleDownloadHtml = async () => {
    try {
      await downloadStandaloneHtml({
        data,
        payers,
        meta: datasetMeta,
        lastSaved: lastSavedTime,
      });
      showToast(
        data.length > 0 || payers.length > 0
          ? 'Downloaded standalone HTML file with your current data included.'
          : 'Downloaded standalone HTML file. Open it in any browser and upload Excel anytime.',
        5000
      );
    } catch (err) {
      console.error('Failed to download standalone HTML:', err);
      showToast('Could not download the HTML file right now. Please try again.', 4000);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 selection:bg-sky-500 selection:text-white ${
        isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Hospital Top Navigation Header */}
      <Header
        onOpenPdf={() => setIsPdfModalOpen(true)}
        onOpenUpload={() => setIsUploadModalOpen(true)}
        onDownloadHtml={handleDownloadHtml}
        onSaveData={() => handleSaveData()}
        isSaved={isSaved}
        hasUnsavedChanges={hasUnsavedChanges}
        lastSavedTime={lastSavedTime}
        projectionActive={projectionActive}
        onToggleProjection={handleToggleProjection}
        isDarkMode={isDarkMode}
        onToggleTheme={handleToggleTheme}
        subtitleText={headerSubtitle}
        totalMonthsCount={metrics.totalMonthsCount}
        pendingMonthsCount={metrics.pendingMonthsCount}
        uploadedFileName={datasetMeta.fileName}
      />

      {/* Save / Import Success Alert Banner */}
      {saveSuccessMessage && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold shadow-md flex items-center justify-between">
          <div className="w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-200 flex-shrink-0" />
              <span>{saveSuccessMessage}</span>
            </span>
            <button
              onClick={() => setSaveSuccessMessage(null)}
              className="text-emerald-100 hover:text-white font-bold ml-4"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Body */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Context Breadcrumb & Storage Status Info */}
        <div
          className={`border rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2 transition-colors duration-200 ${
            isDarkMode
              ? 'bg-slate-900/60 border-slate-800/80 text-slate-400'
              : 'bg-white border-slate-200 text-slate-600 shadow-xs'
          }`}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            <Hospital className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0" />
            <span
              className={`font-bold ${
                isDarkMode ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              Clinical Referral Model:
            </span>
            <span className="font-medium">BMCA Alappuzha Health Park (OP Screening)</span>
            <ChevronRight
              className={`w-3.5 h-3.5 ${
                isDarkMode ? 'text-slate-600' : 'text-slate-400'
              }`}
            />
            <span className="text-teal-700 dark:text-teal-300 font-bold">
              Believers Church Medical College Hospital Thiruvalla (Inpatient Admissions &amp; Surgeries)
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span
              className={`text-[11px] font-semibold ${
                metrics.hasAnyData || payers.length > 0
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-400'
              }`}
            >
              {metrics.hasAnyData
                ? `Loaded: ${metrics.periodRangeLabel}`
                : payers.length > 0
                ? `Loaded: ${payers.length} Payer Categories`
                : 'Nil — Awaiting Excel Upload'}
            </span>

            {lastSavedTime && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Device Saved: {lastSavedTime}
              </span>
            )}

            {(isSaved || data.length > 0 || payers.length > 0) && (
              <button
                onClick={handleResetToNil}
                className="text-[11px] text-slate-400 hover:text-rose-500 transition flex items-center gap-1 underline"
                title="Clear all saved data back to nil"
              >
                <RotateCcw className="w-3 h-3" />
                Reset to Nil
              </button>
            )}
          </div>
        </div>

        {/* High-Level Executive Performance Cards */}
        <KeyMetrics
          metrics={metrics}
          projectionActive={projectionActive}
          onActivateProjection={handleToggleProjection}
          onSelectAspect={handleSelectAspect}
          onOpenUpload={() => setIsUploadModalOpen(true)}
          uploadedFileName={datasetMeta.fileName}
          isDarkMode={isDarkMode}
        />

        {/* Main Tabbed Navigation */}
        <div
          className={`border-b flex items-center justify-between gap-4 overflow-x-auto no-scrollbar pt-2 ${
            isDarkMode ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <nav className="flex space-x-2 sm:space-x-3 text-xs sm:text-sm font-bold">
            <button
              onClick={() => setActiveTab('trends')}
              className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeTab === 'trends'
                  ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Aspect Trend Analysis</span>
              {data.length > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold border ${
                    isDarkMode
                      ? 'bg-sky-950 text-sky-300 border-sky-800'
                      : 'bg-sky-100 text-sky-800 border-sky-200'
                  }`}
                >
                  {data.length} Mo
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('payers')}
              className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeTab === 'payers'
                  ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Payer Category &amp; Insurance Mix</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold border ${
                  isDarkMode
                    ? 'bg-sky-950 text-sky-300 border-sky-800'
                    : 'bg-sky-100 text-sky-800 border-sky-200'
                }`}
              >
                {payers.length} {payers.length === 1 ? 'Payer' : 'Payers'}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('ledger')}
              className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeTab === 'ledger'
                  ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <TableIcon className="w-4 h-4" />
              <span>
                {data.length > 0 ? `${data.length}-Month Master Ledger` : 'Master Financial Ledger'}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('forecast')}
              className={`pb-3 px-3 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeTab === 'forecast'
                  ? 'border-amber-500 text-amber-600 dark:text-amber-300'
                  : isDarkMode
                  ? 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Month Data Entry &amp; Save Lab</span>
              {projectionActive && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold">
                  Simulated
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Tab Contents */}
        {activeTab === 'trends' && (
          <AspectTrends
            data={data}
            selectedAspectId={selectedAspectId}
            onSelectAspect={setSelectedAspectId}
            projectionActive={projectionActive}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'payers' && (
          <PayerAnalysis
            payers={payers}
            months={payerMonths}
            projectionActive={projectionActive}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'ledger' && (
          <ComparisonMatrix
            data={data}
            onOpenSimulator={() => setActiveTab('forecast')}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            onAddMonth={handleAddMonth}
            onUpdateMonthData={handleUpdateMonthData}
            onDeleteMonth={handleDeleteMonth}
            onSaveData={() => handleSaveData()}
            isSaved={isSaved}
            hasUnsavedChanges={hasUnsavedChanges}
            projectionActive={projectionActive}
            isDarkMode={isDarkMode}
          />
        )}

        {activeTab === 'forecast' && (
          <ForecastSimulator
            currentData={data}
            onApplyForecast={handleApplyForecast}
            onAddMonth={handleAddMonth}
            onUpdateMonthData={handleUpdateMonthData}
            onDeleteMonth={handleDeleteMonth}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            onResetToBlank={handleResetToNil}
            onSaveData={() => handleSaveData()}
            isSaved={isSaved}
            hasUnsavedChanges={hasUnsavedChanges}
            projectionActive={projectionActive}
            isDarkMode={isDarkMode}
          />
        )}
      </main>

      {/* Hospital Footer */}
      <footer
        className={`mt-auto border-t py-6 text-xs transition-colors duration-200 ${
          isDarkMode
            ? 'border-slate-900 bg-slate-950 text-slate-500'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-800'
              }`}
            >
              Believers Church Medical College Hospital (BCMCH)
            </span>
            <span>• Thiruvalla &amp; Alappuzha Health Park Branch</span>
          </div>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="text-indigo-600 dark:text-indigo-400 transition font-bold flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel</span>
            </button>
            {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
              <>
                <span>•</span>
                <button
                  onClick={handleDownloadHtml}
                  className="text-indigo-600 dark:text-indigo-400 transition font-bold flex items-center gap-1.5"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Download HTML</span>
                </button>
              </>
            )}
            <span>•</span>
            <button
              onClick={() => handleSaveData()}
              className="text-emerald-600 dark:text-emerald-400 transition font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save to Device</span>
            </button>
            <span>•</span>
            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition underline underline-offset-4 font-semibold"
            >
              Audit Document Log
            </button>
            <span>•</span>
            <button
              onClick={handleToggleTheme}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition font-bold"
            >
              {isDarkMode ? 'Day Mode ☀️' : 'Night Mode 🌙'}
            </button>
          </div>
        </div>
      </footer>

      {/* Excel Upload Modal */}
      <ExcelUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onImport={handleImportExcel}
        isDarkMode={isDarkMode}
      />

      {/* Source PDF & Active Dataset Modal */}
      <SourceDocumentModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        isDarkMode={isDarkMode}
        data={data}
        payers={payers}
        meta={datasetMeta}
        onOpenUpload={() => setIsUploadModalOpen(true)}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
