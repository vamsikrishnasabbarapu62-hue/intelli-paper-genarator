import { Difficulty, Question } from '../types/exam';

interface DifficultyChartProps {
  questions: Question[];
  onFilterByDifficulty: (difficulty: Difficulty) => void;
}

interface BarDatum {
  difficulty: Difficulty;
  count: number;
  percent: number;
  barColor: string;
  textColor: string;
  description: string;
}

export function DifficultyChart({
  questions,
  onFilterByDifficulty,
}: DifficultyChartProps) {
  const total = questions.length;

  const rawData: Omit<BarDatum, 'percent'>[] = [
    {
      difficulty: 'Easy',
      count: questions.filter((q) => q.difficulty === 'Easy').length,
      barColor: '#1E3C6B',
      textColor: 'text-[#1E3C6B]',
      description: 'Foundational recall & concepts',
    },
    {
      difficulty: 'Medium',
      count: questions.filter((q) => q.difficulty === 'Medium').length,
      barColor: '#6356C7',
      textColor: 'text-[#5244B8]',
      description: 'Applied analysis & comparisons',
    },
    {
      difficulty: 'Hard',
      count: questions.filter((q) => q.difficulty === 'Hard').length,
      barColor: '#0B1E3D',
      textColor: 'text-[#0B1E3D]',
      description: 'Derivations & systems design',
    },
  ];

  const data: BarDatum[] = rawData.map((item) => ({
    ...item,
    percent: total > 0 ? Math.round((item.count / total) * 100) : 0,
  }));

  // Build SVG donut segments
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  const segments = data.map((item) => {
    const length = total > 0 ? (item.count / total) * circumference : 0;
    const segment = {
      ...item,
      strokeDasharray: `${length} ${circumference - length}`,
      strokeDashoffset: -offsetAccumulator,
    };
    offsetAccumulator += length;
    return segment;
  });

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      {/* Clean SVG Ring Chart */}
      <div className="relative flex h-[144px] w-[144px] shrink-0 items-center justify-center self-center">
        <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90" role="img" aria-label="Question distribution by difficulty chart">
          <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke="#E8ECF4"
            strokeWidth="15"
          />
          {segments.map((seg) => (
            <circle
              key={seg.difficulty}
              cx="65"
              cy="65"
              r={radius}
              fill="none"
              stroke={seg.barColor}
              strokeWidth="15"
              strokeDasharray={seg.strokeDasharray}
              strokeDashoffset={seg.strokeDashoffset}
              className="cursor-pointer transition-opacity duration-150 hover:opacity-80"
              onClick={() => onFilterByDifficulty(seg.difficulty)}
            >
              <title>
                {seg.difficulty}: {seg.count} questions ({seg.percent}%)
              </title>
            </circle>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-2xl font-semibold text-[#0B1E3D] tabular-nums leading-none">
            {total}
          </span>
          <span className="mt-1 text-[11px] font-medium text-slate-500">Questions</span>
        </div>
      </div>

      {/* Interactive Breakdown Bars */}
      <div className="flex-1 space-y-3.5 min-w-0">
        {data.map((item) => (
          <button
            key={item.difficulty}
            type="button"
            onClick={() => onFilterByDifficulty(item.difficulty)}
            className="group block w-full rounded-lg p-2 -mx-2 text-left transition-colors hover:bg-slate-50"
          >
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <div className="flex items-baseline gap-2 min-w-0">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: item.barColor }}
                  aria-hidden="true"
                />
                <span className="font-semibold text-[#0B1E3D] group-hover:text-[#5244B8] transition-colors">
                  {item.difficulty}
                </span>
                <span className="hidden xl:inline text-[12px] text-slate-400 truncate">
                  · {item.description}
                </span>
              </div>
              <div className="flex items-baseline gap-2 font-mono tabular-nums shrink-0">
                <span className="font-semibold text-[#0B1E3D]">{item.count}</span>
                <span className="text-[12px] text-slate-500 w-9 text-right">
                  {item.percent}%
                </span>
              </div>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#ECEFF6]">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${item.percent}%`,
                  backgroundColor: item.barColor,
                }}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
