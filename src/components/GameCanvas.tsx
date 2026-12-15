import { useEffect, useRef } from 'react';
import { GameEngine, InputState } from '../game/engine';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, LevelDef } from '../game/types';

interface GameCanvasProps {
  level: LevelDef;
  paused: boolean;
  restartNonce: number;
  touchInputRef: React.MutableRefObject<{ left: boolean; right: boolean; jump: boolean }>;
  timerElRef: React.RefObject<HTMLSpanElement | null>;
  onDeath: (quip: string) => void;
  onLevelClear: (elapsedSec: number) => void;
  onQuickRestart: () => void;
  onTogglePause: () => void;
}

export function GameCanvas({
  level,
  paused,
  restartNonce,
  touchInputRef,
  timerElRef,
  onDeath,
  onLevelClear,
  onQuickRestart,
  onTogglePause,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const callbacksRef = useRef({ onDeath, onLevelClear, onQuickRestart, onTogglePause });
  callbacksRef.current = { onDeath, onLevelClear, onQuickRestart, onTogglePause };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    engineRef.current = new GameEngine(
      level,
      {
        onDeath: (quip) => callbacksRef.current.onDeath(quip),
        onLevelClear: (sec) => callbacksRef.current.onLevelClear(sec),
        onBanner: () => {},
      },
      prefersReduced
    );
    if (timerElRef.current) {
      timerElRef.current.textContent = '0.0s';
    }
  }, [level, restartNonce, timerElRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const keys = {
      left: false,
      right: false,
      jumpHeld: false,
      jumpJustPressed: false,
    };
    let prevTouchJump = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keys.left = true;
      if (k === 'arrowright' || k === 'd') keys.right = true;
      if (k === 'arrowup' || k === 'w' || e.code === 'Space') {
        keys.jumpHeld = true;
        keys.jumpJustPressed = true;
      }
      if (k === 'r') {
        callbacksRef.current.onQuickRestart();
      }
      if (k === 'escape' || k === 'p') {
        callbacksRef.current.onTogglePause();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
      if (k === 'arrowup' || k === 'w' || e.code === 'Space') {
        keys.jumpHeld = false;
      }
    };

    const handleBlur = () => {
      keys.left = false;
      keys.right = false;
      keys.jumpHeld = false;
      keys.jumpJustPressed = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let uiTimer = 0;
    const STEP = 1 / 60;

    const frame = (now: number) => {
      const frameDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const engine = engineRef.current;
      if (engine) {
        if (!pausedRef.current) {
          accumulator += frameDt;
          while (accumulator >= STEP) {
            const tInput = touchInputRef.current;
            const touchJumpJustPressed = tInput.jump && !prevTouchJump;
            prevTouchJump = tInput.jump;

            const input: InputState = {
              left: keys.left || tInput.left,
              right: keys.right || tInput.right,
              jumpHeld: keys.jumpHeld || tInput.jump,
              jumpPressed: keys.jumpJustPressed || touchJumpJustPressed,
            };
            keys.jumpJustPressed = false;

            engine.update(STEP, input);
            accumulator -= STEP;
          }

          // Update timer DOM node directly to avoid React re-renders during gameplay!
          uiTimer += frameDt;
          if (uiTimer >= 0.08) {
            uiTimer = 0;
            if (timerElRef.current) {
              timerElRef.current.textContent = `${engine.getElapsedTime().toFixed(1)}s`;
            }
          }
        }

        engine.render(ctx);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [touchInputRef, timerElRef]);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_WIDTH}
      height={LOGICAL_HEIGHT}
      onPointerDown={() => {
        // Clicking/tapping canvas triggers a jump (or instant respawn if dead)
        touchInputRef.current.jump = true;
      }}
      onPointerUp={() => {
        touchInputRef.current.jump = false;
      }}
      onPointerCancel={() => {
        touchInputRef.current.jump = false;
      }}
      className="block w-full h-auto aspect-video rounded-lg shadow-[0_24px_60px_rgba(0,0,0,0.55)] border border-white/10 select-none touch-none cursor-pointer"
    />
  );
}
