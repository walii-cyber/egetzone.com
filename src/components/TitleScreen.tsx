import { useState } from 'react';
import { Play, Grid3X3, Volume2, VolumeX, ArrowUpRight, Infinity as InfinityIcon } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { SaveData } from '../game/types';
import { Hero3DScene } from './Hero3DScene';
import { LiveTrapDemo } from './LiveTrapDemo';

interface TitleScreenProps {
  save: SaveData;
  onStartContinue: () => void;
  onStartEndless: () => void;
  onSelectChapterLevel: (levelId: number) => void;
  onOpenLevels: () => void;
  onToggleMute: () => void;
}

const CHAPTER_INFO = [
  {
    num: 1,
    title: 'False Security',
    swatch: '#F3EDE0',
    accent: '#EA580C',
    summary: 'Drop-away floors, ceiling crushers, and timid exit doors.',
  },
  {
    num: 2,
    title: 'Kinetic Betrayal',
    swatch: '#E2E9F0',
    accent: '#D97706',
    summary: 'Rigged bounce pads, rushing saws, and twin decoy exits.',
  },
  {
    num: 3,
    title: 'Mind Games',
    swatch: '#F1E5CC',
    accent: '#2563EB',
    summary: 'Reversed controls, inverted gravity, and chasing blades.',
  },
  {
    num: 4,
    title: 'Final Torment',
    swatch: '#1E222D',
    accent: '#F43F5E',
    summary: 'Micro-ledges, pitch-dark spotlights, and double bluffs.',
  },
];

export function TitleScreen({
  save,
  onStartContinue,
  onStartEndless,
  onSelectChapterLevel,
  onOpenLevels,
  onToggleMute,
}: TitleScreenProps) {
  const [previewMode, setPreviewMode] = useState<'3d' | '2d'>('3d');
  const clearedCount = save.clearedLevels.length;
  const continueLevel = Math.max(1, save.unlockedLevel);
  const hasProgress = clearedCount > 0 || save.totalDeaths > 0;
  const endlessStage = Math.max(LEVELS.length + 1, save.unlockedLevel);

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0E14] text-[#F7F3EA] relative overflow-x-hidden">
      {/* Subtle layered studio illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(240,68,56,0.09),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.07),transparent_55%)]"
      />

      {/* Clean 3-zone Top Bar Contract */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-white/10">
        <span className="font-display text-xl font-extrabold tracking-tight text-[#F7F3EA] whitespace-nowrap shrink-0">
          Die Again
        </span>

        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#98A0B3]">
          <button
            type="button"
            onClick={onOpenLevels}
            className="hover:text-[#F7F3EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Stage Atlas
          </button>
          <button
            type="button"
            onClick={onStartEndless}
            className="hover:text-[#F7F3EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Endless Mode
          </button>
          <a
            href="#chapters"
            className="hover:text-[#F7F3EA] transition-colors whitespace-nowrap shrink-0"
          >
            Chapters
          </a>
          <button
            type="button"
            onClick={onToggleMute}
            className="hover:text-[#F7F3EA] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{save.muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </nav>

        <button
          type="button"
          onClick={onStartContinue}
          className="px-4 py-2 text-sm font-semibold bg-[#F04438] hover:bg-[#DC2626] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {hasProgress ? `Continue Stage ${continueLevel}` : 'Play Now'}
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-14 space-y-16">
        {/* Asymmetric Hero Showcase */}
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#98A0B3] font-mono-num">
                <span>16 Story Stages</span>
                <span aria-hidden="true">·</span>
                <span>Unlimited Endless</span>
                <span aria-hidden="true">·</span>
                <span>Zero Mercy</span>
              </div>

              <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight leading-[1.02] text-[#F7F3EA] [text-wrap:balance]">
                The floor lies. Trust nothing.
              </h1>

              <p className="text-base sm:text-lg text-[#B5BCCB] max-w-lg leading-relaxed">
                A razor-sharp precision platformer packed with collapsing bridges, ambush spikes, shy exit doors, and endless procedural gauntlets you outsmart one death at a time.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onStartContinue}
                  className="px-6 py-3 bg-[#F7F3EA] hover:bg-white text-[#0C0E14] font-semibold text-sm rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F04438]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{hasProgress ? `Continue Stage ${continueLevel}` : 'Start Stage 1'}</span>
                </button>

                <button
                  type="button"
                  onClick={onStartEndless}
                  className="px-5 py-3 bg-[#F04438]/15 hover:bg-[#F04438]/25 border border-[#F04438]/40 text-[#F7F3EA] font-semibold text-sm rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F04438]"
                >
                  <InfinityIcon className="w-4 h-4 text-[#F59E0B]" />
                  <span>Endless Stage {endlessStage}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/12 text-[#F7F3EA] font-medium text-sm rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Grid3X3 className="w-4 h-4" />
                  <span>Atlas</span>
                </button>
              </div>
            </div>

            {/* Clean Architectural Metrics Strip */}
            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-[#98A0B3]">Highest Stage</div>
                <div className="font-mono-num text-xl font-bold text-[#F7F3EA] mt-0.5">
                  Stage {String(save.unlockedLevel).padStart(2, '0')}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#98A0B3]">Total Deaths</div>
                <div className="font-mono-num text-xl font-bold text-[#F04438] mt-0.5">
                  {save.totalDeaths}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#98A0B3]">Cleared</div>
                <div className="font-mono-num text-xl font-bold text-[#10B981] mt-0.5">
                  {clearedCount}
                </div>
              </div>
            </div>
          </div>

          {/* 3D Interactive Diorama / Trap Sim Showcase */}
          <div className="lg:col-span-6">
            {previewMode === '3d' ? (
              <div className="bg-[#161A25] rounded-xl p-4 sm:p-5 border border-white/10 shadow-[0_28px_70px_rgba(0,0,0,0.6)] h-full flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-mono-num text-[#98A0B3]">
                    3D STAGE DIORAMA
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-[#0C0E14] border border-white/10 rounded-md">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('3d')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#F7F3EA] text-[#0C0E14] rounded cursor-pointer"
                    >
                      3D View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('2d')}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#98A0B3] hover:text-[#F7F3EA] rounded cursor-pointer"
                    >
                      Trap Sim
                    </button>
                  </div>
                </div>

                <Hero3DScene />

                <div className="flex items-center justify-between text-xs text-[#98A0B3]">
                  <span>Move cursor over diorama to inspect depth.</span>
                  <span className="font-mono-num text-[#D4D4D8]">260ms Respawn</span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col">
                <div className="flex justify-end mb-2">
                  <div className="flex items-center gap-1 p-0.5 bg-[#161A25] border border-white/10 rounded-md">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('3d')}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#98A0B3] hover:text-[#F7F3EA] rounded cursor-pointer"
                    >
                      3D View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('2d')}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#F7F3EA] text-[#0C0E14] rounded cursor-pointer"
                    >
                      Trap Sim
                    </button>
                  </div>
                </div>
                <div className="flex-1">
                  <LiveTrapDemo />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4 Story Chapters + Endless Trials */}
        <section id="chapters" className="space-y-5 pt-4 border-t border-white/10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#F7F3EA]">
              Worlds & Endless Gauntlet
            </h2>
            <button
              type="button"
              onClick={onOpenLevels}
              className="text-xs font-medium text-[#98A0B3] hover:text-[#F7F3EA] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse Stage Atlas</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CHAPTER_INFO.map((ch) => {
              const chLevels = LEVELS.filter((l) => l.chapter === ch.num);
              const firstId = chLevels[0]?.id ?? 1;
              const unlockedInChapter = chLevels.some(
                (l) => save.allUnlocked || l.id <= save.unlockedLevel
              );
              const chCleared = chLevels.filter((l) =>
                save.clearedLevels.includes(l.id)
              ).length;
              const nextPlayable =
                chLevels.find(
                  (l) =>
                    (save.allUnlocked || l.id <= save.unlockedLevel) &&
                    !save.clearedLevels.includes(l.id)
                )?.id ?? firstId;

              return (
                <button
                  key={ch.num}
                  type="button"
                  disabled={!unlockedInChapter}
                  onClick={() => onSelectChapterLevel(nextPlayable)}
                  className={`group text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-4 ${
                    unlockedInChapter
                      ? 'bg-[#161A25] hover:bg-[#1D2230] border-white/10 hover:border-white/25 cursor-pointer'
                      : 'bg-[#12151E] border-white/5 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-num text-[#98A0B3]">
                        Ch. 0{ch.num}
                      </span>
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <span
                          className="w-3.5 h-3.5 rounded-xs border border-white/20"
                          style={{ backgroundColor: ch.swatch }}
                        />
                        <span
                          className="w-1.5 h-3.5 rounded-xs"
                          style={{ backgroundColor: ch.accent }}
                        />
                      </div>
                    </div>

                    <div className="font-display text-base font-bold text-[#F7F3EA] group-hover:text-white">
                      {ch.title}
                    </div>

                    <p className="text-xs text-[#98A0B3] leading-relaxed">
                      {ch.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono-num text-[#98A0B3]">
                    <span>
                      {chCleared}/{chLevels.length}
                    </span>
                    <span className={unlockedInChapter ? 'text-[#F7F3EA]' : ''}>
                      {unlockedInChapter ? `Stage ${nextPlayable}` : 'Locked'}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Endless Card */}
            <button
              type="button"
              onClick={onStartEndless}
              className="group text-left p-4 rounded-lg border border-[#F59E0B]/30 bg-[#181B27] hover:bg-[#1F2333] hover:border-[#F59E0B]/60 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-num text-[#F59E0B]">
                    Endless
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-3.5 h-3.5 rounded-xs bg-[#DFEAE2] border border-white/20" />
                    <span className="w-1.5 h-3.5 rounded-xs bg-[#0D9488]" />
                  </div>
                </div>

                <div className="font-display text-base font-bold text-[#F7F3EA] group-hover:text-white">
                  Infinite Trials
                </div>

                <p className="text-xs text-[#98A0B3] leading-relaxed">
                  Unlimited procedurally composed trap gauntlets scaling indefinitely.
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono-num text-[#F59E0B]">
                <span>17 – ∞</span>
                <span className="text-[#F7F3EA]">Stage {endlessStage}</span>
              </div>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
