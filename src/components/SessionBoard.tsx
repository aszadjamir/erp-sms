import React from 'react';
import { Session } from '../types';
import { SessionStats } from '../hooks/useDashboardStats';
import { School, Activity, ArrowRight } from 'lucide-react';

interface SessionBoardProps {
  activeSessions: Session[];
  focusedSession: Session | undefined;
  focusedSessionId: string;
  onSelectSession: (id: string) => void;
  focusedStats: SessionStats | null;
  onNavigate: (tab: string) => void;
}

function getSessionStats(session: Session) {
  // Minimal display stats for the card — actual detailed stats come from focusedStats
  return { id: session.id, name: session.name, startTime: session.startTime, endTime: session.endTime };
}

export function SessionBoard({
  activeSessions,
  focusedSession,
  focusedSessionId,
  onSelectSession,
  focusedStats,
  onNavigate,
}: SessionBoardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <School className="w-4.5 h-4.5 text-blue-600" />
            Independent Session Status Reports
          </h3>
          <p className="text-[11.5px] text-slate-600">
            View real-time, isolated metrics for each configured time session.
          </p>
        </div>

        <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs border border-slate-200 w-fit">
          {activeSessions.map(s => (
            <button
              key={s.id}
              onClick={() => onSelectSession(s.id)}
              className={`py-1.5 px-3 font-semibold rounded-md transition-all cursor-pointer ${
                focusedSessionId === s.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-700 hover:text-slate-800'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Session Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activeSessions.map(s => {
          const isFocused = s.id === focusedSessionId;
          return (
            <div
              key={s.id}
              onClick={() => onSelectSession(s.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between h-[115px] ${
                isFocused
                  ? 'border-blue-500 bg-blue-50/10 shadow-sm'
                  : 'border-slate-200 bg-slate-50/30 hover:bg-slate-50/80'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{s.name}</h4>
                  <p className="text-xs text-slate-600 font-medium">
                    {s.startTime} – {s.endTime}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    isFocused
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {s.id}
                </span>
              </div>
              <div className="text-xs text-slate-600 font-semibold mt-2 border-t border-slate-100 pt-2">
                Click to view detailed stats
              </div>
            </div>
          );
        })}
      </div>

      {/* Focused Session Detail */}
      {focusedStats && focusedSession && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <p className="font-bold text-slate-800">
                Focused Session:{' '}
                <strong className="text-blue-600 font-bold">{focusedSession.name}</strong>
              </p>
              <p className="text-slate-600 text-xs font-semibold">
                {focusedStats.absent} absences. {focusedStats.accepted} proxies accepted out of{' '}
                {focusedStats.assigned} assigned.
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('sessions')}
            className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Configure Session Settings <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
