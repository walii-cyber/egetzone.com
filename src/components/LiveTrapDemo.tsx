import { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

const GAGS = [
  { label: '01 · Collapsing Floor', bg: '#EFE9DD', accent: '#EA580C' },
  { label: '02 · Ambush Spikes', bg: '#E3E8EE', accent: '#D97706' },
  { label: '03 · Shy Exit Door', bg: '#EDE4D3', accent: '#2563EB' },
];

export function LiveTrapDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gagIndex, setGagIndex] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const W = 480;
    const H = 270;
    const FLOOR_Y = 204;

    let rafId = 0;
    let last = performance.now();
    let timer = 0;
    let currentGag = 0;
    let particles: Particle[] = [];
    let shattered = false;

    const spawnBurst = (x: number, y: number) => {
      if (prefersReduced) return;
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 170;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 50,
          size: 3 + Math.random() * 4,
          color: i % 3 === 0 ? '#DC2626' : '#18191F',
          life: 0.55 + Math.random() * 0.25,
        });
      }
    };

    const drawChar = (x: number, y: number, accent: string, facing: 1 | -1, surprised = false) => {
      ctx.save();
      ctx.translate(x, y);

      // Scarf tail
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-facing * 10, -24);
      ctx.lineTo(-facing * 19, -22 + Math.sin(timer * 14) * 2);
      ctx.lineTo(-facing * 17, -18 + Math.sin(timer * 14) * 2);
      ctx.lineTo(-facing * 10, -19);
      ctx.closePath();
      ctx.fill();

      // Body
      ctx.fillStyle = '#18191F';
      ctx.fillRect(-10, -26, 20, 26);
      ctx.fillStyle = accent;
      ctx.fillRect(-10, -22, 20, 4);

      // Eyes
      const eo = facing * 2.5;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4 + eo, -15, 3.5, 4.5);
      ctx.fillRect(2 + eo, -15, 3.5, 4.5);
      ctx.fillStyle = '#111216';
      ctx.fillRect(-3 + eo, -13.5, 2, 2.5);
      ctx.fillRect(3 + eo, -13.5, 2, 2.5);

      if (surprised) {
        ctx.fillStyle = '#DC2626';
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', 0, -34);
      }

      ctx.restore();
    };

    const drawDoor = (x: number, y: number) => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x, y, 28, 40);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(x + 4, y + 4, 20, 36);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x + 7, y + 7, 14, 33);
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(x + 19, y + 23, 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!prefersReduced) {
        timer += dt;
      }

      if (timer >= 3.1) {
        timer = 0;
        shattered = false;
        particles = [];
        currentGag = (currentGag + 1) % GAGS.length;
        setGagIndex(currentGag);
      }

      const gag = GAGS[currentGag];

      // Background
      ctx.fillStyle = gag.bg;
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = 'rgba(26, 27, 32, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 0; gx <= W; gx += 24) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
      }
      for (let gy = 0; gy <= H; gy += 24) {
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
      }
      ctx.stroke();

      // Corner ticks
      ctx.strokeStyle = 'rgba(26, 27, 32, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, 22); ctx.lineTo(12, 12); ctx.lineTo(22, 12);
      ctx.moveTo(W - 22, 12); ctx.lineTo(W - 12, 12); ctx.lineTo(W - 12, 22);
      ctx.moveTo(12, H - 22); ctx.lineTo(12, H - 12); ctx.lineTo(22, H - 12);
      ctx.moveTo(W - 22, H - 12); ctx.lineTo(W - 12, H - 12); ctx.lineTo(W - 12, H - 22);
      ctx.stroke();

      if (currentGag === 0) {
        // GAG 1: Collapsing Floor
        const dropProgress = Math.max(0, timer - 1.05);
        const slabY = FLOOR_Y + dropProgress * dropProgress * 460;

        ctx.fillStyle = '#1A1B20';
        ctx.fillRect(0, FLOOR_Y, 185, H - FLOOR_Y);
        ctx.fillRect(265, FLOOR_Y, W - 265, H - FLOOR_Y);
        if (slabY < H + 20) {
          ctx.fillRect(185, slabY, 80, 66);
        }

        drawDoor(410, FLOOR_Y - 40);

        const px = Math.min(225, 48 + timer * 168);
        const py = timer < 1.05 ? FLOOR_Y : FLOOR_Y + Math.pow(timer - 1.05, 2) * 520;
        if (py < H - 12) {
          drawChar(px, py, gag.accent, 1);
        } else if (!shattered) {
          shattered = true;
          spawnBurst(px, H - 20);
        }
      } else if (currentGag === 1) {
        // GAG 2: Ambush Spikes
        ctx.fillStyle = '#1E2430';
        ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

        const emerge = Math.min(1, Math.max(0, (timer - 1.25) * 6));
        const spY = FLOOR_Y - emerge * 20;
        if (emerge > 0) {
          ctx.fillStyle = '#DC2626';
          ctx.strokeStyle = '#991B1B';
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            const sx = 285 + i * 16;
            ctx.beginPath();
            ctx.moveTo(sx, FLOOR_Y);
            ctx.lineTo(sx + 8, spY);
            ctx.lineTo(sx + 16, FLOOR_Y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          // Re-cover floor top edge cleanly
          ctx.fillStyle = '#1E2430';
          ctx.fillRect(280, FLOOR_Y, 60, 12);
        }

        drawDoor(410, FLOOR_Y - 40);

        const px = 48 + timer * 185;
        if (px < 294) {
          drawChar(px, FLOOR_Y, gag.accent, 1);
        } else if (!shattered) {
          shattered = true;
          spawnBurst(294, FLOOR_Y - 12);
        }
        if (shattered) {
          ctx.strokeStyle = 'rgba(220, 38, 38, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(289, FLOOR_Y - 17); ctx.lineTo(299, FLOOR_Y - 7);
          ctx.moveTo(299, FLOOR_Y - 17); ctx.lineTo(289, FLOOR_Y - 7);
          ctx.stroke();
        }
      } else {
        // GAG 3: Shy Door
        ctx.fillStyle = '#211D1B';
        ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

        const dodged = timer >= 1.45;
        const tDodge = Math.min(1, Math.max(0, (timer - 1.45) * 4));
        const doorX = dodged ? 395 - tDodge * 290 : 395;
        const doorY =
          dodged && tDodge < 1
            ? FLOOR_Y - 40 - Math.sin(tDodge * Math.PI) * 58
            : FLOOR_Y - 40;
        drawDoor(doorX, doorY);

        const px = Math.min(345, 52 + timer * 205);
        const surprised = timer >= 1.55;
        drawChar(px, FLOOR_Y, gag.accent, surprised ? -1 : 1, surprised);
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += 420 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        ctx.globalAlpha = Math.max(0, pt.life / 0.7);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="bg-[#161A25] rounded-xl p-4 sm:p-5 border border-white/10 shadow-[0_28px_70px_rgba(0,0,0,0.6)] h-full flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between text-xs font-mono-num text-[#98A0B3]">
        <span>LIVE STAGE SIMULATION</span>
        <span className="text-[#F7F3EA]">{GAGS[gagIndex].label}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={270}
        className="w-full h-auto aspect-video rounded-md border border-white/10 block"
      />

      <div className="flex items-center justify-between text-xs text-[#98A0B3]">
        <span>Every trap plays by learnable rules.</span>
        <span className="font-mono-num text-[#D4D4D8]">250ms Respawn</span>
      </div>
    </div>
  );
}
