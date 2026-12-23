import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { TrendingUp, CalendarCheck, ArrowRight, BarChart3 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface DailyTrendPoint {
  date: string;
  dayShort: string;
  dayLabel: string;
  fullDate: string;
  present: number;
  absent: number;
  total: number;
  sessions: number;
  rate: number | null;
  isToday: boolean;
}

const formatLocalYMD = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const WeeklyAttendanceChart: React.FC = () => {
  const { attendanceRecords, isDarkMode, setActiveTab } = useApp();
  const [chartMode, setChartMode] = useState<'trend' | 'counts'>('trend');

  const { chartData, weekRangeLabel, totalSessions, totalPresent, totalAbsent, weeklyAvgRate } =
    useMemo(() => {
      const now = new Date();
      const todayStr = formatLocalYMD(now);
      const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);

      // Include Mon–Fri by default, plus Sat/Sun only if attendance was recorded on those days
      const weekDates: Date[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
        const ymd = formatLocalYMD(d);
        if (i < 5 || attendanceRecords.some((r) => r.date === ymd)) {
          weekDates.push(d);
        }
      }

      const points: DailyTrendPoint[] = weekDates.map((d) => {
        const ymd = formatLocalYMD(d);
        const dayRecords = attendanceRecords.filter((r) => r.date === ymd);

        let present = 0;
        let absent = 0;
        dayRecords.forEach((rec) => {
          Object.values(rec.records || {}).forEach((status) => {
            if (status === 'present') present += 1;
            else if (status === 'absent') absent += 1;
          });
        });

        const total = present + absent;
        const rate = total > 0 ? Math.round((present / total) * 100) : null;

        return {
          date: ymd,
          dayShort: d.toLocaleDateString('en-GB', { weekday: 'short' }),
          dayLabel: `${d.toLocaleDateString('en-GB', { weekday: 'short' })} ${d.getDate()}`,
          fullDate: d.toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          }),
          present,
          absent,
          total,
          sessions: dayRecords.length,
          rate,
          isToday: ymd === todayStr
        };
      });

      const friday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 4);
      const lastDate = weekDates[weekDates.length - 1] || friday;
      const startLabel = monday.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const endLabel = lastDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });

      const sumSessions = points.reduce((acc, p) => acc + p.sessions, 0);
      const sumPresent = points.reduce((acc, p) => acc + p.present, 0);
      const sumAbsent = points.reduce((acc, p) => acc + p.absent, 0);
      const sumTotal = sumPresent + sumAbsent;

      return {
        chartData: points,
        weekRangeLabel: `${startLabel} – ${endLabel}`,
        totalSessions: sumSessions,
        totalPresent: sumPresent,
        totalAbsent: sumAbsent,
        weeklyAvgRate: sumTotal > 0 ? Math.round((sumPresent / sumTotal) * 100) : null
      };
    }, [attendanceRecords]);

  const hasData = totalSessions > 0;
  const gridColor = isDarkMode ? '#1e293b' : '#e2e8f0';
  const tickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const lineColor = isDarkMode ? '#2dd4bf' : '#007c82';
  const presentBarColor = isDarkMode ? '#2dd4bf' : '#007c82';
  const absentBarColor = isDarkMode ? '#fb7185' : '#f43f5e';
  const cutoffColor = isDarkMode ? '#a3e635' : '#65a30d';

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#007c82] dark:text-teal-400 flex items-center justify-center border border-teal-100 dark:border-teal-900/50 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Weekly Attendance Trends
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10">
            Daily student attendance across the current week ({weekRangeLabel})
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setChartMode('trend')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              chartMode === 'trend'
                ? 'bg-white dark:bg-slate-900 text-[#007c82] dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Rate (%)</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('counts')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              chartMode === 'counts'
                ? 'bg-white dark:bg-slate-900 text-[#007c82] dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Counts</span>
          </button>
        </div>
      </div>

      {/* Inline Weekly Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Weekly Average
          </div>
          <div
            className={`text-lg font-black tabular-nums mt-0.5 ${
              weeklyAvgRate === null
                ? 'text-slate-400 dark:text-slate-500'
                : weeklyAvgRate >= 75
                ? 'text-[#007c82] dark:text-teal-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {weeklyAvgRate === null ? '—' : `${weeklyAvgRate}%`}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Sessions Recorded
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
            {totalSessions}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Present Marks
          </div>
          <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
            {totalPresent}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Absent Marks
          </div>
          <div className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
            {totalAbsent}
          </div>
        </div>
      </div>

      {/* Chart Canvas or Empty State */}
      {!hasData ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 py-10 px-4 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto shadow-xs">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No attendance recorded this week yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Once a lecture roll call is saved between {weekRangeLabel}, daily attendance trends will appear here automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007c82] hover:bg-[#00666b] text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
          >
            <span>Open Attendance Roster</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="w-full h-[240px] sm:h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'trend' ? (
                <AreaChart data={chartData} margin={{ top: 14, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="uenrWeeklyRateFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={lineColor} stopOpacity={isDarkMode ? 0.35 : 0.22} />
                      <stop offset="95%" stopColor={lineColor} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: tickColor, fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                    dy={8}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ReferenceLine
                    y={75}
                    stroke={cutoffColor}
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                    label={{
                      value: '75% Cutoff',
                      position: 'insideTopRight',
                      fill: cutoffColor,
                      fontSize: 11,
                      fontWeight: 700
                    }}
                  />
                  <Tooltip
                    cursor={{ stroke: lineColor, strokeWidth: 1, strokeDasharray: '4 4' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as DailyTrendPoint;
                      return (
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg px-3.5 py-2.5 text-xs space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {pt.fullDate}
                          </div>
                          {pt.sessions === 0 ? (
                            <div className="text-slate-500 dark:text-slate-400">
                              No sessions recorded
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-slate-500 dark:text-slate-400">Rate</span>
                                <span className="font-black text-[#007c82] dark:text-teal-400 tabular-nums">
                                  {pt.rate}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-slate-500 dark:text-slate-400">Present</span>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                  {pt.present}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-slate-500 dark:text-slate-400">Absent</span>
                                <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                                  {pt.absent}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 dark:text-slate-500">
                                <span>Sessions</span>
                                <span className="tabular-nums font-semibold">{pt.sessions}</span>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    name="Attendance Rate"
                    stroke={lineColor}
                    strokeWidth={2.5}
                    fill="url(#uenrWeeklyRateFill)"
                    connectNulls={false}
                    dot={{ r: 4.5, fill: lineColor, strokeWidth: 2, stroke: isDarkMode ? '#0f172a' : '#ffffff' }}
                    activeDot={{ r: 6.5, fill: lineColor, strokeWidth: 2, stroke: isDarkMode ? '#0f172a' : '#ffffff' }}
                  />
                </AreaChart>
              ) : (
                <BarChart data={chartData} margin={{ top: 14, right: 16, left: -12, bottom: 0 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: tickColor, fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDarkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as DailyTrendPoint;
                      return (
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg px-3.5 py-2.5 text-xs space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {pt.fullDate}
                          </div>
                          {pt.sessions === 0 ? (
                            <div className="text-slate-500 dark:text-slate-400">
                              No sessions recorded
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-slate-500 dark:text-slate-400">Present</span>
                                <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                                  {pt.present}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-slate-500 dark:text-slate-400">Absent</span>
                                <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                                  {pt.absent}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 dark:text-slate-500">
                                <span>{pt.sessions} session{pt.sessions === 1 ? '' : 's'}</span>
                                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                                  {pt.rate}% rate
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="present"
                    name="Present"
                    fill={presentBarColor}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="absent"
                    name="Absent"
                    fill={absentBarColor}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Clean Legend */}
          <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4 flex-wrap">
              {chartMode === 'trend' ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#007c82] dark:bg-teal-400" />
                    Daily Attendance Rate
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-4 border-t-2 border-dashed border-lime-600 dark:border-lime-400" />
                    75% Exam Requirement
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#007c82] dark:bg-teal-400" />
                    Present
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 dark:bg-rose-400" />
                    Absent
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="font-semibold text-[#007c82] dark:text-teal-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Full Compliance Report</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
