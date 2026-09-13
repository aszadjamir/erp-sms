import React from 'react';
import { ScheduleEntry } from '../hooks/useDashboardStats';
import { Calendar } from 'lucide-react';

interface ScheduleListProps {
  schedule: ScheduleEntry[];
  dayOfWeek: string;
  onNavigate: (tab: string) => void;
}

const STATUS_STYLES = {
  Scheduled: 'bg-slate-50 text-slate-700 border border-slate-250',
  'Substitute Assigned': 'bg-blue-50 text-blue-700 border border-blue-100',
  Completed: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
  Waiting: 'bg-red-50 text-red-700 border border-red-100 animate-pulse',
} as const;

const STATUS_LABELS = {
  Scheduled: 'SCHEDULED',
  'Substitute Assigned': 'SUBSTITUTE ASSIGNED',
  Completed: 'COMPLETED',
  Waiting: '⚠ SUB REQUIRED',
} as const;

export function ScheduleList({ schedule, dayOfWeek, onNavigate }: ScheduleListProps) {
  return (
    <div id="today-schedule-container" className="bg-white rounded-2xl border border-slate-200 p-6 xl:col-span-2 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-slate-700" />
          <h3 className="font-semibold text-slate-800 text-base">Today's Class Schedule & Covers</h3>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-semibold">
          {schedule.length} total periods
        </span>
      </div>

      <div className="overflow-y-auto max-h-[480px] pr-2 space-y-3">
        {schedule.length === 0 ? (
          <div className="text-center py-12 text-slate-600">
            <Calendar className="w-12 h-12 mx-auto mb-3 stroke-1" />
            <p className="text-sm font-medium">No scheduled classes found for {dayOfWeek}</p>
            <p className="text-xs mt-1 text-slate-600">Change the active day or add timetables.</p>
          </div>
        ) : (
          schedule.map((item, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                item.status === 'Waiting'
                  ? 'border-red-200 bg-red-50/10'
                  : 'border-slate-200 hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-start space-x-3.5">
                {/* Period Badge */}
                <div className="flex flex-col items-center justify-center w-11 h-11 bg-slate-50 border border-slate-200 rounded-lg shrink-0">
                  <span className="text-xs text-slate-600 font-semibold uppercase">P-{item.period}</span>
                  <span className="text-xs text-slate-700 font-semibold">
                    {item.period === 5 ? 'LUNCH' : `P${item.period}`}
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-slate-800 text-sm">Class {item.className}</h4>
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700">
                      {item.section}
                    </span>
                    <span className="text-xs text-slate-600 font-medium">{item.time}</span>
                  </div>
                  <p className="text-xs font-semibold text-blue-600 mt-0.5">{item.subject}</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Primary:{' '}
                    <span className="font-medium text-slate-600">{item.originalTeacher}</span>
                  </p>
                </div>
              </div>

              {/* Cover Status */}
              <div className="sm:text-right flex sm:flex-col justify-between sm:justify-center items-center sm:items-end border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_STYLES[item.status]}`}>
                  {STATUS_LABELS[item.status]}
                </span>

                {item.substituteTeacher && (
                  <p className="text-xs text-slate-700 mt-1.5">
                    Cover:{' '}
                    <span className="font-bold text-blue-600">{item.substituteTeacher}</span>
                  </p>
                )}

                {!item.substituteTeacher && item.status === 'Waiting' && (
                  <button
                    onClick={() => onNavigate('proxy')}
                    className="text-xs font-bold text-red-600 hover:underline mt-1 flex items-center gap-0.5 cursor-pointer"
                  >
                    Assign Substitute →
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
