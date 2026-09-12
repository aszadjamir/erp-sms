import React, { useState } from 'react';
import { Teacher, ProxyAssignment, LeaveRequest, Section, Session, SchoolInfo, UserRole } from '../types';
import CalendarHeatmap from './CalendarHeatmap';
import { computeSchoolSubscription } from '../lib/subscription';
import { getSessionForClass } from '../utils/classRangeUtils';
import { 
  Download, 
  Calendar, 
  Layers, 
  FileText, 
  Check, 
  Users, 
  History,
  TrendingUp,
  Sliders,
  Sparkles,
  Lock
} from 'lucide-react';

interface ReportsViewProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  leaves: LeaveRequest[];
  sessions: Session[];
  schoolInfo?: SchoolInfo | null;
  currentUserRole?: UserRole;
  onRequirePremium?: (featureName: string) => void;
}

export default function ReportsView({
  teachers,
  proxies,
  leaves,
  sessions,
  schoolInfo,
  currentUserRole,
  onRequirePremium,
}: ReportsViewProps) {
  const [selectedReportType, setSelectedReportType] = useState<'attendance' | 'leaves' | 'proxy' | 'workload' | 'heatmap'>('proxy');
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('Last 7 Days');
  const [selectedSection, setSelectedSection] = useState<'All' | Section>('All');
  const [selectedSession, setSelectedSession] = useState<string>('All');
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const sub = computeSchoolSubscription(schoolInfo);
  const isPremium = sub.isPremium;

  const timeframes = [
    'Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'Last 90 Days', 
    'Last 6 Months', 'Last 1 Year', 'Custom Range'
  ];

  const getTimeframeRange = (tf: string): { start: Date; end: Date } => {
    const now = new Date();
    const end = new Date(now);
    const start = new Date(now);
    switch (tf) {
      case 'Today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'Yesterday':
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        break;
      case 'Last 7 Days':
        start.setDate(start.getDate() - 7);
        break;
      case 'Last 30 Days':
        start.setDate(start.getDate() - 30);
        break;
      case 'Last 90 Days':
        start.setDate(start.getDate() - 90);
        break;
      case 'Last 6 Months':
        start.setMonth(start.getMonth() - 6);
        break;
      case 'Last 1 Year':
        start.setFullYear(start.getFullYear() - 1);
        break;
      default:
        break;
    }
    return { start, end };
  };

  const tfRange = getTimeframeRange(selectedTimeframe);
  const tfStartStr = tfRange.start.toISOString().split('T')[0];
  const tfEndStr = tfRange.end.toISOString().split('T')[0];

  // Filter teachers by section and session eligibility
  const filteredTeachers = teachers.filter(t => {
    const matchesSection = selectedSection === 'All' || 
                           t.section === selectedSection || 
                           (t.sections && t.sections.includes(selectedSection));
    
    const teacherSessions = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
    const matchesSession = selectedSession === 'All' || teacherSessions.includes(selectedSession);
    
    return matchesSection && matchesSession;
  });

  // Filter proxies by section, session, and timeframe
  const filteredProxies = proxies.filter(p => {
    const matchesSection = selectedSection === 'All' || p.section === selectedSection;
    const proxyClassSession = p.className ? getSessionForClass(p.className, sessions)?.id : undefined;
    const matchesSession = selectedSession === 'All' || p.sessionId === selectedSession || proxyClassSession === selectedSession;
    const matchesTimeframe = selectedTimeframe === 'Custom Range' || (p.date >= tfStartStr && p.date <= tfEndStr);
    
    return matchesSection && matchesSession && matchesTimeframe;
  });

  // Trigger simulated compile and export
  const handleExport = (format: 'PDF' | 'Excel' | 'CSV') => {
    if (!isPremium) {
      if (onRequirePremium) {
        onRequirePremium(`Export ${format}`);
      }
      return;
    }

    setIsExporting(format);
    
    const dateString = new Date().toISOString().split('T')[0];

    setTimeout(() => {
      const data = filteredProxies.map(p => ({
        date: p.date,
        absent: p.absentTeacherName,
        proxy: p.proxyTeacherName,
        subject: p.subject,
        section: p.section,
        status: p.status
      }));

      if (format === 'CSV') {
        const csv = [Object.keys(data[0] || {}).join(','), ...data.map(r => Object.values(r).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `proxy-report-${dateString}.csv`; a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `proxy-report-${dateString}.json`; a.click();
        URL.revokeObjectURL(url);
      }

      setIsExporting(null);
    }, 2000);
  };

  return (
    <div className="space-y-6 relative">
      {/* Loading Compile Overlay */}
      {isExporting && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xl flex flex-col items-center max-w-xs text-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
            <div>
              <span className="text-sm font-semibold text-slate-800 block">Compiling System Data</span>
              <span className="text-xs text-slate-400 mt-1">Packaging {selectedReportType.toUpperCase()} database records into {isExporting}...</span>
            </div>
          </div>
        </div>
      )}

      {/* Title Header */}
      <div>
        <h2 id="reports-title" className="text-2xl font-bold text-slate-900 tracking-tight">System Audits & Reports Generator</h2>
        <p className="text-slate-500 text-sm mt-1">
          Generate, filter, and extract high-level school administrative records. Export to PDF, Excel, and CSV formats.
        </p>
      </div>

      {/* Control Configuration Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-5">
        
        {/* Filter 1: Report Categories */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-blue-600" /> Report Category
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'attendance', label: 'Attendance', desc: 'Present ratios' },
              { id: 'leaves', label: 'Leave History', desc: 'Applied balances' },
              { id: 'proxy', label: 'Proxy History', desc: 'Cover logs' },
              { id: 'workload', label: 'Workloads', desc: 'Load balancing' },
              { id: 'heatmap', label: 'Stress Heatmap', desc: 'Absenteeism peaks' }
            ].map(r => (
              <button
                key={r.id}
                id={`report-category-btn-${r.id}`}
                onClick={() => setSelectedReportType(r.id as any)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedReportType === r.id
                    ? 'bg-blue-50 text-blue-800 border-blue-200 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-semibold block">{r.label}</span>
                <span className="text-[10px] text-slate-450 mt-0.5 block">{r.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter 2: Section / Division Segregation */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-500" /> School Division
          </label>
          <div className="space-y-1.5">
            {['All', 'Pre-Primary', 'Primary', 'Secondary'].map(sec => (
              <button
                key={sec}
                id={`report-section-btn-${sec.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSelectedSection(sec as any)}
                className={`w-full p-2.5 text-xs font-semibold rounded-xl text-left border transition-all flex items-center justify-between cursor-pointer ${
                  selectedSection === sec
                    ? 'bg-indigo-50/50 text-indigo-800 border-indigo-250 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{sec} Division</span>
                {selectedSection === sec && <Check className="w-3.5 h-3.5 text-indigo-700 font-bold" />}
              </button>
            ))}
          </div>
        </div>

        {/* Filter 2.5: Active Timing Sessions */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-emerald-500" /> Timing Session
          </label>
          <div className="space-y-1.5">
            <button
              id="report-session-btn-all"
              onClick={() => setSelectedSession('All')}
              className={`w-full p-2.5 text-xs font-semibold rounded-xl text-left border transition-all flex items-center justify-between cursor-pointer ${
                selectedSession === 'All'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-250 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>All Sessions</span>
              {selectedSession === 'All' && <Check className="w-3.5 h-3.5 text-emerald-700 font-bold" />}
            </button>
            {sessions.filter(s => s.status === 'Active').map(s => (
              <button
                key={s.id}
                id={`report-session-btn-${s.id}`}
                onClick={() => setSelectedSession(s.id)}
                className={`w-full p-2.5 text-xs font-semibold rounded-xl text-left border transition-all flex items-center justify-between cursor-pointer ${
                  selectedSession === s.id
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-250 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{s.name} ({s.startTime})</span>
                {selectedSession === s.id && <Check className="w-3.5 h-3.5 text-emerald-700 font-bold" />}
              </button>
            ))}
          </div>
        </div>

        {/* Filter 3: Timeframe filter */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-sky-600" /> Timeframe Interval
          </label>
          <select
            id="report-timeframe-select"
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className="w-full text-xs font-bold bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {timeframes.map(tf => (
              <option key={tf} value={tf}>{tf}</option>
            ))}
          </select>

          <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-1.5 mt-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Exports compilation formats:</span>
            <div className="grid grid-cols-3 gap-2">
              {(['PDF', 'Excel', 'CSV'] as const).map(format => (
                <button
                  key={format}
                  id={`export-btn-${format.toLowerCase()}`}
                  onClick={() => handleExport(format)}
                  className={`py-1.5 border rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors shadow-xs cursor-pointer ${
                    isPremium
                      ? 'bg-white border-slate-200 hover:border-blue-500 hover:text-blue-700 text-slate-600'
                      : 'bg-slate-100 border-amber-300 text-slate-700 hover:bg-amber-50'
                  }`}
                  title={!isPremium ? `Unlock Premium to export ${format}` : `Export ${format}`}
                >
                  {!isPremium ? (
                    <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                  ) : (
                    <Download className="w-3 h-3 text-slate-400 shrink-0" />
                  )}
                  {format}
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Generated Report Preview Table */}
      {selectedReportType === 'heatmap' ? (
        <CalendarHeatmap 
          teachers={teachers} 
          proxies={proxies} 
          leaves={leaves} 
          sessions={sessions}
          selectedSection={selectedSection}
          selectedSession={selectedSession}
          selectedTimeframe={selectedTimeframe}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-150 pb-4 mb-4">
          <div>
            <h3 className="font-semibold text-slate-800 text-sm capitalize">{selectedReportType} Audit Preview</h3>
            <p className="text-[10px] text-slate-450 mt-0.5">
              Showing data compiled for {selectedSection === 'All' ? 'All Sections' : selectedSection} {selectedSession !== 'All' ? `• Session: ${sessions.find(s=>s.id===selectedSession)?.name}` : ''} over "{selectedTimeframe}" interval.
            </p>
          </div>
          <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-blue-500" /> Verified school ERP dataset
          </span>
        </div>

        {/* Dynamic Table previews based on report Category selected */}
        <div className="overflow-x-auto">
          {selectedReportType === 'proxy' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-4">DATE & PERIOD</th>
                  <th className="py-2.5 px-4">ABSENT TEACHER</th>
                  <th className="py-2.5 px-4">SUBSTITUTE COVER</th>
                  <th className="py-2.5 px-4">CLASS & SUBJECT</th>
                  <th className="py-2.5 px-4">METHOD</th>
                  <th className="py-2.5 px-4">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredProxies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-450 italic font-medium">No proxy cover records found.</td>
                  </tr>
                ) : (
                  filteredProxies.map((p, idx) => (
                    <tr key={idx} className="border-b border-slate-150 hover:bg-slate-50/25">
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {p.date}
                        <span className="block text-[10px] text-slate-400 font-medium">Period {p.period} ({p.time})</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.absentTeacherName}</td>
                      <td className="py-3 px-4 text-blue-600 font-semibold">{p.proxyTeacherName}</td>
                      <td className="py-3 px-4 font-semibold text-indigo-700">
                        Class {p.className}
                        <span className="block text-[10px] text-slate-400 font-medium">{p.subject}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm ${
                          p.method === 'Auto' ? 'bg-blue-50 text-blue-800 border border-blue-100/50' : 'bg-amber-50 text-amber-800 border border-amber-100/50'
                        }`}>
                          {p.method}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-semibold text-slate-500">{p.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {selectedReportType === 'attendance' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-4">EMPLOYEE ID & NAME</th>
                  <th className="py-2.5 px-4">DIVISION</th>
                  <th className="py-2.5 px-4">ATTENDANCE %</th>
                  <th className="py-2.5 px-4">LATE ARRIVALS</th>
                  <th className="py-2.5 px-4">STATUS TODAY</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.map((t) => (
                  <tr key={t.id} className="border-b border-slate-150 hover:bg-slate-50/25">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {t.name}
                      <span className="block text-[10px] text-slate-400 font-medium">{t.id} • {t.department}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{t.section}</td>
                    <td className="py-3 px-4 font-bold text-blue-600">{t.attendanceRate}%</td>
                    <td className="py-3 px-4 text-slate-500 font-medium">{t.lateArrivals} times</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        t.status === 'Present' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-red-50 text-red-700 border-red-100'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReportType === 'leaves' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-4">APPLICANT</th>
                  <th className="py-2.5 px-4">LEAVE TYPE</th>
                  <th className="py-2.5 px-4">DATES</th>
                  <th className="py-2.5 px-4">REASON</th>
                  <th className="py-2.5 px-4">WORKFLOW</th>
                </tr>
              </thead>
              <tbody>
                {leaves.filter(l => {
                  const targetTeacher = teachers.find(t => t.id === l.teacherId);
                  if (!targetTeacher) return false;
                  
                  const matchesSection = selectedSection === 'All' || targetTeacher.section === selectedSection;
                  const teacherSessions = targetTeacher.sessions || (targetTeacher.section === 'Secondary' ? ['SES002'] : ['SES001']);
                  const matchesSession = selectedSession === 'All' || teacherSessions.includes(selectedSession);
                  
                  return matchesSection && matchesSession;
                }).map((l, idx) => (
                  <tr key={idx} className="border-b border-slate-150 hover:bg-slate-50/25">
                    <td className="py-3 px-4 font-bold text-slate-800">{l.teacherName}</td>
                    <td className="py-3 px-4">
                      <span className="text-[9px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                        {l.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{l.startDate} to {l.endDate}</td>
                    <td className="py-3 px-4 text-slate-400 truncate max-w-xs">{l.reason}</td>
                    <td className="py-3 px-4">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 border border-blue-100 rounded-full">
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReportType === 'workload' && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-4">TEACHER NAME</th>
                  <th className="py-2.5 px-4">TOTAL HOURS</th>
                  <th className="py-2.5 px-4">AVG WEEKLY LOAD</th>
                  <th className="py-2.5 px-4">PROXIES TAKEN (COVERS)</th>
                  <th className="py-2.5 px-4">EXTRA CLASSES</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.map((t) => (
                  <tr key={t.id} className="border-b border-slate-150 hover:bg-slate-50/25">
                    <td className="py-3 px-4 font-bold text-slate-800">{t.name}</td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{t.totalTeachingHours} periods</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{t.averageWeeklyHours} periods/week</td>
                    <td className="py-3 px-4 text-blue-600 font-bold">+{t.proxyCount} covers</td>
                    <td className="py-3 px-4 text-indigo-600 font-semibold">+{t.extraClasses} classes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      )}

    </div>
  );
}
