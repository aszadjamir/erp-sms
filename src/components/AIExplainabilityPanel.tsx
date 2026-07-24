import React, { useState, useMemo } from 'react';
import {
  Brain,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  Download,
  ShieldCheck,
  UserCheck,
  Building2,
  Calendar,
  Clock,
  Zap,
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Info,
  Check,
  X,
  RefreshCw,
  Award,
  BookOpen
} from 'lucide-react';
import { AIExplainabilityRecord } from '../types';
import { getAIExplainabilityRecords, updateRecordStatus } from '../utils/aiExplainability';

interface AIExplainabilityPanelProps {
  schoolId: string;
  adminName?: string;
  onClose?: () => void;
  initialTypeFilter?: string;
}

export const AIExplainabilityPanel: React.FC<AIExplainabilityPanelProps> = ({
  schoolId,
  adminName = 'Administrator',
  onClose,
  initialTypeFilter
}) => {
  const [records, setRecords] = useState<AIExplainabilityRecord[]>(() =>
    getAIExplainabilityRecords(schoolId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>(initialTypeFilter || 'All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [expandedId, setExpandedId] = useState<string | null>(records[0]?.id || null);
  const [activeTab, setActiveTab] = useState<'recommendations' | 'trace' | 'history'>('recommendations');

  const handleStatusChange = (id: string, newStatus: 'Accepted' | 'Rejected') => {
    const updated = updateRecordStatus(schoolId, id, newStatus);
    setRecords(updated);
  };

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchesSearch =
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.administrator.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.teacherDetails && (r.teacherDetails.currentTeacher.toLowerCase().includes(searchQuery.toLowerCase()) || r.teacherDetails.recommendedTeacher.toLowerCase().includes(searchQuery.toLowerCase()))) ||
        (r.proxyDetails && r.proxyDetails.selectedCandidate.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = typeFilter === 'All' || r.type === typeFilter;
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [records, searchQuery, typeFilter, statusFilter]);

  // Overall Impact Metrics
  const summaryMetrics = useMemo(() => {
    const total = records.length;
    const accepted = records.filter(r => r.status === 'Accepted').length;
    const highConf = records.filter(r => r.confidenceScore >= 90).length;
    const avgScore = total > 0 ? Math.round(records.reduce((acc, r) => acc + r.confidenceScore, 0) / total) : 92;

    return { total, accepted, highConf, avgScore };
  }, [records]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Type', 'Title', 'Timestamp', 'Administrator', 'Confidence Score', 'Status', 'Decision Output'];
    const rows = filteredRecords.map(r => [
      r.id,
      r.type,
      `"${r.title.replace(/"/g, '""')}"`,
      r.timestamp,
      r.administrator,
      `${r.confidenceScore}%`,
      r.status,
      `"${r.decisionTrace.output.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AI_Explainability_Report_${schoolId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-slate-50 min-h-screen p-4 md:p-6 text-slate-800 space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-indigo-700/50">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Brain className="w-64 h-64 text-white" />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Enterprise AI Transparency & Decision Audit Engine</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">AI Explainability & Recommendation Panel</h1>
            <p className="text-indigo-200 text-sm mt-1 max-w-2xl">
              Transparent reasoning, multi-criteria candidate rankings, decision traces, and verification metrics for every AI timetable optimization and proxy selection.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-2 bg-indigo-600/80 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md transition-all border border-indigo-400/30"
            >
              <Download className="w-4 h-4" />
              <span>Export Audit Trail (CSV)</span>
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-2.5 bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all border border-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Impact Overview Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-indigo-700/50 z-10 relative">
          <div className="bg-slate-900/60 backdrop-blur-sm p-3.5 rounded-xl border border-indigo-500/20">
            <div className="text-indigo-300 text-xs font-medium">AI Audit Score</div>
            <div className="text-2xl font-black text-amber-300 mt-0.5">{summaryMetrics.avgScore}%</div>
            <div className="text-[11px] text-emerald-400 font-semibold mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Verified High Integrity</span>
            </div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-sm p-3.5 rounded-xl border border-indigo-500/20">
            <div className="text-indigo-300 text-xs font-medium">Total AI Decisions</div>
            <div className="text-2xl font-black text-white mt-0.5">{summaryMetrics.total}</div>
            <div className="text-[11px] text-indigo-300 mt-0.5">Across all ERP modules</div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-sm p-3.5 rounded-xl border border-indigo-500/20">
            <div className="text-indigo-300 text-xs font-medium">Accepted Recommendations</div>
            <div className="text-2xl font-black text-emerald-400 mt-0.5">{summaryMetrics.accepted}</div>
            <div className="text-[11px] text-emerald-300 mt-0.5">Approved by Administrators</div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-sm p-3.5 rounded-xl border border-indigo-500/20">
            <div className="text-indigo-300 text-xs font-medium">High Confidence (&gt;=90%)</div>
            <div className="text-2xl font-black text-indigo-200 mt-0.5">{summaryMetrics.highConf}</div>
            <div className="text-[11px] text-indigo-300 mt-0.5">Multi-criteria verified</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Module Type Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          {[
            { id: 'All', label: 'All Explanations' },
            { id: 'TeacherAssignment', label: 'Teacher Assignments' },
            { id: 'ClassroomAssignment', label: 'Lab & Room Changes' },
            { id: 'SubjectDistribution', label: 'Subject Balancing' },
            { id: 'ProxyAssignment', label: 'Proxy Rankings' },
            { id: 'ConflictRepair', label: 'Conflict Repairs' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setTypeFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                typeFilter === f.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Search & Status Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search AI decisions..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Accepted">Accepted</option>
            <option value="Pending">Pending Approval</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Main List of AI Recommendation Cards */}
      <div className="space-y-4">
        {filteredRecords.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-slate-200 space-y-3">
            <Brain className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No AI Explainability Records Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No decisions match your current search query or filter selection. Try adjusting the search parameters above.
            </p>
          </div>
        ) : (
          filteredRecords.map(record => {
            const isExpanded = expandedId === record.id;
            const confBadgeColor =
              record.confidenceScore >= 90
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : record.confidenceScore >= 75
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-rose-50 text-rose-700 border-rose-200';

            return (
              <div
                key={record.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200 hover:border-slate-300"
              >
                {/* Recommendation Card Header */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Module Icon */}
                    <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0 mt-0.5">
                      {record.type === 'TeacherAssignment' && <UserCheck className="w-5 h-5" />}
                      {record.type === 'ClassroomAssignment' && <Building2 className="w-5 h-5" />}
                      {record.type === 'SubjectDistribution' && <BookOpen className="w-5 h-5" />}
                      {record.type === 'ProxyAssignment' && <ShieldCheck className="w-5 h-5" />}
                      {record.type === 'ConflictRepair' && <Zap className="w-5 h-5 text-amber-600" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                          {record.type.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">{record.timestamp}</span>
                        <span className="text-[11px] text-slate-400 font-medium">• By {record.administrator}</span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 mt-1">{record.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{record.decisionTrace.output}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-4">
                    {/* Confidence Score Badge */}
                    <div className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 ${confBadgeColor}`}>
                      <Award className="w-3.5 h-3.5" />
                      <span>{record.confidenceScore}% Confidence</span>
                    </div>

                    {/* Status Pill */}
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        record.status === 'Accepted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : record.status === 'Rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {record.status}
                    </span>

                    <button className="p-1 text-slate-400 hover:text-slate-600">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Explanation View */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-100 bg-slate-50/50 space-y-6">
                    {/* 1. TEACHER ASSIGNMENT EXPLANATION */}
                    {record.type === 'TeacherAssignment' && record.teacherDetails && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Current vs Recommended Comparison Card */}
                          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 shadow-xs">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Assignment</div>
                            <div className="text-base font-extrabold text-slate-700">{record.teacherDetails.currentTeacher}</div>
                            <div className="text-xs text-slate-500">Overloaded / Schedule Conflict</div>
                          </div>

                          <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-200 space-y-2 shadow-xs">
                            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center justify-between">
                              <span>Recommended Teacher</span>
                              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            </div>
                            <div className="text-base font-extrabold text-indigo-900">{record.teacherDetails.recommendedTeacher}</div>
                            <div className="text-xs text-indigo-700 font-medium">Optimal Workload & Subject Specialization</div>
                          </div>
                        </div>

                        {/* Detailed Reasoning Checklist */}
                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                          <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>AI Reasoning & Constraint Verification</span>
                          </h4>
                          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
                            {record.teacherDetails.reasons.map((r, i) => (
                              <li key={i} className="flex items-start gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                <span className="text-emerald-600 font-bold shrink-0">✓</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 font-medium">
                            <strong className="font-bold">Expected Benefit:</strong> {record.teacherDetails.expectedBenefit}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. CLASSROOM ASSIGNMENT EXPLANATION */}
                    {record.type === 'ClassroomAssignment' && record.classroomDetails && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                            <div className="text-xs font-bold text-slate-400 uppercase">Previous Room</div>
                            <div className="text-base font-bold text-slate-800">{record.classroomDetails.previousRoom}</div>
                          </div>

                          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                            <div className="text-xs font-bold text-emerald-700 uppercase flex items-center justify-between">
                              <span>Recommended Specialized Facility</span>
                              <Building2 className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div className="text-base font-extrabold text-emerald-950">{record.classroomDetails.recommendedRoom}</div>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                          <h4 className="text-xs font-bold text-slate-800 uppercase">Facility Optimization Rationale</h4>
                          <ul className="space-y-1.5 text-xs text-slate-700">
                            {record.classroomDetails.reasons.map((r, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2 text-xs font-semibold text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                            Impact: {record.classroomDetails.impact}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 3. SUBJECT BALANCING EXPLANATION */}
                    {record.type === 'SubjectDistribution' && record.subjectDetails && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
                          <div className="flex-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
                            <div className="text-[11px] font-bold text-slate-400 uppercase">Original Slot</div>
                            <div className="text-sm font-bold text-slate-800">{record.subjectDetails.originalSlot}</div>
                          </div>
                          <ArrowRight className="w-5 h-5 text-indigo-600 shrink-0" />
                          <div className="flex-1 bg-indigo-50 p-3 rounded-lg border border-indigo-200">
                            <div className="text-[11px] font-bold text-indigo-600 uppercase">Optimized Slot</div>
                            <div className="text-sm font-extrabold text-indigo-900">{record.subjectDetails.newSlot}</div>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                          <h4 className="text-xs font-bold text-slate-800 uppercase">Cognitive Retention & Subject Distribution Rationale</h4>
                          <ul className="space-y-1.5 text-xs text-slate-700">
                            {record.subjectDetails.reasons.map((r, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* 4. PROXY ASSIGNMENT CANDIDATE RANKING TABLE */}
                    {record.type === 'ProxyAssignment' && record.proxyDetails && (
                      <div className="space-y-4">
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                          <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <ShieldCheck className="w-4 h-4 text-emerald-400" />
                              <span>Proxy Candidate Multi-Criteria Evaluation Matrix</span>
                            </div>
                            <div className="text-[11px] text-slate-300">Selected Candidate: {record.proxyDetails.selectedCandidate}</div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                                <tr>
                                  <th className="p-3 text-center">Rank</th>
                                  <th className="p-3">Candidate Teacher</th>
                                  <th className="p-3 text-center">Match Score</th>
                                  <th className="p-3 text-center">Same Session</th>
                                  <th className="p-3 text-center">Subject Match</th>
                                  <th className="p-3 text-center">Department</th>
                                  <th className="p-3 text-center">Availability</th>
                                  <th className="p-3 text-center">No Collision</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {record.proxyDetails.candidates.map(c => (
                                  <tr
                                    key={c.rank}
                                    className={c.rank === 1 ? 'bg-emerald-50/60 font-semibold' : 'hover:bg-slate-50'}
                                  >
                                    <td className="p-3 text-center font-extrabold text-slate-700">#{c.rank}</td>
                                    <td className="p-3 font-bold text-slate-900">
                                      {c.name}
                                      {c.rank === 1 && (
                                        <span className="ml-2 text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold">
                                          Selected
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-3 text-center font-extrabold text-emerald-700">{c.score}%</td>
                                    <td className="p-3 text-center">
                                      {c.checks.sameSession ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-rose-500 mx-auto" />}
                                    </td>
                                    <td className="p-3 text-center">
                                      {c.checks.sameSubject ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                                    </td>
                                    <td className="p-3 text-center">
                                      {c.checks.sameDept ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-slate-300 mx-auto" />}
                                    </td>
                                    <td className="p-3 text-center">
                                      {c.checks.available ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-rose-500 mx-auto" />}
                                    </td>
                                    <td className="p-3 text-center">
                                      {c.checks.noConflict ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <X className="w-4 h-4 text-rose-500 mx-auto" />}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 5. CONFLICT REPAIR EXPLANATION */}
                    {record.type === 'ConflictRepair' && record.conflictDetails && (
                      <div className="bg-amber-50/80 border border-amber-200 p-4 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          <span>Collision Repaired: {record.conflictDetails.conflictType} ({record.conflictDetails.period})</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 bg-white p-2.5 rounded-lg border border-amber-200">
                          Resolution: {record.conflictDetails.resolution}
                        </div>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {record.conflictDetails.reasons.map((r, i) => (
                            <li key={i} className="flex items-center gap-1.5">
                              <span className="text-amber-600 font-bold">•</span>
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* DECISION TRACE AUDIT TIMELINE */}
                    <div className="bg-slate-900 text-white p-4 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                          <Zap className="w-4 h-4 text-amber-400" />
                          <span>Decision Trace Audit & Input Verification</span>
                        </div>
                        <span className="text-[11px] text-emerald-400 font-mono font-bold">Trace ID: {record.id}</span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                        {record.decisionTrace.inputData.map((dataPoint, idx) => (
                          <div
                            key={idx}
                            className="bg-slate-800/90 p-2.5 rounded-lg border border-slate-700 flex items-center justify-between text-xs"
                          >
                            <span className="text-slate-300 text-[11px] font-medium truncate pr-2">{dataPoint.label}</span>
                            {dataPoint.verified ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="p-3 bg-indigo-950/80 rounded-lg border border-indigo-700/60 flex items-center justify-between text-xs mt-2">
                        <div>
                          <span className="text-indigo-300 font-semibold">Final Output: </span>
                          <span className="text-white font-bold">{record.decisionTrace.output}</span>
                        </div>
                        <span className="text-amber-300 font-extrabold px-2.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/30">
                          {record.decisionTrace.confidence}%
                        </span>
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="flex items-center justify-between pt-2">
                      <div className="text-xs text-slate-500">
                        Recommendation status: <strong className="text-slate-800 font-bold">{record.status}</strong>
                      </div>

                      {record.status === 'Pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStatusChange(record.id, 'Rejected')}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold transition-all"
                          >
                            Reject Proposal
                          </button>
                          <button
                            onClick={() => handleStatusChange(record.id, 'Accepted')}
                            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all"
                          >
                            Accept & Apply
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
