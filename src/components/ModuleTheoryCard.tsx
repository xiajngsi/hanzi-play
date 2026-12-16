import React, { useState } from 'react';
import { ArrowRight, BookMarked, ChevronDown, ChevronUp } from 'lucide-react';
import type { AppTab } from '../types/literacy';
import { MODULE_THEORY_NOTES } from '../data/pedagogyData';

interface ModuleTheoryCardProps {
  moduleKey: Exclude<AppTab, 'overview'>;
  onOpenPedagogyCenter: () => void;
}

export const ModuleTheoryCard: React.FC<ModuleTheoryCardProps> = ({
  moduleKey,
  onOpenPedagogyCenter,
}) => {
  const [expanded, setExpanded] = useState(false);
  const note = MODULE_THEORY_NOTES[moduleKey];

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="flex flex-1 min-w-0 items-center gap-2 text-left text-xs text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <BookMarked className="h-3.5 w-3.5 text-[#157A6E] shrink-0" />
          <span className="font-semibold text-slate-800 whitespace-nowrap shrink-0">
            科学依据
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="truncate">{note.shortLine}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-auto" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-auto" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenPedagogyCenter}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#157A6E] hover:text-[#0F5E55] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>完整理念与专利</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-600 space-y-2 bg-slate-50/50 rounded-b-xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-teal-800">
            {note.theoryTags.map((tag, idx) => (
              <React.Fragment key={tag}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                )}
                <span>{tag}</span>
              </React.Fragment>
            ))}
          </div>
          <p className="leading-relaxed text-slate-700">{note.explanation}</p>
          <p className="leading-relaxed text-slate-600">
            <strong className="font-semibold text-slate-800">家长陪伴建议：</strong>
            {note.parentTip}
          </p>
        </div>
      )}
    </div>
  );
};
