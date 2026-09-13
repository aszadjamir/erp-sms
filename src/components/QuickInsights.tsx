import React from 'react';
import { Clock, Layers, Bell, ArrowRight } from 'lucide-react';

interface QuickInsightsProps {
  totalFreePeriodsToday: number;
  teachersAbsent: number;
  onNavigate: (tab: string) => void;
}

export function QuickInsights({
  totalFreePeriodsToday,
  teachersAbsent,
  onNavigate,
}: QuickInsightsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3">
          <Clock className="w-5 h-5 text-blue-600" />
          <div>
            <p className="text-xs font-semibold text-slate-800">Substitute Resource Pool</p>
            <p className="text-xs text-slate-700 mt-0.5">
              {totalFreePeriodsToday} teacher-periods free today
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('timetable')}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
        >
          Check <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3">
          <Layers className="w-5 h-5 text-indigo-600" />
          <div>
            <p className="text-xs font-semibold text-slate-800">Auto Substitute Allocator</p>
            <p className="text-xs text-slate-700 mt-0.5">Proxy algorithm status: Ready</p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('proxy')}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
        >
          Open Engine <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3">
          <Bell className="w-5 h-5 text-amber-500" />
          <div>
            <p className="text-xs font-semibold text-slate-800">Absence Workflows</p>
            <p className="text-xs text-slate-700 mt-0.5">
              {teachersAbsent} absent. Auto-substitute active.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('leaves')}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
        >
          View Leaves <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
