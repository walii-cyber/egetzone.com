import { RotateCcw, Play, Grid3X3, Home, Infinity as InfinityIcon } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { SaveData } from '../game/types';

interface PauseModalProps {
  levelName: string;
  levelNumber: number;
  onResume: () => void;
  onRestart: () => void;
  onStageSelect: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  levelName,
  levelNumber,
  onResume,
  onRestart,
  onStageSelect,
  onMainMenu,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#161A25] border border-white/15 rounded-lg p-6 space-y-5 shadow-2xl">
        <div>
          <div className="text-xs font-mono-num text-[#98A0B3]">
            Stage {String(levelNumber).padStart(2, '0')} · Paused
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F7F3EA] mt-1">
            {levelName}
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full px-4 py-2.5 bg-[#F7F3EA] hover:bg-white text-[#0C0E14] font-semibold text-sm rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[#F7F3EA] font-medium text-sm rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Stage</span>
          </button>

          <button
            type="button"
            onClick={onStageSelect}
            className="w-full px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[#F7F3EA] font-medium text-sm rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4" />
            <span>Stage Atlas</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full px-4 py-2 text-[#98A0B3] hover:text-[#F7F3EA] font-medium text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Title Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryScreenProps {
  save: SaveData;
  runDeaths: number;
  onContinueEndless: () => void;
  onPlayAgain: () => void;
  onStageSelect: () => void;
  onMainMenu: () => void;
}

export function VictoryScreen({
  save,
  runDeaths,
  onContinueEndless,
  onPlayAgain,
  onStageSelect,
  onMainMenu,
}: VictoryScreenProps) {
  const totalBest = Object.values(save.bestTimeByLevel).reduce((acc, v) => acc + v, 0);

  return (
    <div className="min-h-screen bg-[#0C0E14] text-[#F7F3EA] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-[#161A25] border border-white/15 rounded-lg p-8 space-y-6 shadow-2xl">
        <div className="space-y-2">
          <div className="text-xs font-mono-num text-[#F59E0B]">
            Story Campaign Complete · {LEVELS.length} / {LEVELS.length} Cleared
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#F7F3EA]">
            You survived every lie.
          </h1>
          <p className="text-sm text-[#B5BCCB] leading-relaxed">
            All 16 handcrafted stages conquered. Ready to see how far you can go in the unlimited Endless Trials?
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/10">
          <div>
            <div className="text-xs text-[#98A0B3]">This Run</div>
            <div className="font-mono-num text-xl font-bold text-[#F7F3EA] mt-0.5">
              {runDeaths} deaths
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A0B3]">All-Time</div>
            <div className="font-mono-num text-xl font-bold text-[#F04438] mt-0.5">
              {save.totalDeaths} deaths
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A0B3]">Best Sum</div>
            <div className="font-mono-num text-xl font-bold text-[#F7F3EA] mt-0.5">
              {totalBest.toFixed(1)}s
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onContinueEndless}
            className="px-5 py-2.5 bg-[#F04438] hover:bg-[#DC2626] text-white font-semibold text-sm rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <InfinityIcon className="w-4 h-4" />
            <span>Enter Endless Stage 17</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-4 py-2.5 bg-[#F7F3EA] hover:bg-white text-[#0C0E14] font-semibold text-sm rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Replay Stage 1
          </button>
          <button
            type="button"
            onClick={onStageSelect}
            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[#F7F3EA] font-medium text-sm rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Stage Atlas
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="px-3 py-2.5 text-sm text-[#98A0B3] hover:text-[#F7F3EA] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
