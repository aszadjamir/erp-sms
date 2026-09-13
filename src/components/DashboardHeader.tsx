import React, { useState, useEffect } from 'react';
import { Section } from '../types';
import { Copy, Check } from 'lucide-react';

interface DashboardHeaderProps {
  dayOfWeek: string;
  dateString: string;
  selectedSection: 'All' | Section;
  onSelectSection: (section: 'All' | Section) => void;
  isRealTimeSync: boolean;
  onToggleRealTimeSync?: (enabled: boolean) => void;
}

const SECTIONS = ['All', 'Pre-Primary', 'Primary', 'Secondary'] as const;

export function DashboardHeader({
  dayOfWeek,
  dateString,
  selectedSection,
  onSelectSection,
  isRealTimeSync,
  onToggleRealTimeSync,
}: DashboardHeaderProps) {
  const [liveTime, setLiveTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
      <div className="space-y-2">
        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-100 uppercase tracking-wider">
          Substitute ERP Hub
        </span>
        <h2 id="dashboard-title" className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Administrative Control Dashboard
        </h2>
        <p className="text-slate-700 text-sm">
          Operational Overview for{' '}
          <strong className="text-slate-700 font-semibold">{dayOfWeek}</strong>,{' '}
          {new Date(dateString).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {onToggleRealTimeSync && (
          <button
            onClick={() => onToggleRealTimeSync(!isRealTimeSync)}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isRealTimeSync
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="relative flex h-2 w-2">
              {isRealTimeSync && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isRealTimeSync ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              />
            </div>
            {isRealTimeSync ? 'Auto-Validate Sync Active' : 'Enable Real-time Sync'}
          </button>
        )}

        {/* Live Clock */}
        <div className="flex items-center gap-3 bg-slate-950 text-white py-2 px-3.5 rounded-xl border border-slate-800 shadow-3xs shrink-0 min-w-[210px] justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest font-mono">
                LIVE DATE-SYNC
              </span>
            </div>
            <p className="text-xs font-bold text-slate-300 font-mono tracking-wide">
              {liveTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </p>
          </div>
          <span className="text-lg font-extrabold tracking-tight font-mono text-white">
            {liveTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
          </span>
        </div>

        {/* Section Filter */}
        <div className="flex bg-slate-100 p-1 rounded-xl shadow-3xs border border-slate-200">
          {SECTIONS.map(sec => (
            <button
              key={sec}
              id={`section-btn-${sec.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => onSelectSection(sec)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                selectedSection === sec
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
