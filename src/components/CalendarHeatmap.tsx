import React, { useState } from 'react';
import { Teacher, ProxyAssignment, LeaveRequest, Session } from '../types';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Activity, 
  UserX, 
  UserCheck, 
  FileText, 
  AlertTriangle, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  TrendingUp,
  Download
} from 'lucide-react';

interface CalendarHeatmapProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  leaves: LeaveRequest[];
  sessions: Session[];
  selectedSection?: string;
  selectedSession?: string;
  selectedTimeframe?: string;
}

type HeatmapMode = 'combined' | 'proxies' | 'leaves';

export default function CalendarHeatmap({ teachers, proxies, leaves, sessions, selectedSection = 'All', selectedSession = 'All', selectedTimeframe = 'Last 7 Days' }: CalendarHeatmapProps) {
  // Initialize current view date to July 2026, which matches the bulk of mock data
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 6, 1)); // Month is 0-indexed (6 is July)
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('combined');
  
  // Format today's or selected date key
  const getFormattedDateKey = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => new Date().toISOString().split('T')[0]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Helper arrays
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calculate calendar cells
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const cells: { date: Date; dateStr: string; isCurrentMonth: boolean }[] = [];

  // Previous month padding
  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayVal = prevMonthDays - i;
    const d = new Date(year, month - 1, dayVal);
    const dateStr = getFormattedDateKey(d);
    cells.push({ date: d, dateStr, isCurrentMonth: false });
  }

  // Current month
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    const dateStr = getFormattedDateKey(d);
    cells.push({ date: d, dateStr, isCurrentMonth: true });
  }

  // Next month padding to complete grid
  const totalCells = cells.length;
  const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    const dateStr = getFormattedDateKey(d);
    cells.push({ date: d, dateStr, isCurrentMonth: false });
  }

  // Helper: Retrieve proxies & leaves active on a specific date
  const getDayData = (dateStr: string) => {
    const dayProxies = proxies.filter(p => {
      const matchesSection = selectedSection === 'All' || p.section === selectedSection;
      const matchesSession = selectedSession === 'All' || p.sessionId === selectedSession;
      return matchesSection && matchesSession && p.date === dateStr;
    });
    
    const dayLeaves = leaves.filter(l => {
      if (l.status === 'Rejected') return false;
      if (dateStr < l.startDate || dateStr > l.endDate) return false;
      const targetTeacher = teachers.find(t => t.id === l.teacherId);
      if (!targetTeacher) return false;
      const matchesSection = selectedSection === 'All' || targetTeacher.section === selectedSection;
      const teacherSessions = targetTeacher.sessions || (targetTeacher.section === 'Secondary' ? ['SES002'] : ['SES001']);
      const matchesSession = selectedSession === 'All' || teacherSessions.includes(selectedSession);
      return matchesSection && matchesSession;
    });

    return {
      proxies: dayProxies,
      leaves: dayLeaves
    };
  };

  // Navigations
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleResetToDataCenter = () => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateStr(now.toISOString().split('T')[0]);
  };

  // Compute Heatmap Weights & Color Styling
  const getCellHeatStyle = (dateStr: string, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) {
      return 'bg-slate-50/40 text-slate-350 border border-slate-100 cursor-not-allowed';
    }

    const { proxies: dayProxies, leaves: dayLeaves } = getDayData(dateStr);
    const pCount = dayProxies.length;
    const lCount = dayLeaves.length;

    let score = 0;
    if (heatmapMode === 'proxies') {
      score = pCount;
    } else if (heatmapMode === 'leaves') {
      score = lCount;
    } else {
      // Combined weighting (Proxies are high-impact scheduling operations, leaves represent potential stress)
      score = pCount * 1.5 + lCount * 1.0;
    }

    const isSelected = selectedDateStr === dateStr;
    const baseBorder = isSelected 
      ? 'ring-2 ring-blue-600 ring-offset-1 z-10 scale-[1.03] shadow-md border-blue-500' 
      : 'border-slate-150 hover:scale-[1.02] hover:shadow-sm';

    if (score === 0) {
      return `bg-slate-50 text-slate-500 hover:bg-slate-100 border ${baseBorder}`;
    }

    // Heat intensities
    if (heatmapMode === 'proxies') {
      if (score === 1) return `bg-blue-50 text-blue-700 hover:bg-blue-100/80 border border-blue-100 ${baseBorder}`;
      if (score === 2) return `bg-indigo-50 text-indigo-850 hover:bg-indigo-100/80 border border-indigo-200 font-medium ${baseBorder}`;
      return `bg-indigo-150 text-indigo-950 hover:bg-indigo-200 border border-indigo-300 font-semibold shadow-inner-sm ${baseBorder}`;
    }

    if (heatmapMode === 'leaves') {
      if (score === 1) return `bg-orange-50 text-orange-850 hover:bg-orange-100/80 border border-orange-100 ${baseBorder}`;
      if (score === 2) return `bg-red-50 text-rose-850 hover:bg-rose-100/80 border border-rose-200 font-medium ${baseBorder}`;
      return `bg-red-100 text-rose-950 hover:bg-red-200 border border-rose-300 font-semibold shadow-inner-sm ${baseBorder}`;
    }

    // Combined Index styling (High stress peaks)
    if (score <= 1.0) {
      return `bg-teal-50 text-teal-800 hover:bg-teal-100/85 border border-teal-100 ${baseBorder}`;
    }
    if (score <= 2.5) {
      return `bg-emerald-50 text-emerald-850 hover:bg-emerald-100 border border-emerald-200 font-medium ${baseBorder}`;
    }
    if (score <= 4.0) {
      return `bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 font-semibold ${baseBorder}`;
    }
    // High activity peaks
    return `bg-rose-100 text-rose-950 hover:bg-rose-150 border border-rose-300 font-bold shadow-xs animate-pulse-subtle ${baseBorder}`;
  };

  // Get current active selection details
  const activeDayDetails = getDayData(selectedDateStr);
  const activeDateFormatted = (() => {
    try {
      const parts = selectedDateStr.split('-');
      const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return selectedDateStr;
    }
  })();

  // Compute month summary statistics
  const monthStats = (() => {
    let totalProxies = 0;
    let totalLeaves = 0;
    let peakScore = 0;
    let peakDayStr = 'None';
    
    // Count only dates in the current selected month
    for (let i = 1; i <= daysInMonth; i++) {
      const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const { proxies: pList, leaves: lList } = getDayData(dayStr);
      
      totalProxies += pList.length;
      totalLeaves += lList.length;

      const score = pList.length * 1.5 + lList.length * 1.0;
      if (score > peakScore) {
        peakScore = score;
        peakDayStr = dayStr;
      }
    }

    const peakFormatted = peakDayStr !== 'None' ? (() => {
      const p = peakDayStr.split('-');
      return `${monthNames[parseInt(p[1]) - 1]} ${parseInt(p[2])}`;
    })() : 'N/A';

    return {
      totalProxies,
      totalLeaves,
      peakDayStr,
      peakFormatted,
      peakScore
    };
  })();

  // Download simulation monthly report
  const triggerDownloadReport = () => {
    const reportTitle = `Monthly_Stress_Heatmap_Report_${monthNames[month]}_${year}.txt`;
    const rows: string[] = [];
    rows.push(`===================================================`);
    rows.push(`  SCHOOL SYSTEM HEATMAP & COVERAGE STRESS REPORT   `);
    rows.push(`  TIMEFRAME: ${monthNames[month].toUpperCase()} ${year}    `);
    rows.push(`===================================================`);
    rows.push(`Total Proxy Assignments: ${monthStats.totalProxies}`);
    rows.push(`Total Teacher Active Leaves: ${monthStats.totalLeaves}`);
    rows.push(`Peak Stress Load Day: ${monthStats.peakFormatted} (Score: ${monthStats.peakScore.toFixed(1)})`);
    rows.push(`\nDAILY AUDIT LOGS:`);
    rows.push(`---------------------------------------------------`);
    
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const { proxies: dayP, leaves: dayL } = getDayData(dateStr);
      if (dayP.length > 0 || dayL.length > 0) {
        rows.push(`Date: ${dateStr} | Active Leaves: ${dayL.length} | Proxies Coverages: ${dayP.length}`);
        if (dayL.length > 0) {
          dayL.forEach(l => rows.push(`  - LEAVE: ${l.teacherName} [${l.type}] - Reason: "${l.reason}"`));
        }
        if (dayP.length > 0) {
          dayP.forEach(p => rows.push(`  - PROXY: Class ${p.className} Period ${p.period} [${p.subject}] | Absent: ${p.absentTeacherName} -> Substitute: ${p.proxyTeacherName}`));
        }
      }
    }
    
    // Create element and trigger file download
    const element = document.createElement("a");
    const file = new Blob([rows.join("\n")], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = reportTitle;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Monthly Proxy Load</span>
            <span className="text-xl font-extrabold text-slate-800">{monthStats.totalProxies} assignments</span>
            <span className="text-[10px] text-slate-450 block mt-0.5">Active substitute schedules</span>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-700 shrink-0">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Leave Volume</span>
            <span className="text-xl font-extrabold text-slate-800">{monthStats.totalLeaves} logs</span>
            <span className="text-[10px] text-slate-450 block mt-0.5">Employee absence records</span>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Peak Absenteeism Day</span>
            <span className="text-xl font-extrabold text-rose-700">{monthStats.peakFormatted}</span>
            <span className="text-[10px] text-slate-450 block mt-0.5">High proxy-stress index</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap Grid Calendar */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-150">
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Monthly Attendance & Coverage Heatmap</h4>
                <p className="text-[10px] text-slate-450 mt-0.5">Visually spot absenteeism spikes & scheduling stress</p>
              </div>
            </div>

            {/* Date Navigator */}
            <div className="flex items-center gap-2">
              <button 
                onClick={handlePrevMonth} 
                className="p-1.5 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 cursor-pointer transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-800 min-w-28 text-center bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-xl">
                {monthNames[month]} {year}
              </span>
              <button 
                onClick={handleNextMonth} 
                className="p-1.5 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 cursor-pointer transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              
              {/* Reset shortcut */}
              {(month !== 6 || year !== 2026) && (
                <button
                  onClick={handleResetToDataCenter}
                  className="text-[9px] font-bold text-blue-600 border border-blue-150 hover:bg-blue-50/50 px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  Reset to July
                </button>
              )}
            </div>
          </div>

          {/* Mode Selector pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-150 p-1 rounded-xl">
              <button
                onClick={() => setHeatmapMode('combined')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${
                  heatmapMode === 'combined' 
                    ? 'bg-white text-slate-800 shadow-xs border border-slate-200/50' 
                    : 'text-slate-450 hover:text-slate-700'
                }`}
              >
                Combined Stress Index
              </button>
              <button
                onClick={() => setHeatmapMode('proxies')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${
                  heatmapMode === 'proxies' 
                    ? 'bg-white text-slate-800 shadow-xs border border-slate-200/50' 
                    : 'text-slate-450 hover:text-slate-700'
                }`}
              >
                Proxies Frequency
              </button>
              <button
                onClick={() => setHeatmapMode('leaves')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${
                  heatmapMode === 'leaves' 
                    ? 'bg-white text-slate-800 shadow-xs border border-slate-200/50' 
                    : 'text-slate-450 hover:text-slate-700'
                }`}
              >
                Leave Peaks
              </button>
            </div>

            <button 
              onClick={triggerDownloadReport}
              className="px-2.5 py-1.5 text-[10px] bg-slate-50 border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Download Heatmap Report
            </button>
          </div>

          {/* Heatmap Calendar Matrix */}
          <div className="grid grid-cols-7 gap-1.5">
            {dayNames.map(day => (
              <div key={day} className="text-center text-[10px] font-bold text-slate-400 py-1 uppercase tracking-wider">
                {day}
              </div>
            ))}
            
            {cells.map((cell, idx) => {
              const { proxies: dayProxies, leaves: dayLeaves } = getDayData(cell.dateStr);
              return (
                <button
                  key={idx}
                  onClick={() => cell.isCurrentMonth && setSelectedDateStr(cell.dateStr)}
                  disabled={!cell.isCurrentMonth}
                  className={`aspect-square p-1.5 flex flex-col justify-between rounded-xl transition-all relative group cursor-pointer ${
                    getCellHeatStyle(cell.dateStr, cell.isCurrentMonth)
                  }`}
                >
                  {/* Day Number */}
                  <span className="text-xs font-bold self-start">{cell.date.getDate()}</span>
                  
                  {/* Compact Status Indicators at the bottom of cell */}
                  {cell.isCurrentMonth && (dayProxies.length > 0 || dayLeaves.length > 0) && (
                    <div className="flex gap-0.5 justify-end w-full">
                      {dayLeaves.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500" title={`${dayLeaves.length} Leaves`} />
                      )}
                      {dayProxies.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" title={`${dayProxies.length} Proxies`} />
                      )}
                    </div>
                  )}

                  {/* Tooltip on Hover */}
                  {cell.isCurrentMonth && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-slate-800 text-white text-[9px] rounded-lg py-1 px-2 z-30 shadow-md whitespace-nowrap">
                      <div>Proxies: {dayProxies.length}</div>
                      <div>Leaves: {dayLeaves.length}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Color Scale Legend */}
          <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] font-semibold text-slate-500">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Hover on a date to see volume. Click to load details panel.
            </span>
            
            {/* Visual scales */}
            <div className="flex items-center gap-2">
              <span>Low</span>
              <div className="flex gap-1.5">
                <div className="w-4.5 h-4.5 rounded bg-slate-100 border border-slate-200" title="No stress (0)" />
                {heatmapMode === 'combined' && (
                  <>
                    <div className="w-4.5 h-4.5 rounded bg-teal-50 border border-teal-100" title="Mild Activity (1)" />
                    <div className="w-4.5 h-4.5 rounded bg-emerald-50 border border-emerald-200" title="Moderate Activity (2)" />
                    <div className="w-4.5 h-4.5 rounded bg-amber-50 border border-amber-300" title="Busy (3-4)" />
                    <div className="w-4.5 h-4.5 rounded bg-rose-100 border border-rose-300" title="Peak Overload (5+)" />
                  </>
                )}
                {heatmapMode === 'proxies' && (
                  <>
                    <div className="w-4.5 h-4.5 rounded bg-blue-50 border border-blue-100" title="1 Proxy" />
                    <div className="w-4.5 h-4.5 rounded bg-indigo-50 border border-indigo-200" title="2 Proxies" />
                    <div className="w-4.5 h-4.5 rounded bg-indigo-150 border border-indigo-300" title="3+ Proxies" />
                  </>
                )}
                {heatmapMode === 'leaves' && (
                  <>
                    <div className="w-4.5 h-4.5 rounded bg-orange-50 border border-orange-100" title="1 Leave" />
                    <div className="w-4.5 h-4.5 rounded bg-red-50 border border-rose-200" title="2 Leaves" />
                    <div className="w-4.5 h-4.5 rounded bg-red-100 border border-rose-300" title="3+ Leaves" />
                  </>
                )}
              </div>
              <span>Peak Stress</span>
            </div>
          </div>
        </div>

        {/* Selected Date detailed breakdown panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 flex flex-col">
          <div className="pb-3 border-b border-slate-150 shrink-0">
            <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 border border-blue-100 rounded-md uppercase tracking-wider block w-fit mb-1">
              Selected Audit Date
            </span>
            <h4 className="font-extrabold text-slate-800 text-sm truncate">{activeDateFormatted}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Deep inspection of covers & leave request mappings</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 max-h-[380px] pr-1">
            {/* active statistics of selected date */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-2.5 text-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Active Leaves</span>
                <span className="text-base font-extrabold text-slate-800 mt-0.5 block">{activeDayDetails.leaves.length}</span>
              </div>
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-2.5 text-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Proxies Count</span>
                <span className="text-base font-extrabold text-slate-800 mt-0.5 block">{activeDayDetails.proxies.length}</span>
              </div>
            </div>

            {/* List 1: Active leaves */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <UserX className="w-3.5 h-3.5 text-orange-600 shrink-0" /> Teacher Leave Requests ({activeDayDetails.leaves.length})
              </span>

              {activeDayDetails.leaves.length === 0 ? (
                <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-xl p-4 text-center text-[10px] text-slate-450 italic">
                  No registered active leaves on this date.
                </div>
              ) : (
                <div className="space-y-2">
                  {activeDayDetails.leaves.map(l => (
                    <div key={l.id} className="border border-slate-150 rounded-xl p-3 bg-white hover:border-slate-300 transition-colors space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 block truncate">{l.teacherName}</span>
                        <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded border ${
                          l.type === 'Sick' ? 'bg-red-50 text-red-700 border-red-100' : 
                          l.type === 'Emergency' ? 'bg-orange-50 text-orange-700 border-orange-100' : 
                          'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {l.type}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                        "{l.reason}"
                      </p>
                      <div className="flex items-center justify-between text-[9px] text-slate-400 pt-0.5 border-t border-slate-100">
                        <span className="font-semibold text-slate-450">Span: {l.startDate} to {l.endDate}</span>
                        <span className="font-bold text-blue-600 bg-blue-50 px-1.5 rounded-sm">{l.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* List 2: Proxies coverages */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" /> Proxy Coverages ({activeDayDetails.proxies.length})
              </span>

              {activeDayDetails.proxies.length === 0 ? (
                <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-xl p-4 text-center text-[10px] text-slate-450 italic">
                  No proxy covers scheduled on this date.
                </div>
              ) : (
                <div className="space-y-2">
                  {activeDayDetails.proxies.map(p => (
                    <div key={p.id} className="border border-slate-150 rounded-xl p-3 bg-white hover:border-slate-300 transition-colors space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-indigo-800">
                          Class {p.className} • Period {p.period}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm ${
                          p.method === 'Auto' ? 'bg-blue-50 text-blue-800' : 'bg-amber-50 text-amber-800'
                        }`}>
                          {p.method}
                        </span>
                      </div>
                      
                      {/* Flow absent -> cover */}
                      <div className="bg-slate-50 rounded-lg p-2 border border-slate-100 flex items-center justify-between gap-1 text-[10px]">
                        <div className="truncate max-w-[45%]">
                          <span className="text-[8px] font-bold text-slate-400 block uppercase">Absent</span>
                          <span className="font-medium text-slate-600 truncate block">{p.absentTeacherName}</span>
                        </div>
                        <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                        <div className="truncate text-right max-w-[45%]">
                          <span className="text-[8px] font-bold text-slate-400 block uppercase">Substitute</span>
                          <span className="font-bold text-blue-600 truncate block">{p.proxyTeacherName}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[9px] text-slate-400">
                        <span className="font-semibold text-slate-500">{p.subject} ({p.time})</span>
                        <span className="font-bold text-emerald-600 flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
