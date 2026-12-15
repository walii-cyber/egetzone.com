import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Grid3X3,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { LevelSelect } from './components/LevelSelect';
import { PauseModal, VictoryScreen } from './components/Overlays';
import { StageClear3D } from './components/StageClear3D';
import { TitleScreen } from './components/TitleScreen';
import { getStage } from './game/generator';
import { LEVELS } from './game/levels';
import { sound } from './game/sound';
import { loadSaveData, resetSaveData, writeSaveData } from './game/storage';
import { GameState, LevelDef, SaveData } from './game/types';

function isMilestoneStage(stageId: number): boolean {
  if (stageId === 2 || stageId === 4 || stageId === 8 || stageId === 12) return true;
  if (stageId > LEVELS.length && (stageId - LEVELS.length) % 4 === 0) return true;
  return false;
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const initial = loadSaveData();
    sound.muted = initial.muted;
    return initial;
  });

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [restartNonce, setRestartNonce] = useState<number>(0);
  const [stageDeaths, setStageDeaths] = useState<number>(0);
  const [runDeaths, setRunDeaths] = useState<number>(0);
  const [deathQuip, setDeathQuip] = useState<string>('');
  const [clearToast, setClearToast] = useState<string | null>(null);
  const [milestoneModal, setMilestoneModal] = useState<{
    level: LevelDef;
    clearTimeSec: number;
    deaths: number;
  } | null>(null);

  const touchInputRef = useRef({ left: false, right: false, jump: false });
  const timerElRef = useRef<HTMLSpanElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const currentLevel = getStage(currentLevelId);
  const isEndless = currentLevelId > LEVELS.length;

  useEffect(() => {
    sound.muted = save.muted;
    writeSaveData(save);
  }, [save]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const startLevel = useCallback((levelId: number, keepToast = false) => {
    setCurrentLevelId(levelId);
    setStageDeaths(0);
    setDeathQuip('');
    if (!keepToast) setClearToast(null);
    setMilestoneModal(null);
    setRestartNonce((n) => n + 1);
    setGameState('PLAYING');
  }, []);

  const handleStartContinue = useCallback(() => {
    const target = Math.max(1, save.unlockedLevel);
    setRunDeaths(0);
    startLevel(target);
  }, [save.unlockedLevel, startLevel]);

  const handleStartEndless = useCallback(() => {
    const target = Math.max(LEVELS.length + 1, save.unlockedLevel);
    setRunDeaths(0);
    startLevel(target);
  }, [save.unlockedLevel, startLevel]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleDeath = useCallback(
    (quip: string) => {
      setDeathQuip(quip);
      setStageDeaths((d) => d + 1);
      setRunDeaths((d) => d + 1);
      setSave((prev) => ({
        ...prev,
        totalDeaths: prev.totalDeaths + 1,
        deathsByLevel: {
          ...prev.deathsByLevel,
          [currentLevelId]: (prev.deathsByLevel[currentLevelId] ?? 0) + 1,
        },
      }));
    },
    [currentLevelId]
  );

  const handleLevelClear = useCallback(
    (clearSec: number) => {
      setSave((prev) => {
        const nextUnlocked = Math.max(prev.unlockedLevel, currentLevelId + 1);
        const cleared = prev.clearedLevels.includes(currentLevelId)
          ? prev.clearedLevels
          : [...prev.clearedLevels, currentLevelId];
        const prevBest = prev.bestTimeByLevel[currentLevelId];
        const nextBest =
          prevBest === undefined ? clearSec : Math.min(prevBest, clearSec);

        return {
          ...prev,
          unlockedLevel: nextUnlocked,
          clearedLevels: cleared,
          bestTimeByLevel: {
            ...prev.bestTimeByLevel,
            [currentLevelId]: nextBest,
          },
        };
      });

      if (currentLevelId === LEVELS.length) {
        setGameState('GAME_COMPLETE');
        return;
      }

      if (isMilestoneStage(currentLevelId)) {
        setMilestoneModal({
          level: currentLevel,
          clearTimeSec: clearSec,
          deaths: stageDeaths,
        });
        return;
      }

      // Snappy celebration toast on regular stage clears
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      setClearToast(`Stage ${String(currentLevelId).padStart(2, '0')} Cleared in ${clearSec.toFixed(1)}s`);
      toastTimeoutRef.current = window.setTimeout(() => {
        setClearToast(null);
      }, 2200);

      startLevel(currentLevelId + 1, true);
    },
    [currentLevel, currentLevelId, stageDeaths, startLevel]
  );

  const handleSkipLevel = useCallback(() => {
    const nextId = currentLevelId + 1;
    setSave((prev) => ({
      ...prev,
      unlockedLevel: Math.max(prev.unlockedLevel, nextId),
    }));
    startLevel(nextId);
  }, [currentLevelId, startLevel]);

  const handleQuickRestart = useCallback(() => {
    setDeathQuip('');
    setRestartNonce((n) => n + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (milestoneModal) return;
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, [milestoneModal]);

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        save={save}
        onStartContinue={handleStartContinue}
        onStartEndless={handleStartEndless}
        onSelectChapterLevel={(id) => {
          setRunDeaths(0);
          startLevel(id);
        }}
        onOpenLevels={() => setGameState('LEVEL_SELECT')}
        onToggleMute={handleToggleMute}
      />
    );
  }

  if (gameState === 'LEVEL_SELECT') {
    return (
      <LevelSelect
        save={save}
        onSelectLevel={(id) => {
          setRunDeaths(0);
          startLevel(id);
        }}
        onBack={() => setGameState('TITLE_MENU')}
        onUnlockAll={() => setSave((prev) => ({ ...prev, allUnlocked: true }))}
        onResetSave={() => setSave(resetSaveData())}
      />
    );
  }

  if (gameState === 'GAME_COMPLETE') {
    return (
      <VictoryScreen
        save={save}
        runDeaths={runDeaths}
        onContinueEndless={() => {
          setRunDeaths(0);
          startLevel(LEVELS.length + 1);
        }}
        onPlayAgain={() => {
          setRunDeaths(0);
          startLevel(1);
        }}
        onStageSelect={() => setGameState('LEVEL_SELECT')}
        onMainMenu={() => setGameState('TITLE_MENU')}
      />
    );
  }

  const windowStart = isEndless
    ? LEVELS.length + 1 + Math.floor((currentLevelId - LEVELS.length - 1) / 16) * 16
    : 1;
  const railStageIds = Array.from({ length: 16 }, (_, idx) => windowStart + idx);

  return (
    <div className="min-h-screen bg-[#0C0E14] text-[#F7F3EA] flex flex-col relative overflow-x-hidden">
      {/* Chapter-reactive subtle studio backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${currentLevel.palette.accent}18 0%, transparent 62%)`,
        }}
      />

      {/* Compact Top Console Header */}
      <header className="relative z-10 w-full max-w-[1140px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => setGameState('TITLE_MENU')}
          className="font-display text-lg font-extrabold tracking-tight text-[#F7F3EA] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Die Again
        </button>

        <div className="hidden sm:flex items-center gap-2.5 text-xs text-[#98A0B3] font-mono-num truncate">
          <span className={isEndless ? 'text-[#F59E0B] font-semibold' : 'text-[#D4D4D8] font-medium'}>
            {isEndless
              ? `Endless · Trial #${currentLevelId - LEVELS.length}`
              : `Ch.0${currentLevel.chapter} · ${currentLevel.chapterName}`}
          </span>
          <span aria-hidden="true">/</span>
          <span className="text-[#F7F3EA] font-semibold">
            Stage {String(currentLevel.id).padStart(2, '0')}: {currentLevel.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#F04438] font-semibold">
            {stageDeaths} {stageDeaths === 1 ? 'death' : 'deaths'}
          </span>
          <span aria-hidden="true">·</span>
          <span ref={timerElRef}>0.0s</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(stageDeaths >= 8 || isEndless) && (
            <button
              type="button"
              onPointerDown={handleSkipLevel}
              className="px-3 py-1.5 text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/12 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Advance to next stage"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Next</span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={handleQuickRestart}
            aria-label="Restart Stage"
            title="Restart Stage (R)"
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-[#D4D4D8] hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={save.muted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-[#D4D4D8] hover:text-white cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setGameState('LEVEL_SELECT')}
            aria-label="Stage Atlas"
            title="Stage Atlas"
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-[#D4D4D8] hover:text-white cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onPointerDown={handleTogglePause}
            aria-label="Pause"
            title="Pause (Esc)"
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-[#D4D4D8] hover:text-white cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Drafting Stage Frame */}
      <main className="relative z-10 flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-6 pb-6 flex flex-col items-center justify-center gap-3">
        {/* Compact mobile stage line */}
        <div className="sm:hidden w-full flex items-center justify-between text-xs font-mono-num text-[#98A0B3]">
          <span>
            Stage {String(currentLevel.id).padStart(2, '0')} · {currentLevel.name}
          </span>
          <span className="text-[#F04438] font-semibold">{stageDeaths} deaths</span>
        </div>

        {/* Architectural Bezel Container */}
        <div className="w-full max-w-[1060px] bg-[#161A25] p-2 sm:p-3 rounded-xl border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.7)] space-y-2.5 relative">
          {clearToast && (
            <div className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 bg-[#0C0E14]/90 border border-emerald-400/50 text-emerald-300 text-xs font-mono-num font-semibold rounded-md shadow-lg animate-[fadeIn_160ms_ease-out]">
              {clearToast}
            </div>
          )}

          <GameCanvas
            level={currentLevel}
            paused={gameState === 'PAUSED' || Boolean(milestoneModal)}
            restartNonce={restartNonce}
            touchInputRef={touchInputRef}
            timerElRef={timerElRef}
            onDeath={handleDeath}
            onLevelClear={handleLevelClear}
            onQuickRestart={handleQuickRestart}
            onTogglePause={handleTogglePause}
          />

          {/* Interactive Progress Rail + Death Quip / Keycap Strip */}
          <div className="px-1 pt-0.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs min-h-4 flex items-center gap-2">
              <span className={deathQuip ? 'text-[#FB7185] font-medium' : 'text-[#98A0B3]'}>
                {deathQuip || currentLevel.subtitle}
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4">
              <div className="flex items-center gap-1" aria-label="Stage progress track">
                {railStageIds.map((stageId) => {
                  const isCurrent = stageId === currentLevelId;
                  const isCleared = save.clearedLevels.includes(stageId);
                  const isUnlocked =
                    isEndless || save.allUnlocked || stageId <= save.unlockedLevel;

                  return (
                    <button
                      key={stageId}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => startLevel(stageId)}
                      title={`Stage ${stageId}`}
                      className={`h-2 rounded-xs transition-all ${
                        isCurrent
                          ? 'w-5 bg-[#F7F3EA]'
                          : isCleared
                            ? 'w-2.5 bg-emerald-500/80 hover:bg-emerald-400 cursor-pointer'
                            : isUnlocked
                              ? 'w-2.5 bg-white/30 hover:bg-white/60 cursor-pointer'
                              : 'w-2 bg-white/10 cursor-not-allowed'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-mono-num text-[#98A0B3]">
                <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/15 rounded text-[#D4D4D8]">
                  A/D
                </kbd>
                <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/15 rounded text-[#D4D4D8]">
                  Space / Click
                </kbd>
                <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/15 rounded text-[#D4D4D8]">
                  R
                </kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Touch Controls for Mobile / Tablet */}
        <div className="w-full max-w-[1060px] flex md:hidden items-center justify-between pt-1 select-none">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Move Left"
              onPointerDown={() => {
                touchInputRef.current.left = true;
              }}
              onPointerUp={() => {
                touchInputRef.current.left = false;
              }}
              onPointerCancel={() => {
                touchInputRef.current.left = false;
              }}
              onPointerLeave={() => {
                touchInputRef.current.left = false;
              }}
              className="w-16 h-14 bg-white/10 active:bg-white/25 border border-white/15 rounded-lg flex items-center justify-center text-white touch-none"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              onPointerDown={() => {
                touchInputRef.current.right = true;
              }}
              onPointerUp={() => {
                touchInputRef.current.right = false;
              }}
              onPointerCancel={() => {
                touchInputRef.current.right = false;
              }}
              onPointerLeave={() => {
                touchInputRef.current.right = false;
              }}
              className="w-16 h-14 bg-white/10 active:bg-white/25 border border-white/15 rounded-lg flex items-center justify-center text-white touch-none"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Jump"
            onPointerDown={() => {
              touchInputRef.current.jump = true;
            }}
            onPointerUp={() => {
              touchInputRef.current.jump = false;
            }}
            onPointerCancel={() => {
              touchInputRef.current.jump = false;
            }}
            onPointerLeave={() => {
              touchInputRef.current.jump = false;
            }}
            className="w-24 h-14 bg-[#F04438] active:bg-[#DC2626] rounded-lg flex items-center justify-center text-white font-semibold text-sm touch-none"
          >
            <ArrowUp className="w-6 h-6" />
          </button>
        </div>
      </main>

      {gameState === 'PAUSED' && (
        <PauseModal
          levelName={currentLevel.name}
          levelNumber={currentLevel.id}
          onResume={() => setGameState('PLAYING')}
          onRestart={() => {
            setGameState('PLAYING');
            handleQuickRestart();
          }}
          onStageSelect={() => setGameState('LEVEL_SELECT')}
          onMainMenu={() => setGameState('TITLE_MENU')}
        />
      )}

      {milestoneModal && (
        <StageClear3D
          clearedLevel={milestoneModal.level}
          clearTimeSec={milestoneModal.clearTimeSec}
          stageDeaths={milestoneModal.deaths}
          onContinue={() => startLevel(milestoneModal.level.id + 1)}
          onReplay={() => startLevel(milestoneModal.level.id)}
        />
      )}
    </div>
  );
}
