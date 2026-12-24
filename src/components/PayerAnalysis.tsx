import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  CreditCard,
  ShieldCheck,
  Building,
  HeartHandshake,
  Search,
  Filter,
  AlertCircle,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import { PayerRecord, formatNumber } from '../data/referralData';

interface PayerAnalysisProps {
  payers: PayerRecord[];
  months: string[];
  projectionActive: boolean;
  isDarkMode: boolean;
  onOpenUpload: () => void;
}

export function PayerAnalysis({
  payers,
  months,
  projectionActive,
  isDarkMode,
  onOpenUpload,
}: PayerAnalysisProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Derive active month list (from prop or payer records)
  const activeMonths = useMemo(() => {
    if (months.length > 0) return months;
    const set = new Set<string>();
    for (const p of payers) {
      Object.keys(p.monthlyCounts || {}).forEach((m) => set.add(m));
    }
    return Array.from(set);
  }, [months, payers]);

  // Identify pending months (where every payer has null for that month)
  const pendingMonthSet = useMemo(() => {
    const s = new Set<string>();
    for (const m of activeMonths) {
      if (payers.length > 0 && payers.every((p) => p.monthlyCounts[m] === null || p.monthlyCounts[m] === undefined)) {
        s.add(m);
      }
    }
    return s;
  }, [activeMonths, payers]);

  const totalPayerCount = useMemo(
    () => payers.reduce((acc, p) => acc + (p.total || 0), 0),
    [payers]
  );

  // Group counts dynamically
  const groupTotals = useMemo(() => {
    const counts = {
      selfPay: 0,
      govtScheme: 0,
      privateInsurance: 0,
      charityStaff: 0,
    };
    for (const p of payers) {
      if (p.group === 'Self Pay') counts.selfPay += p.total || 0;
      else if (p.group === 'Govt Scheme') counts.govtScheme += p.total || 0;
      else if (p.group === 'Private Insurance & TPA') counts.privateInsurance += p.total || 0;
      else counts.charityStaff += p.total || 0; // Charity & Community + Staff
    }
    return counts;
  }, [payers]);

  const pct = (val: number) =>
    totalPayerCount > 0 ? `${((val / totalPayerCount) * 100).toFixed(1)}%` : '0.0%';

  const groups = [
    {
      id: 'all',
      name: 'All Payers',
      icon: CreditCard,
      color: '#0284c7',
      count: totalPayerCount,
      share: totalPayerCount > 0 ? '100.0%' : '0.0%',
      description: '',
    },
    {
      id: 'Self Pay',
      name: 'Self Pay (Direct/Retail)',
      icon: CreditCard,
      color: '#0284c7',
      count: groupTotals.selfPay,
      share: pct(groupTotals.selfPay),
      description: 'Patients paying out-of-pocket directly or via post-discharge claim reimbursement.',
    },
    {
      id: 'Govt Scheme',
      name: 'Govt Schemes (MEDISEP & ECHS)',
      icon: ShieldCheck,
      color: '#10b981',
      count: groupTotals.govtScheme,
      share: pct(groupTotals.govtScheme),
      description: 'Kerala State MEDISEP (Govt employees & pensioners) and ECHS (Ex-Servicemen).',
    },
    {
      id: 'Private Insurance & TPA',
      name: 'Private Insurance & TPAs',
      icon: Building,
      color: '#8b5cf6',
      count: groupTotals.privateInsurance,
      share: pct(groupTotals.privateInsurance),
      description: 'Cashless health insurers & TPAs including SBI General, ICICI Lombard, Vidal, Medi Assist, Bajaj.',
    },
    {
      id: 'Charity & Community',
      name: 'CSR & Mission Concessions',
      icon: HeartHandshake,
      color: '#f59e0b',
      count: groupTotals.charityStaff,
      share: pct(groupTotals.charityStaff),
      description: 'Believers Karunya Sparsham benevolent trust, BKS community, staff, and outreach medical camps.',
    },
  ];

  // Dynamic monthly stacked data for chart
  const monthlyPayerGroupData = useMemo(() => {
    return activeMonths.map((month) => {
      const isPending = pendingMonthSet.has(month);
      if (isPending && !projectionActive) {
        return {
          month: `${month} (Pending)`,
          selfPay: null as number | null,
          govtScheme: null as number | null,
          privateInsurance: null as number | null,
          charityStaff: null as number | null,
          total: null as number | null,
          isPending: true,
        };
      }

      let selfPay = 0;
      let govtScheme = 0;
      let privateInsurance = 0;
      let charityStaff = 0;

      for (const p of payers) {
        const val = p.monthlyCounts[month] ?? 0;
        if (p.group === 'Self Pay') selfPay += val;
        else if (p.group === 'Govt Scheme') govtScheme += val;
        else if (p.group === 'Private Insurance & TPA') privateInsurance += val;
        else charityStaff += val;
      }

      return {
        month,
        selfPay,
        govtScheme,
        privateInsurance,
        charityStaff,
        total: selfPay + govtScheme + privateInsurance + charityStaff,
        isPending,
      };
    });
  }, [activeMonths, pendingMonthSet, payers, projectionActive]);

  // Pie chart distribution
  const pieData = [
    { name: 'Self Pay (Cash / Direct)', value: groupTotals.selfPay, color: '#0284c7' },
    { name: 'Govt Schemes (MEDISEP/ECHS)', value: groupTotals.govtScheme, color: '#10b981' },
    { name: 'Private Insurance & TPAs', value: groupTotals.privateInsurance, color: '#8b5cf6' },
    { name: 'CSR / Karunya / Staff', value: groupTotals.charityStaff, color: '#f59e0b' },
  ];
  const nonZeroPieData = pieData.filter((d) => d.value > 0);

  // Monthly column totals for table footer
  const monthlyTotals = useMemo(() => {
    const totals: Record<string, number | null> = {};
    for (const m of activeMonths) {
      if (pendingMonthSet.has(m)) {
        totals[m] = null;
      } else {
        totals[m] = payers.reduce((acc, p) => acc + (p.monthlyCounts[m] ?? 0), 0);
      }
    }
    return totals;
  }, [activeMonths, pendingMonthSet, payers]);

  // Filtered rows
  const filteredPayers = useMemo(() => {
    return payers.filter((item) => {
      const matchesGroup =
        selectedGroup === 'all' ||
        (selectedGroup === 'Charity & Community' &&
          (item.group === 'Charity & Community' || item.group === 'Staff')) ||
        item.group === selectedGroup;

      const matchesSearch =
        searchQuery === '' ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.group.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesGroup && matchesSearch;
    });
  }, [payers, selectedGroup, searchQuery]);

  // Top category for dynamic summary observation
  const topCategory = useMemo(() => {
    if (payers.length === 0) return null;
    return payers.reduce((best, curr) => (curr.total > best.total ? curr : best), payers[0]);
  }, [payers]);

  const completedMonthsCount = activeMonths.length - pendingMonthSet.size;
  const gridColor = isDarkMode ? '#334155' : '#e2e8f0';
  const axisColor = isDarkMode ? '#94a3b8' : '#64748b';
  const monthRangeLabel =
    activeMonths.length === 0
      ? 'No Data'
      : activeMonths.length === 1
      ? activeMonths[0]
      : `${activeMonths[0]} – ${activeMonths[activeMonths.length - 1]}`;

  return (
    <div className="space-y-6">
      {/* Overview Cards by Payer Class */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {groups.slice(1).map((grp) => {
          const Icon = grp.icon;
          const isSelected = selectedGroup === grp.id;

          return (
            <div
              key={grp.id}
              onClick={() => setSelectedGroup(isSelected ? 'all' : grp.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer shadow-sm ${
                isSelected
                  ? isDarkMode
                    ? 'bg-slate-850 border-sky-400 ring-1 ring-sky-400/40'
                    : 'bg-sky-50/70 border-sky-500 ring-1 ring-sky-400/40'
                  : isDarkMode
                  ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold truncate pr-2 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {grp.name}
                </span>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${grp.color}20`, color: grp.color }}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span
                  className={`text-2xl font-extrabold ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {formatNumber(grp.count)}
                </span>
                <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                  {grp.share} Share
                </span>
              </div>
              <p
                className={`text-[11px] mt-2 line-clamp-2 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {grp.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Visual Charts: Stacked Evolution + Donut Share */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stacked Bar Chart */}
        <div
          className={`lg:col-span-2 rounded-2xl border p-5 sm:p-6 shadow-sm transition-colors duration-200 ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`flex items-center justify-between pb-4 border-b gap-2 flex-wrap ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <div>
              <h3
                className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                <CreditCard className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                Monthly Payer Mix Evolution ({monthRangeLabel})
              </h3>
              <p
                className={`text-xs mt-0.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {activeMonths.length > 0
                  ? `Distribution of how patients settled hospital bills across the ${activeMonths.length}-month timeline.`
                  : 'Upload an Excel file containing payer categories and monthly counts to visualize payer trends.'}
              </p>
            </div>
            {projectionActive && pendingMonthSet.size > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Projections On
              </span>
            )}
          </div>

          {payers.length === 0 || activeMonths.length === 0 ? (
            <div
              className={`h-72 mt-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center ${
                isDarkMode
                  ? 'border-slate-800 bg-slate-950/50 text-slate-400'
                  : 'border-slate-200 bg-sky-50/30 text-slate-500'
              }`}
            >
              <FileSpreadsheet className="w-8 h-8 text-sky-500 mb-2" />
              <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                No Payer Data Loaded (Nil)
              </p>
              <p className="text-xs mt-1 max-w-sm">
                Upload an Excel workbook with a payer categories sheet to chart Self Pay, Govt Schemes, Private TPAs, and CSR counts.
              </p>
              <button
                onClick={onOpenUpload}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Excel File</span>
              </button>
            </div>
          ) : (
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyPayerGroupData}
                  margin={{ top: 20, right: 20, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} opacity={0.7} />
                  <XAxis dataKey="month" stroke={axisColor} fontSize={11} tickLine={false} />
                  <YAxis stroke={axisColor} fontSize={11} tickLine={false} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const total = payload.reduce((acc, p) => acc + (Number(p.value) || 0), 0);
                        return (
                          <div
                            className={`p-3 rounded-xl shadow-xl text-xs backdrop-blur-md border ${
                              isDarkMode
                                ? 'bg-slate-900/95 border-slate-700 text-slate-200'
                                : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-200'
                            }`}
                          >
                            <p
                              className={`font-bold pb-1.5 mb-2 border-b ${
                                isDarkMode
                                  ? 'text-white border-slate-800'
                                  : 'text-slate-900 border-slate-100'
                              }`}
                            >
                              {label} (Total: {total} Patients)
                            </p>
                            <div className="space-y-1">
                              {payload.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-4">
                                  <span
                                    className={`flex items-center gap-1.5 ${
                                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: item.color }}
                                    />
                                    {item.name}:
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      isDarkMode ? 'text-slate-200' : 'text-slate-800'
                                    }`}
                                  >
                                    {item.value} patients
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    wrapperStyle={{ paddingTop: '8px' }}
                    formatter={(val) => (
                      <span
                        className={`text-xs font-semibold ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        {val}
                      </span>
                    )}
                  />
                  <Bar dataKey="selfPay" name="Self Pay" stackId="a" fill="#0284c7" />
                  <Bar
                    dataKey="govtScheme"
                    name="Govt Schemes (MEDISEP/ECHS)"
                    stackId="a"
                    fill="#10b981"
                  />
                  <Bar
                    dataKey="privateInsurance"
                    name="Private Insurers & TPAs"
                    stackId="a"
                    fill="#8b5cf6"
                  />
                  <Bar
                    dataKey="charityStaff"
                    name="CSR / Karunya / Camp / Staff"
                    stackId="a"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Donut Chart: Aggregate Payer Share */}
        <div
          className={`rounded-2xl border p-5 sm:p-6 shadow-sm flex flex-col justify-between transition-colors duration-200 ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`pb-3 border-b ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <h3
              className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Aggregate Payer Share
            </h3>
            <p
              className={`text-xs mt-0.5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {totalPayerCount > 0
                ? `${completedMonthsCount}-Month Total (${formatNumber(totalPayerCount)} Patients)`
                : '0 Patients (Nil)'}
            </p>
          </div>

          <div className="h-56 my-auto flex items-center justify-center">
            {nonZeroPieData.length === 0 ? (
              <div
                className={`w-36 h-36 rounded-full border-4 border-dashed flex flex-col items-center justify-center text-center p-3 ${
                  isDarkMode ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400'
                }`}
              >
                <span className="text-lg font-extrabold">0</span>
                <span className="text-[10px]">No Payers</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {nonZeroPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      `${value} Patients (${totalPayerCount > 0 ? ((Number(value) / totalPayerCount) * 100).toFixed(1) : '0.0'}%)`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                      borderColor: isDarkMode ? '#334155' : '#cbd5e1',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: isDarkMode ? '#f8fafc' : '#0f172a',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div
            className={`space-y-1.5 pt-2 border-t text-xs ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            {pieData.map((item) => (
              <div
                key={item.name}
                className={`flex items-center justify-between ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 text-[11px] truncate pr-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span
                  className={`font-bold ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {totalPayerCount > 0 ? `${((item.value / totalPayerCount) * 100).toFixed(0)}%` : '0%'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Payer Category Ledger Table */}
      <div
        className={`rounded-2xl border overflow-hidden shadow-sm transition-colors duration-200 ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        {/* Table Toolbar */}
        <div
          className={`p-4 sm:p-5 border-b flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 ${
            isDarkMode ? 'border-slate-800' : 'border-slate-100'
          }`}
        >
          <div>
            <h3
              className={`text-base font-extrabold tracking-tight ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Detailed Payer Category Breakdown ({payers.length} {payers.length === 1 ? 'Category' : 'Categories'})
            </h3>
            <p
              className={`text-xs mt-0.5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {payers.length > 0
                ? `Dynamic month-by-month settlement counts across ${activeMonths.length} ${activeMonths.length === 1 ? 'month' : 'months'}.`
                : 'No payer rows loaded yet. Upload your Excel file to populate payer categories.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search insurer or scheme..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-sky-500 border ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-800 text-slate-200 placeholder-slate-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            {/* Filter Select */}
            <div
              className={`flex items-center gap-1 p-1 rounded-lg border text-xs ${
                isDarkMode
                  ? 'bg-slate-950 border-slate-800 text-slate-400'
                  : 'bg-slate-50 border-slate-300 text-slate-600'
              }`}
            >
              <Filter className="w-3 h-3 ml-1" />
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className={`bg-transparent text-xs focus:outline-none cursor-pointer pr-2 font-medium ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-800'
                }`}
              >
                <option value="all">All Groups</option>
                <option value="Self Pay">Self Pay</option>
                <option value="Govt Scheme">Govt Schemes</option>
                <option value="Private Insurance & TPA">Private TPA</option>
                <option value="Charity & Community">CSR &amp; Camp</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr
                className={`border-b uppercase tracking-wider font-bold ${
                  isDarkMode
                    ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                    : 'bg-sky-50/70 border-slate-200 text-slate-700'
                }`}
              >
                <th className="py-3 px-4">Payer Category</th>
                <th className="py-3 px-3">Classification</th>
                {activeMonths.map((month) => {
                  const isPending = pendingMonthSet.has(month);
                  return (
                    <th
                      key={month}
                      className={`py-3 px-3 text-center whitespace-nowrap ${
                        isPending
                          ? isDarkMode
                            ? 'text-amber-400/90 bg-amber-950/20 border-x border-amber-900/30'
                            : 'text-amber-800 bg-amber-50 border-x border-amber-200'
                          : ''
                      }`}
                    >
                      {isPending ? `${month} (Pending)` : month}
                    </th>
                  );
                })}
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  {activeMonths.length > 0 ? `${activeMonths.length}-Mo Total` : 'Total'}
                </th>
                <th className="py-3 px-4 text-right">% Share</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'
              }`}
            >
              {payers.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeMonths.length + 4}
                    className={`py-10 px-4 text-center ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <p className="font-bold text-sm">No payer categories uploaded yet (Nil)</p>
                    <p className="text-xs mt-1">
                      Upload an Excel file with monthly payer counts to display every insurer, TPA, and scheme automatically.
                    </p>
                    <button
                      onClick={onOpenUpload}
                      className="mt-3 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Excel File</span>
                    </button>
                  </td>
                </tr>
              ) : filteredPayers.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeMonths.length + 4}
                    className={`py-8 px-4 text-center ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    No payer categories match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredPayers.map((p, idx) => {
                  const sharePercent =
                    totalPayerCount > 0 ? ((p.total / totalPayerCount) * 100).toFixed(1) : '0.0';

                  return (
                    <tr
                      key={`${p.category}-${idx}`}
                      className={`transition-colors ${
                        isDarkMode
                          ? idx % 2 === 0
                            ? 'bg-slate-900/40 hover:bg-slate-800/40'
                            : 'bg-slate-900/80 hover:bg-slate-800/40'
                          : idx % 2 === 0
                          ? 'bg-white hover:bg-sky-50/40'
                          : 'bg-slate-50/50 hover:bg-sky-50/40'
                      }`}
                    >
                      <td
                        className={`py-2.5 px-4 font-bold flex items-center gap-2 ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500 flex-shrink-0" />
                        {p.category}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                            p.group === 'Self Pay'
                              ? isDarkMode
                                ? 'bg-sky-500/10 text-sky-300 border border-sky-500/20'
                                : 'bg-sky-50 text-sky-800 border border-sky-200'
                              : p.group === 'Govt Scheme'
                              ? isDarkMode
                                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : p.group === 'Private Insurance & TPA'
                              ? isDarkMode
                                ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                                : 'bg-purple-50 text-purple-800 border border-purple-200'
                              : isDarkMode
                              ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {p.group}
                        </span>
                      </td>
                      {activeMonths.map((month) => {
                        const isPending = pendingMonthSet.has(month);
                        const val = p.monthlyCounts[month];
                        return (
                          <td
                            key={month}
                            className={`py-2.5 px-3 text-center font-mono ${
                              isPending
                                ? isDarkMode
                                  ? 'text-amber-400/80 bg-amber-950/10 border-x border-amber-900/20 italic'
                                  : 'text-amber-800 bg-amber-50/50 border-x border-amber-200 italic'
                                : isDarkMode
                                ? 'text-slate-300'
                                : 'text-slate-700'
                            }`}
                          >
                            {val !== null && val !== undefined ? formatNumber(val) : '—'}
                          </td>
                        );
                      })}
                      <td
                        className={`py-2.5 px-4 text-right font-extrabold font-mono ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(p.total)}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {sharePercent}%
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Total Footer Row */}
              {payers.length > 0 && (
                <tr
                  className={`font-bold border-t-2 ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-700 text-slate-100'
                      : 'bg-slate-100 border-slate-300 text-slate-900'
                  }`}
                >
                  <td className="py-3 px-4 uppercase text-sky-600 dark:text-sky-400 font-extrabold">
                    Total Referrals Verified
                  </td>
                  <td
                    className={`py-3 px-3 font-normal ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {payers.length} Categories
                  </td>
                  {activeMonths.map((month) => {
                    const isPending = pendingMonthSet.has(month);
                    const total = monthlyTotals[month];
                    return (
                      <td
                        key={month}
                        className={`py-3 px-3 text-center font-mono ${
                          isPending
                            ? isDarkMode
                              ? 'text-amber-300 bg-amber-950/30 border-x border-amber-900/30'
                              : 'text-amber-900 bg-amber-100/70 border-x border-amber-200'
                            : ''
                        }`}
                      >
                        {total !== null && total !== undefined ? formatNumber(total) : '—'}
                      </td>
                    );
                  })}
                  <td className="py-3 px-4 text-right text-base text-emerald-600 dark:text-emerald-400 font-mono font-extrabold">
                    {formatNumber(totalPayerCount)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {totalPayerCount > 0 ? '100.0%' : '0.0%'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Observation Note */}
        <div
          className={`p-4 border-t text-xs flex items-start gap-2.5 ${
            isDarkMode
              ? 'bg-slate-950/60 border-slate-800 text-slate-400'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <AlertCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span
              className={`font-bold ${
                isDarkMode ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              Payer Summary Observation:
            </span>{' '}
            {payers.length === 0 ? (
              'All payer counts are currently nil. Upload an Excel file containing a payer category sheet to view automated payer mix totals and insights.'
            ) : (
              <>
                Loaded <strong>{formatNumber(totalPayerCount)}</strong> total payer settlements across{' '}
                <strong>{payers.length}</strong> {payers.length === 1 ? 'category' : 'categories'} and{' '}
                <strong>{activeMonths.length}</strong> {activeMonths.length === 1 ? 'month' : 'months'} ({monthRangeLabel}).
                {topCategory && totalPayerCount > 0 && (
                  <>
                    {' '}
                    Leading category is <strong>{topCategory.category}</strong> with{' '}
                    <strong>{formatNumber(topCategory.total)}</strong> patients ({pct(topCategory.total)} share).
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
