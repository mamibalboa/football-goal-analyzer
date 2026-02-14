import { TrendingUp, TrendingDown } from 'lucide-react';

interface ProbabilityBarProps {
  label: string;
  baseValue: number;
  aiValue: number;
  threshold: string;
}

export function ProbabilityBar({ label, baseValue, aiValue, threshold }: ProbabilityBarProps) {
  const basePercent = Math.round(baseValue * 100);
  const aiPercent = Math.round(aiValue * 100);
  const difference = aiPercent - basePercent;
  
  // Determine color based on probability
  const getBarColor = (value: number) => {
    if (value >= 0.7) return 'probability-bar-fill';
    if (value >= 0.45) return 'probability-bar-fill-medium';
    return 'probability-bar-fill-low';
  };

  const getTextColor = (value: number) => {
    if (value >= 0.7) return 'text-green-400';
    if (value >= 0.45) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-300 font-medium">{label}</span>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-xs">Base: {basePercent}%</span>
          <div className="flex items-center gap-1">
            <span className={`font-bold ${getTextColor(aiValue)}`}>{aiPercent}%</span>
            {difference !== 0 && (
              <span className={`text-xs flex items-center ${difference > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {difference > 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {Math.abs(difference)}%
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Base probability bar (background) */}
      <div className="relative h-3 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="absolute h-full bg-slate-600 rounded-full transition-all duration-500"
          style={{ width: `${basePercent}%` }}
        />
        
        {/* AI adjusted probability bar (foreground) */}
        <div 
          className={`absolute h-full rounded-full transition-all duration-500 ${getBarColor(aiValue)}`}
          style={{ width: `${aiPercent}%` }}
        />
      </div>
      
      {/* Threshold marker */}
      <div className="flex justify-between text-xs text-slate-500">
        <span>0%</span>
        <span className="text-slate-400">Threshold: {threshold}</span>
        <span>100%</span>
      </div>
    </div>
  );
}
