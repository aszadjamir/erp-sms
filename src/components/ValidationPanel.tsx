import React, { useState } from 'react';
import { ValidationIssue, IssueType } from '../hooks/useDashboardStats';
import { ShieldCheck, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface ValidationPanelProps {
  issues: ValidationIssue[];
  totalCount: number;
}

const ISSUE_TYPE_CONFIG = {
  stranded: { label: 'Stranded Classes', dotColor: 'bg-red-500', textColor: 'text-red-700', bgColor: 'bg-red-50/60', borderColor: 'border-red-100/55' },
  conflict: { label: 'Double-Booking Clashes', dotColor: 'bg-amber-500', textColor: 'text-amber-700', bgColor: 'bg-amber-50/60', borderColor: 'border-amber-100/55' },
  limit: { label: 'Daily Allocation Policy', dotColor: 'bg-indigo-500', textColor: 'text-indigo-700', bgColor: 'bg-indigo-50/60', borderColor: 'border-indigo-100/55' },
} as const;

export function ValidationPanel({ issues, totalCount }: ValidationPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const grouped = {
    stranded: issues.filter(i => i.type === 'stranded'),
    conflict: issues.filter(i => i.type === 'conflict'),
    limit: issues.filter(i => i.type === 'limit'),
  };

  return (
    <div
      className={`p-4 rounded-2xl border transition-all duration-300 ${
        totalCount === 0
          ? 'bg-emerald-50/40 border-emerald-200/60 text-emerald-900'
          : 'bg-amber-50/40 border-amber-200/60 text-amber-900'
      }`}
    >
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center space-x-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              totalCount === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {totalCount === 0 ? <ShieldCheck className="w-5.5 h-5.5" /> : <AlertCircle className="w-5.5 h-5.5 animate-bounce" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-sm tracking-tight">
                {totalCount === 0
                  ? 'Real-Time System Audit: 100% Validated'
                  : `Real-Time System Audit: ${totalCount} Warnings Identified`}
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  totalCount === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {totalCount === 0 ? 'Healthy' : 'Action Required'}
              </span>
            </div>
            <p className="text-xs text-slate-700 mt-0.5">
              Automatically checking timetables, double-bookings, allocation caps, and attendance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
            totalCount === 0
              ? 'bg-white hover:bg-emerald-100 text-emerald-800 border-emerald-200'
              : 'bg-white hover:bg-amber-100 text-amber-800 border-amber-200'
          }`}
        >
          {expanded ? 'Hide Details' : 'View Audit Details'}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-200/60 space-y-3 animate-in slide-in-from-top duration-200">
          {totalCount === 0 ? (
            <div className="p-4 bg-white/65 rounded-xl border border-emerald-100/50 flex items-center gap-3">
              <span className="text-emerald-500 text-lg">✓</span>
              <div className="text-xs">
                <p className="font-bold text-emerald-950">All constraints passed successfully!</p>
                <p className="text-slate-700 mt-0.5">No stranded periods or double-booking conflicts for today.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(Object.keys(ISSUE_TYPE_CONFIG) as IssueType[]).map(type => {
                const config = ISSUE_TYPE_CONFIG[type];
                const items = grouped[type];
                return (
                  <div key={type} className="p-3.5 bg-white/70 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${items.length > 0 ? `${config.dotColor} animate-pulse` : 'bg-emerald-500'}`} />
                        {config.label} ({items.length})
                      </span>
                    </div>
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-600 font-medium italic">No issues detected.</p>
                    ) : (
                      <ul className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                        {items.map((item, idx) => (
                          <li
                            key={idx}
                            className={`text-xs ${config.textColor} ${config.bgColor} p-1.5 rounded border ${config.borderColor} font-medium leading-relaxed`}
                          >
                            {item.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
