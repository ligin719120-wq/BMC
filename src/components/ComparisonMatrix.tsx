import { useState } from 'react';
import {
  MonthlyReferralRecord,
  formatINR,
  formatNumber,
} from '../data/referralData';
import { normalizeMonth } from '../utils/excelParser';
import {
  Save,
  Check,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  ArrowUpDown,
  Edit3,
  X,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';

interface ComparisonMatrixProps {
  data: MonthlyReferralRecord[];
  onOpenSimulator: () => void;
  onOpenUpload: () => void;
  onAddMonth: (record: MonthlyReferralRecord) => void;
  onUpdateMonthData: (month: string, updatedRecord: Partial<MonthlyReferralRecord>) => void;
  onDeleteMonth: (month: string) => void;
  onSaveData: () => void;
  isSaved: boolean;
  hasUnsavedChanges: boolean;
  projectionActive: boolean;
  isDarkMode: boolean;
}

export function ComparisonMatrix({
  data,
  onOpenSimulator,
  onOpenUpload,
  onAddMonth,
  onUpdateMonthData,
  onDeleteMonth,
  onSaveData,
  isSaved,
  hasUnsavedChanges,
  projectionActive,
  isDarkMode,
}: ComparisonMatrixProps) {
  const [showPerPatient, setShowPerPatient] = useState(false);
  const [editingMonth, setEditingMonth] = useState<MonthlyReferralRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMonthInput, setNewMonthInput] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  // Edit form state
  const [editPatients, setEditPatients] = useState<number | ''>('');
  const [editPharmacy, setEditPharmacy] = useState<number | ''>('');
  const [editLab, setEditLab] = useState<number | ''>('');
  const [editRadiology, setEditRadiology] = useState<number | ''>('');
  const [editServices, setEditServices] = useState<number | ''>('');
  const [editInvoice, setEditInvoice] = useState<number | ''>('');
  const [editDiscount, setEditDiscount] = useState<number | ''>('');
  const [editNetIncome, setEditNetIncome] = useState<number | ''>('');

  const handleOpenEdit = (row: MonthlyReferralRecord) => {
    setEditingMonth(row);
    setEditPatients(row.patients ?? '');
    setEditPharmacy(row.pharmacy ?? '');
    setEditLab(row.lab ?? '');
    setEditRadiology(row.radiology ?? '');
    setEditServices(row.services ?? '');
    setEditInvoice(row.invoice ?? '');
    setEditDiscount(row.discount ?? '');
    setEditNetIncome(row.netIncome ?? '');
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMonth) return;

    const patientsNum = editPatients === '' ? null : Number(editPatients);
    const pharmacyNum = editPharmacy === '' ? null : Number(editPharmacy);
    const labNum = editLab === '' ? null : Number(editLab);
    const radiologyNum = editRadiology === '' ? null : Number(editRadiology);
    const servicesNum = editServices === '' ? null : Number(editServices);
    const invoiceNum = editInvoice === '' ? null : Number(editInvoice);
    const discountNum = editDiscount === '' ? null : Number(editDiscount);
    const netIncomeNum = editNetIncome === '' ? null : Number(editNetIncome);

    const allNull =
      patientsNum === null &&
      pharmacyNum === null &&
      labNum === null &&
      radiologyNum === null &&
      servicesNum === null &&
      invoiceNum === null &&
      discountNum === null &&
      netIncomeNum === null;

    onUpdateMonthData(editingMonth.month, {
      patients: patientsNum,
      pharmacy: pharmacyNum,
      lab: labNum,
      radiology: radiologyNum,
      services: servicesNum,
      invoice: invoiceNum,
      discount: discountNum,
      netIncome: netIncomeNum,
      isPending: allNull,
    });

    setEditingMonth(null);
  };

  const handleCreateMonth = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMonthInput.trim();
    if (!trimmed) {
      setAddError('Please enter a month name (e.g., Sep-26 or October 2026).');
      return;
    }
    const normalized = normalizeMonth(trimmed);
    const monthKey = normalized ? normalized.month : trimmed;
    const monthLabel = normalized ? normalized.monthLabel : trimmed;

    if (data.some((d) => d.month.toLowerCase() === monthKey.toLowerCase())) {
      setAddError(`"${monthKey}" already exists in the ledger.`);
      return;
    }

    const newRecord: MonthlyReferralRecord = {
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
    };

    onAddMonth(newRecord);
    setNewMonthInput('');
    setAddError(null);
    setShowAddModal(false);
    handleOpenEdit(newRecord);
  };

  // Calculations
  const verifiedRows = data.filter((d) => !d.isPending);
  const totalPatients = verifiedRows.reduce((acc, r) => acc + (r.patients || 0), 0);
  const totalPharmacy = verifiedRows.reduce((acc, r) => acc + (r.pharmacy || 0), 0);
  const totalLab = verifiedRows.reduce((acc, r) => acc + (r.lab || 0), 0);
  const totalRadiology = verifiedRows.reduce((acc, r) => acc + (r.radiology || 0), 0);
  const totalServices = verifiedRows.reduce((acc, r) => acc + (r.services || 0), 0);
  const totalInvoice = verifiedRows.reduce((acc, r) => acc + (r.invoice || 0), 0);
  const totalDiscount = verifiedRows.reduce((acc, r) => acc + (r.discount || 0), 0);
  const totalNet = verifiedRows.reduce((acc, r) => acc + (r.netIncome || 0), 0);

  return (
    <div
      className={`rounded-2xl border overflow-hidden shadow-sm space-y-0 transition-colors duration-200 ${
        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      {/* Table Header */}
      <div
        className={`p-4 sm:p-5 border-b flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
          isDarkMode ? 'border-slate-800' : 'border-slate-100'
        }`}
      >
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3
              className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              <Layers className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              BMCA Inpatient Referrals —{' '}
              {data.length > 0
                ? `${data.length}-Month Master Financial Ledger`
                : 'Master Financial Ledger (Nil)'}
            </h3>
            <span
              className={`text-xs px-2 py-0.5 rounded font-bold border ${
                isDarkMode
                  ? 'bg-sky-950 text-sky-300 border-sky-800'
                  : 'bg-sky-50 text-sky-800 border-sky-200'
              }`}
            >
              Alappuzha → Thiruvalla
            </span>
          </div>
          <p
            className={`text-xs mt-1 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Complete financial breakdown by department, gross hospital billing, concessions, and realized net revenue.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onOpenUpload}
            className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Excel</span>
          </button>

          <button
            onClick={() => {
              setAddError(null);
              setNewMonthInput('');
              setShowAddModal(true);
            }}
            className={`text-xs px-3 py-1.5 rounded-lg border font-bold transition flex items-center gap-1.5 ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
                : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Month</span>
          </button>

          <button
            onClick={() => setShowPerPatient(!showPerPatient)}
            className={`text-xs px-3 py-1.5 rounded-lg border font-bold transition flex items-center gap-1.5 ${
              showPerPatient
                ? isDarkMode
                  ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                  : 'bg-teal-100 text-teal-900 border-teal-300'
                : isDarkMode
                ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{showPerPatient ? 'Showing Per Patient (₹/Pt)' : 'Toggle Per Patient View'}</span>
          </button>

          {/* Save Button */}
          <button
            onClick={onSaveData}
            className={`text-xs px-3.5 py-1.5 rounded-lg border font-bold transition flex items-center gap-1.5 shadow-sm ${
              hasUnsavedChanges
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 animate-pulse'
                : isSaved
                ? isDarkMode
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
            }`}
            title="Save all changes so when you close and reopen the app, the data stays"
          >
            {isSaved && !hasUnsavedChanges ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5 text-emerald-500" />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr
              className={`border-b uppercase tracking-wider font-bold ${
                isDarkMode
                  ? 'bg-slate-950/80 border-slate-800 text-slate-400'
                  : 'bg-sky-50/70 border-slate-200 text-slate-700'
              }`}
            >
              <th
                className={`py-3.5 px-4 sticky left-0 z-10 ${
                  isDarkMode ? 'bg-slate-950/95' : 'bg-sky-50'
                }`}
              >
                Month
              </th>
              <th className="py-3.5 px-3 text-center">Status</th>
              <th className="py-3.5 px-3 text-center">No. Patient</th>
              <th className="py-3.5 px-3 text-right">Pharmacy</th>
              <th className="py-3.5 px-3 text-right">Lab</th>
              <th className="py-3.5 px-3 text-right">Radiology</th>
              <th className="py-3.5 px-3 text-right">Services</th>
              <th
                className={`py-3.5 px-3 text-right font-extrabold ${
                  isDarkMode
                    ? 'text-slate-200 bg-slate-900/50'
                    : 'text-slate-900 bg-sky-50/30'
                }`}
              >
                Gross Invoice
              </th>
              <th className="py-3.5 px-3 text-right text-rose-600 dark:text-rose-400">
                Discount
              </th>
              <th
                className={`py-3.5 px-4 text-right font-extrabold ${
                  isDarkMode
                    ? 'text-emerald-400 bg-slate-900/70'
                    : 'text-emerald-800 bg-emerald-50/50'
                }`}
              >
                Net Income
              </th>
              <th className="py-3.5 px-3 text-right">Disc %</th>
              <th className="py-3.5 px-3 text-right">Realization/Pt</th>
              <th className="py-3.5 px-3 text-center">Action</th>
            </tr>
          </thead>

          <tbody
            className={`divide-y ${
              isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'
            }`}
          >
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={13}
                  className={`py-12 px-4 text-center ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <p className={`text-sm font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    No Monthly Records in Ledger (Nil)
                  </p>
                  <p className="text-xs mt-1 max-w-md mx-auto">
                    Upload an Excel file to populate all monthly referral trends automatically, or click &quot;Add Month&quot; to enter rows manually.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
                    <button
                      onClick={onOpenUpload}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Excel File</span>
                    </button>
                    <button
                      onClick={() => {
                        setAddError(null);
                        setNewMonthInput('');
                        setShowAddModal(true);
                      }}
                      className={`px-4 py-2 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                        isDarkMode
                          ? 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
                          : 'bg-white hover:bg-sky-50 text-sky-800 border-sky-200'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Month</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, idx) => {
                const pts = row.patients ?? 0;
                const isPending = row.isPending;

                const displayPharmacy =
                  showPerPatient && pts > 0 && row.pharmacy !== null
                    ? formatINR(Math.round(row.pharmacy / pts))
                    : formatINR(row.pharmacy);

                const displayLab =
                  showPerPatient && pts > 0 && row.lab !== null
                    ? formatINR(Math.round(row.lab / pts))
                    : formatINR(row.lab);

                const displayRadiology =
                  showPerPatient && pts > 0 && row.radiology !== null
                    ? formatINR(Math.round(row.radiology / pts))
                    : formatINR(row.radiology);

                const displayServices =
                  showPerPatient && pts > 0 && row.services !== null
                    ? formatINR(Math.round(row.services / pts))
                    : formatINR(row.services);

                const discountRate =
                  row.invoice && row.invoice > 0 && row.discount !== null
                    ? `${((row.discount / row.invoice) * 100).toFixed(1)}%`
                    : '—';

                const realizationPerPt =
                  pts > 0 && row.netIncome !== null
                    ? formatINR(Math.round(row.netIncome / pts))
                    : '—';

                return (
                  <tr
                    key={row.month}
                    className={`transition-colors ${
                      isPending
                        ? isDarkMode
                          ? 'bg-amber-950/15 hover:bg-amber-950/25 border-l-4 border-l-amber-500'
                          : 'bg-amber-50/60 hover:bg-amber-50/90 border-l-4 border-l-amber-500'
                        : isDarkMode
                        ? idx % 2 === 0
                          ? 'bg-slate-900/40 hover:bg-slate-800/40'
                          : 'bg-slate-900/80 hover:bg-slate-800/40'
                        : idx % 2 === 0
                        ? 'bg-white hover:bg-sky-50/40'
                        : 'bg-slate-50/50 hover:bg-sky-50/40'
                    }`}
                  >
                    {/* Month */}
                    <td
                      className={`py-3.5 px-4 font-extrabold sticky left-0 z-10 flex items-center gap-2 whitespace-nowrap ${
                        isDarkMode
                          ? 'bg-slate-900/95 text-white'
                          : 'bg-white text-slate-900'
                      }`}
                    >
                      <span>{row.month}</span>
                      <span
                        className={`text-[11px] font-normal ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        ({row.monthLabel.split(' ')[0]})
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3 text-center">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <Clock className="w-3 h-3" />
                          {projectionActive ? 'Forecast' : 'Pending'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                    </td>

                    {/* Patients */}
                    <td className="py-3.5 px-3 text-center font-extrabold font-mono text-sm text-sky-600 dark:text-sky-400">
                      {row.patients !== null ? formatNumber(row.patients) : '—'}
                    </td>

                    {/* Pharmacy */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isPending && row.pharmacy === null ? '—' : displayPharmacy}
                    </td>

                    {/* Lab */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isPending && row.lab === null ? '—' : displayLab}
                    </td>

                    {/* Radiology */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isPending && row.radiology === null ? '—' : displayRadiology}
                    </td>

                    {/* Services */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isPending && row.services === null ? '—' : displayServices}
                    </td>

                    {/* Gross Invoice */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono font-bold ${
                        isDarkMode
                          ? 'text-white bg-slate-900/50'
                          : 'text-slate-900 bg-sky-50/30'
                      }`}
                    >
                      {isPending && row.invoice === null
                        ? '—'
                        : showPerPatient && pts > 0 && row.invoice !== null
                        ? formatINR(Math.round(row.invoice / pts))
                        : formatINR(row.invoice)}
                    </td>

                    {/* Discount */}
                    <td className="py-3.5 px-3 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                      {isPending && row.discount === null
                        ? '—'
                        : showPerPatient && pts > 0 && row.discount !== null
                        ? `-${formatINR(Math.round(row.discount / pts))}`
                        : row.discount !== null
                        ? `-${formatINR(row.discount)}`
                        : '—'}
                    </td>

                    {/* Net Income */}
                    <td
                      className={`py-3.5 px-4 text-right font-mono font-extrabold text-sm ${
                        isDarkMode
                          ? 'text-emerald-400 bg-slate-900/70'
                          : 'text-emerald-800 bg-emerald-50/50'
                      }`}
                    >
                      {isPending && row.netIncome === null
                        ? '—'
                        : showPerPatient && pts > 0 && row.netIncome !== null
                        ? formatINR(Math.round(row.netIncome / pts))
                        : formatINR(row.netIncome)}
                    </td>

                    {/* Discount Rate */}
                    <td
                      className={`py-3.5 px-3 text-right font-mono ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {discountRate}
                    </td>

                    {/* Realization per pt */}
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-teal-700 dark:text-teal-300">
                      {realizationPerPt}
                    </td>

                    {/* Action: Quick Edit / Fill / Delete */}
                    <td className="py-3.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(row)}
                          className={`p-1.5 rounded-lg border text-xs font-semibold transition flex items-center gap-1 ${
                            isPending
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                              : isDarkMode
                              ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                          title={`Edit or Fill data for ${row.month}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{isPending ? 'Fill' : 'Edit'}</span>
                        </button>
                        <button
                          onClick={() => onDeleteMonth(row.month)}
                          className={`p-1.5 rounded-lg border text-xs transition ${
                            isDarkMode
                              ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-rose-400 hover:border-rose-500/40'
                              : 'bg-white text-slate-400 border-slate-200 hover:text-rose-600 hover:border-rose-300'
                          }`}
                          title={`Remove ${row.month}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}

            {/* Total Row */}
            {data.length > 0 && (
              <tr
                className={`font-bold border-t-2 ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-slate-100'
                    : 'bg-slate-100 border-slate-300 text-slate-900'
                }`}
              >
                <td
                  className={`py-4 px-4 sticky left-0 z-10 uppercase tracking-wide font-extrabold ${
                    isDarkMode
                      ? 'bg-slate-950 text-sky-400'
                      : 'bg-slate-100 text-sky-700'
                  }`}
                >
                  Overall Ledger Total
                </td>
                <td className="py-4 px-3 text-center">
                  <span
                    className={`text-[11px] ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {verifiedRows.length} Filled {verifiedRows.length === 1 ? 'Month' : 'Months'}
                  </span>
                </td>
                <td className="py-4 px-3 text-center font-mono text-base font-extrabold text-sky-600 dark:text-sky-400">
                  {formatNumber(totalPatients)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {formatINR(totalPharmacy)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {formatINR(totalLab)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {formatINR(totalRadiology)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {formatINR(totalServices)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono text-base font-extrabold ${
                    isDarkMode
                      ? 'text-white bg-slate-900/60'
                      : 'text-slate-900 bg-sky-50/40'
                  }`}
                >
                  {formatINR(totalInvoice)}
                </td>
                <td className="py-4 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
                  {totalDiscount > 0 ? `-${formatINR(totalDiscount)}` : formatINR(0)}
                </td>
                <td
                  className={`py-4 px-4 text-right font-mono text-base font-extrabold ${
                    isDarkMode
                      ? 'text-emerald-400 bg-slate-900/80'
                      : 'text-emerald-800 bg-emerald-50/70'
                  }`}
                >
                  {formatINR(totalNet)}
                </td>
                <td
                  className={`py-4 px-3 text-right font-mono ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {totalInvoice > 0 ? `${((totalDiscount / totalInvoice) * 100).toFixed(1)}%` : '0.0%'}
                </td>
                <td className="py-4 px-3 text-right font-mono font-bold text-teal-700 dark:text-teal-300">
                  {totalPatients > 0 ? formatINR(Math.round(totalNet / totalPatients)) : '—'}
                </td>
                <td className="py-4 px-3 text-center text-slate-400">—</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Audit Reconciliation Notice */}
      <div
        className={`p-4 border-t flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs ${
          isDarkMode
            ? 'bg-slate-950/70 border-slate-800 text-slate-400'
            : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}
      >
        <div className="flex items-start gap-2 max-w-4xl">
          <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <span
              className={`font-bold ${
                isDarkMode ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              Permanent Device Storage Active:
            </span>{' '}
            {data.length > 0
              ? `Currently tracking ${data.length} ${data.length === 1 ? 'month' : 'months'} (${verifiedRows.length} filled). `
              : 'Currently nil (0 months). '}
            Any uploaded Excel file or manual edits stay saved even after you close and reopen the app.
          </div>
        </div>

        <button
          onClick={onOpenSimulator}
          className={`flex-shrink-0 px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
            isDarkMode
              ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/30'
              : 'bg-white hover:bg-amber-50 text-amber-900 border-amber-300 shadow-xs'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Open Data Entry Lab</span>
        </button>
      </div>

      {/* Add Month Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h4 className="text-base font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-500" />
                Add New Month
              </h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateMonth} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                  Month &amp; Year
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newMonthInput}
                  onChange={(e) => {
                    setNewMonthInput(e.target.value);
                    setAddError(null);
                  }}
                  placeholder="e.g. Mar-26 or April 2026"
                  className={`w-full rounded-lg px-3 py-2 border focus:outline-none focus:border-sky-500 ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
                {addError && <p className="text-rose-500 mt-1 text-[11px]">{addError}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold"
                >
                  Add &amp; Enter Figures
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inline Month Edit / Fill Dialog */}
      {editingMonth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 sm:p-6 shadow-2xl transition-all ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h4 className="text-base font-bold flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-sky-500" />
                  Fill / Edit {editingMonth.month} ({editingMonth.monthLabel})
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Enter inpatient referral figures. Leave blank for pending/nil.
                </p>
              </div>
              <button
                onClick={() => setEditingMonth(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    No. of Patients
                  </label>
                  <input
                    type="number"
                    value={editPatients}
                    onChange={(e) => setEditPatients(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="0"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Pharmacy (₹)
                  </label>
                  <input
                    type="number"
                    value={editPharmacy}
                    onChange={(e) => setEditPharmacy(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Lab Diagnostics (₹)
                  </label>
                  <input
                    type="number"
                    value={editLab}
                    onChange={(e) => setEditLab(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Radiology &amp; Imaging (₹)
                  </label>
                  <input
                    type="number"
                    value={editRadiology}
                    onChange={(e) => setEditRadiology(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Hospital Services (₹)
                  </label>
                  <input
                    type="number"
                    value={editServices}
                    onChange={(e) => setEditServices(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Gross Invoice (₹)
                  </label>
                  <input
                    type="number"
                    value={editInvoice}
                    onChange={(e) => setEditInvoice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Discounts (₹)
                  </label>
                  <input
                    type="number"
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-rose-300'
                        : 'bg-slate-50 border-slate-300 text-rose-600'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-400">
                    Net Income (₹)
                  </label>
                  <input
                    type="number"
                    value={editNetIncome}
                    onChange={(e) => setEditNetIncome(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount"
                    className={`w-full rounded-lg px-2.5 py-1.5 font-mono font-bold border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-700 text-emerald-400'
                        : 'bg-slate-50 border-slate-300 text-emerald-700'
                    }`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingMonth(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Update &amp; Save Month</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
