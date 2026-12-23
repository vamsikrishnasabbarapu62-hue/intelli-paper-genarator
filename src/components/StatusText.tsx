import { CheckCircle2, Clock3, FileEdit } from 'lucide-react';
import { Difficulty, PaperStatus } from '../types/exam';

export function PaperStatusText({ status }: { status: PaperStatus }) {
  if (status === 'Approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Approved</span>
      </span>
    );
  }
  if (status === 'Pending Review') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-amber-700 whitespace-nowrap">
        <Clock3 className="h-3.5 w-3.5 shrink-0" />
        <span>Pending Review</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 whitespace-nowrap">
      <FileEdit className="h-3.5 w-3.5 shrink-0" />
      <span>Draft</span>
    </span>
  );
}

export function DifficultyText({ difficulty }: { difficulty: Difficulty }) {
  const colorMap: Record<Difficulty, string> = {
    Easy: 'text-emerald-700',
    Medium: 'text-[#5244B8]',
    Hard: 'text-rose-700',
  };

  return (
    <span className={`text-[13px] font-medium whitespace-nowrap ${colorMap[difficulty]}`}>
      {difficulty}
    </span>
  );
}
