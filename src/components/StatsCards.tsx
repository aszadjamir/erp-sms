import React from 'react';
import { Users, XCircle, CheckCircle, AlertTriangle, Zap } from 'lucide-react';

interface StatsCardsProps {
  totalTeachers: number;
  teachersPresent: number;
  teachersAbsent: number;
  halfDayTeachers: number;
  waitingClassesCount: number;
  activeProxiesCount: number;
  acceptedProxiesCount: number;
}

export function StatsCards({
  totalTeachers,
  teachersPresent,
  teachersAbsent,
  halfDayTeachers,
  waitingClassesCount,
  activeProxiesCount,
  acceptedProxiesCount,
}: StatsCardsProps) {
  const attendancePercent = totalTeachers > 0 ? Math.round((teachersPresent / totalTeachers) * 100) : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Attendance */}
      <div id="stat-teachers-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
        <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Attendance</p>
          <h3 className="text-xl font-bold text-slate-800 mt-0.5">
            {teachersPresent}/{totalTeachers}
          </h3>
          <p className="text-xs text-slate-700 mt-0.5">
            {attendancePercent}% present today
            {halfDayTeachers > 0 && ` (${halfDayTeachers} half-day)`}
          </p>
        </div>
      </div>

      {/* Absent Teachers */}
      <div id="stat-absent-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
        <div className={`p-3 rounded-xl ${teachersAbsent > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-600'}`}>
          <XCircle className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Absent Teachers</p>
          <h3 className="text-xl font-bold text-slate-800 mt-0.5">{teachersAbsent}</h3>
          <p className="text-xs text-slate-700 mt-0.5">
            {teachersAbsent > 0 ? 'Substitute required' : 'Full attendance today'}
          </p>
        </div>
      </div>

      {/* Stranded Periods */}
      <div id="stat-waiting-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
        <div className={`p-3 rounded-xl ${waitingClassesCount > 0 ? 'bg-amber-50 text-amber-600 animate-pulse' : 'bg-slate-50 text-slate-600'}`}>
          {waitingClassesCount > 0 ? <AlertTriangle className="w-6 h-6" /> : <CheckCircle className="w-6 h-6" />}
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Stranded Periods</p>
          <h3 className="text-xl font-bold text-slate-800 mt-0.5">{waitingClassesCount}</h3>
          <p className="text-xs text-slate-700 mt-0.5">
            {waitingClassesCount > 0 ? 'Requires substitute' : 'All classes covered'}
          </p>
        </div>
      </div>

      {/* Active Proxies */}
      <div id="stat-proxies-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
        <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
          <Zap className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Active Proxies</p>
          <h3 className="text-xl font-bold text-slate-800 mt-0.5">
            {acceptedProxiesCount}/{activeProxiesCount}
          </h3>
          <p className="text-xs text-slate-700 mt-0.5">
            {activeProxiesCount - acceptedProxiesCount} pending acceptance
          </p>
        </div>
      </div>
    </div>
  );
}
