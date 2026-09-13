import React from 'react';
import { Brain, Sparkles, ArrowRight } from 'lucide-react';

interface AiExplainabilityBannerProps {
  onOpen: () => void;
}

export function AiExplainabilityBanner({ onOpen }: AiExplainabilityBannerProps) {
  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-sm border border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
          <Brain className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm text-white">Enterprise AI Explainability & Decision Audit</h3>
            <span className="text-[11px] bg-amber-400/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-400/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> No Black Box
            </span>
          </div>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            Inspect transparent AI reasoning, confidence scores, and decision audit logs for every
            timetable optimization & proxy assignment.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition-all cursor-pointer shrink-0 self-stretch sm:self-auto justify-center border border-indigo-400/30"
      >
        <Brain className="w-4 h-4 text-amber-300" />
        <span>Open AI Explainability Panel</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
