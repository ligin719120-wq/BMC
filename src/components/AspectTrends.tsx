import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Users,
  Pill,
  FlaskConical,
  Scan,
  Stethoscope,
  Receipt,
  Tag,
  Wallet,
  PieChart as PieIcon,
  Calculator,
  Info,
  ArrowUpRight,
  Sparkles,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import {
  MonthlyReferralRecord,
  ASPECTS,
  formatINR,
  formatNumber,
} from '../data/referralData';

interface AspectTrendsProps {
  data: MonthlyReferralRecord[];
  selectedAspectId: string;
  onSelectAspect: (id: string) => void;
  projectionActive: boolean;
  onOpenUpload: () => void;
  isDarkMode: boolean;
}

export function AspectTrends({
  data,
  selectedAspectId,
  onSelectAspect,
  projectionActive,
  onOpenUpload,
  isDarkMode,
}: AspectTrendsProps) {
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [showDepartmentComparison, setShowDepartmentComparison] = useState(false);

  const currentAspect = ASPECTS.find((a) => a.id === selectedAspectId) || ASPECTS[0];

  const getAspectIcon = (id: string) => {
    switch (id) {
      case 'patients':
        return Users;
      case 'pharmacy':
        return Pill;
      case 'lab':
        return FlaskConical;
      case 'radiology':
        return Scan;
      case 'services':
        return Stethoscope;
      case 'invoice':
        return Receipt;
      case 'discount':
        return Tag;
      case 'netIncome':
        return Wallet;
      default:
        return Users;
    }
  };

  // Prepare chart dataset
  const chartData = data.map((d) => {
    const val = d[currentAspect.field as keyof MonthlyReferralRecord] as number | null;
    const perPatient = d.patients && d.patients > 0 && val !== null ? Math.round(val / d.patients) : null;

    return {
      month: d.month,
      monthLabel: d.monthLabel,
      isPending: d.isPending,
      value: val,
      perPatient,
      pharmacy: d.pharmacy,
      lab: d.lab,
      radiology: d.radiology,
      services: d.services,
      gross: d.invoice,
      net: d.netIncome,
      discount: d.discount,
      patients: d.patients,
    };
  });

  // Dynamic calculations across finalized months
  const finalized = chartData.filter((d) => !d.isPending && d.value !== null);
  const pendingMonths = chartData.filter((d) => d.isPending);
  const firstItem = finalized[0] ?? null;
  const lastItem = finalized.length > 0 ? finalized[finalized.length - 1] : null;
  const firstVal = firstItem?.value ?? 0;
  const lastVal = lastItem?.value ?? 0;
  const firstLabel = firstItem?.month ?? '—';
  const lastLabel = lastItem?.month ?? '—';

  const totalFinalized = finalized.reduce((acc, curr) => acc + (curr.value || 0), 0);
  const avgMonthly = finalized.length > 0 ? Math.round(totalFinalized / finalized.length) : 0;
  const overallChange =
    finalized.length >= 2 && firstVal > 0
      ? Math.round(((lastVal - firstVal) / firstVal) * 100)
      : 0;

  let peakItem: (typeof finalized)[number] | null = null;
  for (const item of finalized) {
    if (item.value !== null && (!peakItem || item.value > (peakItem.value ?? -Infinity))) {
      peakItem = item;
    }
  }

  // Cutoff reference line only when there are pending months following a completed month
  let cutoffMonth: string | null = null;
  if (pendingMonths.length > 0) {
    const firstPendingIdx = chartData.findIndex((d) => d.isPending);
    if (firstPendingIdx > 0) {
      cutoffMonth = chartData[firstPendingIdx - 1].month;
    }
  }

  const formatMetricVal = (v: number | null | undefined, inLakhs = false) => {
    if (v === null || v === undefined) return '—';
    return currentAspect.unit === 'currency'
      ? formatINR(v, inLakhs ? { inLakhs: true } : undefined)
      : formatNumber(v);
  };

  // Discount rate comparison for discount aspect insight
  const firstDiscountRate =
    firstItem?.gross && firstItem.gross > 0 && firstItem.discount !== null
      ? ((firstItem.discount / firstItem.gross) * 100).toFixed(1)
      : null;
  const lastDiscountRate =
    lastItem?.gross && lastItem.gross > 0 && lastItem.discount !== null
      ? ((lastItem.discount / lastItem.gross) * 100).toFixed(1)
      : null;

  // Responsive grid columns for monthly progression strip
  const matrixGridCols =
    data.length <= 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : data.length <= 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : data.length <= 6
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-8';

  // Custom Recharts Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const row = chartData.find((d) => d.month === label);
      if (row?.isPending && !projectionActive) {
        return (
          <div
            className={`p-3.5 rounded-xl shadow-xl text-xs backdrop-blur-md border ${
              isDarkMode
                ? 'bg-slate-900/95 border-amber-500/40 text-slate-200'
                : 'bg-white/95 border-amber-300 text-slate-800 shadow-slate-200'
            }`}
          >
            <p className="font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
              <span>{row.monthLabel}</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-[10px] text-amber-800 dark:text-amber-200 font-bold">
                PENDING SUBMISSION
              </span>
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Data not yet filled for this month.
            </p>
            <p className="text-amber-600 dark:text-amber-400/90 mt-1 text-[11px]">
              Tip: Click &quot;Simulate Pending&quot; or edit in the Master Ledger.
            </p>
          </div>
        );
      }

      return (
        <div
          className={`p-3.5 rounded-xl shadow-2xl text-xs backdrop-blur-md min-w-[200px] border ${
            isDarkMode
              ? 'bg-slate-900/95 border-slate-700/80 text-slate-200'
              : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-200'
          }`}
        >
          <div
            className={`flex items-center justify-between pb-2 border-b ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <span className="font-bold text-sm text-slate-900 dark:text-white">
              {row?.monthLabel || label}
            </span>
            {row?.isPending ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold border border-amber-500/30">
                PROJECTED
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                VERIFIED
              </span>
            )}
          </div>

          <div className="mt-2 space-y-1.5">
            {payload.map((entry: any, index: number) => {
              const isCurrency =
                (showDepartmentComparison || currentAspect.unit === 'currency') &&
                !String(entry.name).toLowerCase().includes('patient');
              const displayVal = isCurrency
                ? formatINR(entry.value)
                : formatNumber(entry.value);

              return (
                <div key={`item-${index}`} className="flex items-center justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: entry.color }}
                    />
                    {entry.name}:
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {displayVal}
                  </span>
                </div>
              );
            })}

            {!showDepartmentComparison && row?.patients && currentAspect.unit === 'currency' && (
              <div
                className={`pt-2 border-t flex items-center justify-between text-[11px] ${
                  isDarkMode
                    ? 'border-slate-800/80 text-slate-400'
                    : 'border-slate-100 text-slate-500'
                }`}
              >
                <span>Avg / Referred Patient:</span>
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  {formatINR(row.perPatient)}
                </span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const gridColor = isDarkMode ? '#334155' : '#e2e8f0';
  const axisColor = isDarkMode ? '#94a3b8' : '#64748b';

  return (
    <div className="space-y-6">
      {/* Aspect Switcher Ribbon */}
      <div
        className={`rounded-2xl border p-2 sm:p-3 shadow-sm transition-colors duration-200 ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div
          className={`flex items-center justify-between px-2 pb-2.5 border-b mb-2 gap-2 flex-wrap ${
            isDarkMode ? 'border-slate-800/80' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Interactive Trend Selector:
            </span>
            <span className="text-xs text-sky-600 dark:text-sky-400 font-medium hidden sm:inline">
              Click any aspect to display clinical and revenue trajectory
            </span>
          </div>

          {/* Toggle between single aspect and multi-department breakdown */}
          <button
            onClick={() => setShowDepartmentComparison(!showDepartmentComparison)}
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              showDepartmentComparison
                ? 'bg-sky-600 text-white shadow-xs'
                : isDarkMode
                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
            <span>{showDepartmentComparison ? 'Viewing Department Mix' : 'Compare All Clinical Depts'}</span>
          </button>
        </div>

        {/* Buttons List */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
          {ASPECTS.map((aspect) => {
            const IconComponent = getAspectIcon(aspect.id);
            const isSelected = selectedAspectId === aspect.id && !showDepartmentComparison;

            return (
              <button
                key={aspect.id}
                onClick={() => {
                  setShowDepartmentComparison(false);
                  onSelectAspect(aspect.id);
                }}
                className={`relative px-3 py-2.5 rounded-xl text-left transition-all flex flex-col justify-between border ${
                  isSelected
                    ? isDarkMode
                      ? 'bg-slate-800/95 border-sky-400 shadow-md ring-1 ring-sky-400/50'
                      : 'bg-sky-50 border-sky-500 shadow-sm ring-1 ring-sky-400/50 text-sky-950'
                    : isDarkMode
                    ? 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-800/60 hover:border-slate-700 text-slate-300'
                    : 'bg-slate-50/80 border-slate-200 hover:bg-sky-50/50 hover:border-sky-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: `${aspect.color}20`,
                      color: aspect.color,
                    }}
                  >
                    <IconComponent className="w-4 h-4" />
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                  )}
                </div>
                <div className="mt-2">
                  <div
                    className={`text-xs font-bold leading-tight ${
                      isSelected
                        ? isDarkMode
                          ? 'text-white'
                          : 'text-sky-950'
                        : isDarkMode
                        ? 'text-slate-200'
                        : 'text-slate-900'
                    }`}
                  >
                    {aspect.shortLabel}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 capitalize font-medium ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {aspect.category}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chart Card */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 shadow-sm transition-colors duration-200 ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        {/* Header Controls */}
        <div
          className={`flex flex-col md:flex-row md:items-center justify-between pb-5 border-b gap-4 ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className="p-2.5 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{
                backgroundColor: showDepartmentComparison
                  ? '#0284c720'
                  : `${currentAspect.color}20`,
                color: showDepartmentComparison ? '#0284c7' : currentAspect.color,
                border: `1px solid ${
                  showDepartmentComparison ? '#0284c740' : `${currentAspect.color}40`
                }`,
              }}
            >
              {showDepartmentComparison ? (
                <PieIcon className="w-6 h-6" />
              ) : (
                (() => {
                  const Icon = getAspectIcon(currentAspect.id);
                  return <Icon className="w-6 h-6" />;
                })()
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  className={`text-lg sm:text-xl font-extrabold tracking-tight ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {showDepartmentComparison
                    ? `Inpatient Department Revenue Mix${data.length > 0 ? ` (${data.length}-Month)` : ' (Nil)'}`
                    : `${currentAspect.label} — ${data.length > 0 ? `${data.length}-Month Trend` : 'No Data (Nil)'}`}
                </h2>
                {projectionActive && pendingMonths.length > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    {pendingMonths.map((p) => p.month).join(', ')} Projected
                  </span>
                )}
              </div>
              <p
                className={`text-xs mt-1 max-w-3xl ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {showDepartmentComparison
                  ? 'Comparative breakdown showing how clinical disciplines contribute to total IP patient billings from Alappuzha Health Park referrals.'
                  : currentAspect.description}
              </p>
            </div>
          </div>

          {/* Chart Type Selector */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <div
              className={`p-1 rounded-xl border flex items-center text-xs ${
                isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              <button
                onClick={() => setChartType('area')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  chartType === 'area'
                    ? isDarkMode
                      ? 'bg-slate-800 text-sky-400 shadow-xs'
                      : 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Area
              </button>
              <button
                onClick={() => setChartType('bar')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  chartType === 'bar'
                    ? isDarkMode
                      ? 'bg-slate-800 text-sky-400 shadow-xs'
                      : 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Bar
              </button>
              <button
                onClick={() => setChartType('line')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  chartType === 'line'
                    ? isDarkMode
                      ? 'bg-slate-800 text-sky-400 shadow-xs'
                      : 'bg-white text-sky-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Line
              </button>
            </div>
          </div>
        </div>

        {/* Chart Canvas or Nil Empty State */}
        {data.length === 0 ? (
          <div
            className={`h-80 sm:h-96 mt-6 w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center ${
              isDarkMode
                ? 'border-slate-800 bg-slate-950/50 text-slate-400'
                : 'border-slate-200 bg-sky-50/30 text-slate-500'
            }`}
          >
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                isDarkMode ? 'bg-slate-900 text-sky-400 border border-slate-800' : 'bg-white text-sky-600 border border-sky-200 shadow-xs'
              }`}
            >
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <h3 className={`text-base font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              No Monthly Trend Data Uploaded Yet (Nil)
            </h3>
            <p className="text-xs mt-1 max-w-md">
              Upload your Excel file (.xlsx, .xls, or .csv) to instantly generate {currentAspect.shortLabel} charts and dynamic monthly breakdowns for any number of months.
            </p>
            <button
              onClick={onOpenUpload}
              className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel File</span>
            </button>
          </div>
        ) : (
          <div className="h-80 sm:h-96 mt-6 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {showDepartmentComparison ? (
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                  <XAxis
                    dataKey="month"
                    stroke={axisColor}
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis
                    stroke={axisColor}
                    fontSize={11}
                    tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: '10px' }}
                    formatter={(value) => (
                      <span
                        className={`text-xs font-bold capitalize ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        {value}
                      </span>
                    )}
                  />
                  {cutoffMonth && (
                    <ReferenceLine
                      x={cutoffMonth}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Audit Cutoff',
                        position: 'top',
                        fill: '#d97706',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Bar dataKey="services" name="Hospital Services" stackId="a" fill="#10b981" />
                  <Bar dataKey="pharmacy" name="Pharmacy" stackId="a" fill="#f97316" />
                  <Bar dataKey="lab" name="Lab Diagnostics" stackId="a" fill="#8b5cf6" />
                  <Bar dataKey="radiology" name="Radiology" stackId="a" fill="#eab308" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : chartType === 'area' ? (
                <AreaChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="aspectGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={currentAspect.color} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={currentAspect.color} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={axisColor}
                    fontSize={11}
                    tickFormatter={(val) =>
                      currentAspect.unit === 'currency'
                        ? `₹${(val / 100000).toFixed(1)}L`
                        : `${val}`
                    }
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {cutoffMonth && (
                    <ReferenceLine
                      x={cutoffMonth}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      label={{
                        value: `Audit Cutoff (${pendingMonths.map((p) => p.month).join('/')} Pending)`,
                        position: 'top',
                        fill: '#d97706',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="value"
                    name={currentAspect.shortLabel}
                    stroke={currentAspect.color}
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#aspectGradient)"
                    connectNulls={false}
                    activeDot={{
                      r: 6,
                      fill: currentAspect.color,
                      stroke: isDarkMode ? '#0f172a' : '#fff',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              ) : chartType === 'bar' ? (
                <BarChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={axisColor}
                    fontSize={11}
                    tickFormatter={(val) =>
                      currentAspect.unit === 'currency'
                        ? `₹${(val / 100000).toFixed(1)}L`
                        : `${val}`
                    }
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {cutoffMonth && (
                    <ReferenceLine
                      x={cutoffMonth}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Audit Cutoff',
                        position: 'top',
                        fill: '#d97706',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Bar
                    dataKey="value"
                    name={currentAspect.shortLabel}
                    fill={currentAspect.color}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              ) : (
                <LineChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={axisColor}
                    fontSize={11}
                    tickFormatter={(val) =>
                      currentAspect.unit === 'currency'
                        ? `₹${(val / 100000).toFixed(1)}L`
                        : `${val}`
                    }
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {cutoffMonth && (
                    <ReferenceLine
                      x={cutoffMonth}
                      stroke="#d97706"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Audit Cutoff',
                        position: 'top',
                        fill: '#d97706',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={currentAspect.shortLabel}
                    stroke={currentAspect.color}
                    strokeWidth={3}
                    connectNulls={false}
                    dot={{
                      r: 5,
                      fill: currentAspect.color,
                      stroke: isDarkMode ? '#0f172a' : '#fff',
                      strokeWidth: 2,
                    }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        {/* Dynamic Monthly Progression Strip */}
        <div
          className={`mt-6 pt-5 border-t ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div
            className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <Calculator className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>
              Monthly Progression Matrix for {currentAspect.shortLabel}
              {data.length > 0 ? ` (${data.length} Months)` : ''}
            </span>
          </div>

          {chartData.length === 0 ? (
            <div
              className={`p-4 rounded-xl border text-xs text-center ${
                isDarkMode
                  ? 'bg-slate-950/50 border-slate-800 text-slate-400'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              No monthly columns yet. Upload an Excel file to populate month-by-month figures.
            </div>
          ) : (
            <div className={`grid ${matrixGridCols} gap-3`}>
              {chartData.map((m) => {
                const hasVal = m.value !== null;
                const isCurr = currentAspect.unit === 'currency';

                return (
                  <div
                    key={m.month}
                    className={`p-3 rounded-xl border transition-all ${
                      m.isPending
                        ? isDarkMode
                          ? 'bg-amber-950/20 border-dashed border-amber-500/40 text-slate-400'
                          : 'bg-amber-50/70 border-dashed border-amber-300 text-amber-900'
                        : isDarkMode
                        ? 'bg-slate-950/50 border-slate-800 text-slate-200 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-bold ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        {m.month}
                      </span>
                      {m.isPending ? (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-bold">
                          {projectionActive ? 'Forecast' : 'Pending'}
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                          Final
                        </span>
                      )}
                    </div>

                    <div className="mt-2">
                      <div
                        className={`text-sm sm:text-base font-extrabold tracking-tight ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {hasVal
                          ? isCurr
                            ? formatINR(m.value, { inLakhs: true })
                            : formatNumber(m.value)
                          : '—'}
                      </div>
                      {hasVal && isCurr && (
                        <div
                          className={`text-[10px] truncate ${
                            isDarkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {formatINR(m.value)}
                        </div>
                      )}
                      {hasVal && m.patients && isCurr && (
                        <div className="text-[10px] text-sky-600 dark:text-sky-400 mt-1 font-bold">
                          {formatINR(m.perPatient)} / pt
                        </div>
                      )}
                      {m.isPending && !hasVal && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-400/80 mt-1 italic font-medium">
                          Awaiting data entry
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Clinical & Financial Analytical Takeaways */}
        <div
          className={`mt-6 pt-5 border-t grid grid-cols-1 md:grid-cols-3 gap-4 text-xs ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          {/* Card 1: Trend Momentum */}
          <div
            className={`p-3.5 rounded-xl border ${
              isDarkMode
                ? 'bg-slate-950/60 border-slate-800/80'
                : 'bg-slate-50 border-slate-200 shadow-xs'
            }`}
          >
            <span className="font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Info className="w-3.5 h-3.5" /> Trend Momentum
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-lg font-extrabold ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {finalized.length >= 2
                  ? overallChange > 0
                    ? `+${overallChange}%`
                    : `${overallChange}%`
                  : '—'}
              </span>
              <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {finalized.length >= 2 ? `${firstLabel} to ${lastLabel} Velocity` : 'Requires 2+ filled months'}
              </span>
            </div>
            <p
              className={`mt-1.5 leading-relaxed ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {finalized.length === 0 ? (
                'All metrics are currently nil. Upload an Excel file to compute period-over-period velocity and peaks.'
              ) : finalized.length === 1 ? (
                `${currentAspect.shortLabel} recorded ${formatMetricVal(firstVal, true)} in ${firstLabel}. Add or upload additional months to measure trend velocity.`
              ) : currentAspect.id === 'discount' && firstDiscountRate && lastDiscountRate ? (
                `Discounts moved from ${formatMetricVal(firstVal, true)} (${firstDiscountRate}% of gross) in ${firstLabel} to ${formatMetricVal(lastVal, true)} (${lastDiscountRate}% of gross) in ${lastLabel}.`
              ) : (
                `${currentAspect.shortLabel} moved from ${formatMetricVal(firstVal, true)} in ${firstLabel} to ${formatMetricVal(lastVal, true)} in ${lastLabel}${
                  peakItem ? `, peaking at ${formatMetricVal(peakItem.value, true)} in ${peakItem.month}.` : '.'
                }`
              )}
            </p>
          </div>

          {/* Card 2: Realized Total */}
          <div
            className={`p-3.5 rounded-xl border ${
              isDarkMode
                ? 'bg-slate-950/60 border-slate-800/80'
                : 'bg-slate-50 border-slate-200 shadow-xs'
            }`}
          >
            <span className="font-bold text-teal-600 dark:text-teal-400 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {finalized.length > 0
                ? `${finalized.length}-Month Realized Total`
                : 'Realized Total (Nil)'}
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-lg font-extrabold ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                {finalized.length > 0 ? formatMetricVal(totalFinalized, true) : '—'}
              </span>
              <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                {finalized.length > 0
                  ? currentAspect.unit === 'currency'
                    ? formatINR(totalFinalized)
                    : 'Patients'
                  : 'No records'}
              </span>
            </div>
            <p
              className={`mt-1.5 leading-relaxed ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {finalized.length === 0 ? (
                'Upload your Excel file to view cumulative totals and monthly averages automatically.'
              ) : (
                <>
                  Monthly average stands at{' '}
                  <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>
                    {currentAspect.unit === 'currency'
                      ? formatINR(avgMonthly)
                      : `${formatNumber(avgMonthly)} patients`}
                  </strong>
                  {pendingMonths.length > 0 ? (
                    <>
                      . If pending {pendingMonths.length === 1 ? 'month matches' : 'months match'}{' '}
                      {lastLabel}, the {data.length}-month total will reach{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                        {formatMetricVal(totalFinalized + lastVal * pendingMonths.length, true)}
                      </strong>
                      .
                    </>
                  ) : (
                    ` across ${finalized.length} finalized ${finalized.length === 1 ? 'month' : 'months'}.`
                  )}
                </>
              )}
            </p>
          </div>

          {/* Card 3: Clinical Significance */}
          <div
            className={`p-3.5 rounded-xl border ${
              isDarkMode
                ? 'bg-slate-950/60 border-slate-800/80'
                : 'bg-slate-50 border-slate-200 shadow-xs'
            }`}
          >
            <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Sparkles className="w-3.5 h-3.5" /> Clinical &amp; Strategic Insight
            </span>
            <p
              className={`mt-2 leading-relaxed ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {currentAspect.clinicalSignificance}
            </p>
            <div
              className={`mt-2 text-[11px] flex items-center gap-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <span>Category:</span>
              <span className="font-bold text-sky-600 dark:text-sky-300 capitalize">
                {currentAspect.category}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
