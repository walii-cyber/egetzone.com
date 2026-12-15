import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Lock,
  Unlock,
  RotateCcw,
  Infinity as InfinityIcon,
  Shuffle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getStage } from '../game/generator';
import { LEVELS } from '../game/levels';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, LevelDef, SaveData } from '../game/types';

interface LevelSelectProps {
  save: SaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
  onUnlockAll: () => void;
  onResetSave: () => void;
}

function StageBlueprint({ level }: { level: LevelDef }) {
  const pal = level.palette;
  return (
    <svg
      viewBox={`0 0 ${LOGICAL_WIDTH} ${LOGICAL_HEIGHT}`}
      className="w-full h-auto aspect-video rounded border border-white/10 block"
      style={{ backgroundColor: pal.bg }}
      aria-hidden="true"
    >
      {level.platforms
        .filter((p) => !p.initiallyHidden)
        .map((p) => (
          <rect
            key={p.id}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            fill={p.kind === 'bounce' ? '#EA580C' : pal.solid}
            opacity={p.kind === 'crumble' ? 0.78 : 1}
          />
        ))}

      {level.spikes
        .filter((s) => !s.initiallyHidden)
        .map((s) => (
          <rect key={s.id} x={s.x} y={s.y} width={s.w} height={s.h} fill={pal.hazard} />
        ))}

      {level.saws
        .filter((s) => !s.initiallyHidden)
        .map((s) => (
          <circle key={s.id} cx={s.cx} cy={s.cy} r={s.r} fill={pal.hazard} />
        ))}

      {level.crushers.map((c) => (
        <rect key={c.id} x={c.x} y={c.y} width={c.w} height={c.h} fill={pal.solid} />
      ))}

      {level.doors.map((d) => (
        <rect
          key={d.id}
          x={d.x}
          y={d.y}
          width={d.w}
          height={d.h}
          fill={d.startsLocked ? '#6B7280' : '#F59E0B'}
        />
      ))}

      <rect x={level.spawn.x} y={level.spawn.y} width={22} height={28} fill={pal.accent} />
    </svg>
  );
}

export function LevelSelect({
  save,
  onSelectLevel,
  onBack,
  onUnlockAll,
  onResetSave,
}: LevelSelectProps) {
  const [tab, setTab] = useState<'story' | 'endless'>(
    save.unlockedLevel > LEVELS.length ? 'endless' : 'story'
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [endlessPage, setEndlessPage] = useState<number>(0);
  const [jumpValue, setJumpValue] = useState<string>('');

  const chapters = [1, 2, 3, 4].map((ch) => {
    const levels = LEVELS.filter((l) => l.chapter === ch);
    return {
      chapter: ch,
      title: levels[0]?.chapterName ?? `Chapter ${ch}`,
      palette: levels[0]?.palette,
      levels,
    };
  });

  const endlessStartId = LEVELS.length + 1 + endlessPage * 12;
  const endlessLevels = Array.from({ length: 12 }, (_, idx) =>
    getStage(endlessStartId + idx)
  );
  const highestEndless = Math.max(LEVELS.length + 1, save.unlockedLevel);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(jumpValue, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    const clamped = Math.min(99999, Math.max(1, parsed));
    onSelectLevel(clamped);
  };

  const handleRandomEndless = () => {
    const randId = LEVELS.length + 1 + Math.floor(Math.random() * 900);
    onSelectLevel(randId);
  };

  return (
    <div className="min-h-screen bg-[#0C0E14] text-[#F7F3EA]">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-6 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#98A0B3] hover:text-[#F7F3EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {/* Functional Tab Switch */}
        <div className="flex items-center gap-1 p-1 bg-[#161A25] border border-white/10 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('story')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'story'
                ? 'bg-[#F7F3EA] text-[#0C0E14]'
                : 'text-[#98A0B3] hover:text-[#F7F3EA]'
            }`}
          >
            Story (01–16)
          </button>
          <button
            type="button"
            onClick={() => setTab('endless')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'endless'
                ? 'bg-[#F04438] text-white'
                : 'text-[#98A0B3] hover:text-[#F7F3EA]'
            }`}
          >
            <InfinityIcon className="w-3.5 h-3.5" />
            <span>Endless (17–∞)</span>
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!save.allUnlocked && save.unlockedLevel < LEVELS.length && (
            <button
              type="button"
              onClick={onUnlockAll}
              className="px-3 py-1.5 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/12 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock All</span>
            </button>
          )}
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetSave();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#F04438] hover:bg-[#DC2626] text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 text-xs text-[#98A0B3] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 text-xs font-medium text-[#98A0B3] hover:text-[#F7F3EA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </header>

      <main className="w-full max-w-6xl mx-auto px-6 py-10 space-y-12">
        {tab === 'story' ? (
          chapters.map((ch) => (
            <section key={ch.chapter} className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  {ch.palette && (
                    <span
                      className="w-3 h-6 rounded-sm border border-white/15 shrink-0"
                      style={{ backgroundColor: ch.palette.accent }}
                      aria-hidden="true"
                    />
                  )}
                  <h2 className="font-display text-xl font-bold text-[#F7F3EA]">
                    0{ch.chapter}. {ch.title}
                  </h2>
                </div>
                <span className="text-xs font-mono-num text-[#98A0B3]">
                  {ch.levels.filter((l) => save.clearedLevels.includes(l.id)).length} / {ch.levels.length} Cleared
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {ch.levels.map((lvl) => {
                  const isUnlocked = save.allUnlocked || lvl.id <= save.unlockedLevel;
                  const isCleared = save.clearedLevels.includes(lvl.id);
                  const deaths = save.deathsByLevel[lvl.id] ?? 0;
                  const best = save.bestTimeByLevel[lvl.id];

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => onSelectLevel(lvl.id)}
                      className={`group text-left p-3.5 rounded-lg border transition-colors flex flex-col justify-between gap-3.5 ${
                        isUnlocked
                          ? 'bg-[#161A25] hover:bg-[#1D2230] border-white/10 hover:border-white/25 cursor-pointer'
                          : 'bg-[#12151E] border-white/5 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="relative">
                        <StageBlueprint level={lvl} />
                        {!isUnlocked && (
                          <div className="absolute inset-0 bg-black/55 rounded flex items-center justify-center">
                            <Lock className="w-5 h-5 text-[#D4D4D8]" />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-mono-num text-[#98A0B3]">
                              Stage {String(lvl.id).padStart(2, '0')}
                            </div>
                            <div className="font-display text-base font-bold text-[#F7F3EA] group-hover:text-white">
                              {lvl.name}
                            </div>
                          </div>
                          {isCleared && (
                            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                          )}
                        </div>

                        <div className="text-xs font-mono-num text-[#98A0B3] flex items-center gap-2">
                          <span>Deaths: {deaths}</span>
                          {best !== undefined && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Best: {best.toFixed(1)}s</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <section className="space-y-6">
            {/* Endless Control Strip */}
            <div className="bg-[#161A25] border border-white/10 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1">
                <div className="text-xs font-mono-num text-[#F59E0B]">
                  Infinite Procedural Gauntlet · Highest Reached: Stage {highestEndless}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">
                  Endless Trials
                </h2>
                <p className="text-sm text-[#98A0B3]">
                  Every stage from 17 onward is deterministically generated with verified trap combinations and escalating speed.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={99999}
                    value={jumpValue}
                    onChange={(e) => setJumpValue(e.target.value)}
                    placeholder="Stage #"
                    aria-label="Jump to stage number"
                    className="w-24 px-3 py-2 text-xs font-mono-num bg-[#0C0E14] border border-white/15 rounded-md text-[#F7F3EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#F59E0B]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-[#F7F3EA] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Go
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleRandomEndless}
                  className="px-4 py-2 text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/15 text-[#F7F3EA] rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random Stage</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectLevel(highestEndless)}
                  className="px-4 py-2 text-xs font-semibold bg-[#F04438] hover:bg-[#DC2626] text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Play Stage {highestEndless}
                </button>
              </div>
            </div>

            {/* Pagination header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="text-sm font-mono-num text-[#D4D4D8]">
                Stages {endlessStartId} – {endlessStartId + 11}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={endlessPage === 0}
                  onClick={() => setEndlessPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1.5 text-xs bg-[#161A25] border border-white/10 rounded-md text-[#D4D4D8] disabled:opacity-35 hover:border-white/25 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev 12</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEndlessPage((p) => p + 1)}
                  className="px-2.5 py-1.5 text-xs bg-[#161A25] border border-white/10 rounded-md text-[#D4D4D8] hover:border-white/25 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Next 12</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Endless Stage Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {endlessLevels.map((lvl) => {
                const isCleared = save.clearedLevels.includes(lvl.id);
                const deaths = save.deathsByLevel[lvl.id] ?? 0;
                const best = save.bestTimeByLevel[lvl.id];

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(lvl.id)}
                    className="group text-left p-3.5 rounded-lg border bg-[#161A25] hover:bg-[#1D2230] border-white/10 hover:border-white/25 transition-colors flex flex-col justify-between gap-3.5 cursor-pointer"
                  >
                    <StageBlueprint level={lvl} />

                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono-num text-[#F59E0B]">
                            Stage {lvl.id}
                          </div>
                          <div className="font-display text-base font-bold text-[#F7F3EA] group-hover:text-white">
                            {lvl.name}
                          </div>
                        </div>
                        {isCleared && (
                          <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />
                        )}
                      </div>

                      <div className="text-xs font-mono-num text-[#98A0B3] flex items-center gap-2">
                        <span>Deaths: {deaths}</span>
                        {best !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Best: {best.toFixed(1)}s</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
