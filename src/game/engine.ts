import { sound } from './sound';
import {
  CrusherDef,
  DoorDef,
  GravityPadDef,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  LevelDef,
  PlatformDef,
  Point,
  Rect,
  SawDef,
  SpikeDef,
  TriggerDef,
} from './types';

interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
  hidden: boolean;
  vanished: boolean;
  crumbleState: 'idle' | 'shaking' | 'falling';
  crumbleTimer: number;
  fallVy: number;
  patrolIdx: number;
  bounceCompress: number;
  moveTarget?: { x: number; y: number; speed: number };
  pendingAction?: { timer: number };
  triggered: boolean;
}

interface RuntimeSpike extends SpikeDef {
  baseX: number;
  baseY: number;
  hidden: boolean;
  vanished: boolean;
  moveTarget?: { x: number; y: number; speed: number };
  pendingAction?: { timer: number };
  triggered: boolean;
}

interface RuntimeSaw extends SawDef {
  baseCx: number;
  baseCy: number;
  hidden: boolean;
  angle: number;
  patrolIdx: number;
  patrolActive: boolean;
  moveTarget?: { x: number; y: number; speed: number };
  pendingAction?: { timer: number };
  triggered: boolean;
}

interface RuntimeCrusher extends CrusherDef {
  baseX: number;
  baseY: number;
  state: 'idle' | 'slamming' | 'waiting' | 'returning';
  waitTimer: number;
  looping: boolean;
  pendingTimer: number;
  triggered: boolean;
}

interface RuntimeDoor extends DoorDef {
  baseX: number;
  baseY: number;
  dodgesLeft: number;
  dodgeIndex: number;
  moveTarget?: { x: number; y: number; speed: number };
  locked: boolean;
  vanished: boolean;
}

interface RuntimeTrigger extends TriggerDef {
  fired: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
}

export interface EngineCallbacks {
  onDeath: (quip: string) => void;
  onLevelClear: (elapsedSec: number) => void;
  onBanner: (text: string | null) => void;
}

const DEATH_QUIPS = [
  'Floor sold separately.',
  'Surprise.',
  'Trust nothing.',
  'Watch your step.',
  'Almost. Not really.',
  'Gravity sends its regards.',
  'Did you flinch?',
  'Classic.',
  'Wrong pixel.',
  'Skill issue?',
  'It was right there.',
  'Try jumping later.',
];

// Ultra-responsive movement tuning
const MOVE_SPEED = 278;
const GROUND_ACCEL = 4800;
const AIR_ACCEL = 3200;
const GRAVITY = 1560;
const JUMP_VEL = 578;
const MAX_FALL_SPEED = 860;
const COYOTE_TIME = 0.095;
const JUMP_BUFFER_TIME = 0.11;

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleRectOverlap(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

function moveTowards(
  curr: number,
  target: number,
  maxDelta: number
): { value: number; arrived: boolean } {
  const diff = target - curr;
  if (Math.abs(diff) <= maxDelta) {
    return { value: target, arrived: true };
  }
  return { value: curr + Math.sign(diff) * maxDelta, arrived: false };
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

export class GameEngine {
  private level: LevelDef;
  private callbacks: EngineCallbacks;

  private bgCache: HTMLCanvasElement | null = null;
  private motes: AmbientMote[] = [];

  private player = {
    x: 60,
    y: 400,
    w: 22,
    h: 28,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1 as 1 | -1,
    coyoteTimer: 0,
    jumpBuffer: 0,
    squashX: 1,
    squashY: 1,
    blinkTimer: 2.5,
    stepTimer: 0,
    dead: false,
    won: false,
    winDoorX: 0,
    winDoorY: 0,
  };

  private gravityDir: 1 | -1 = 1;
  private controlsReversed = false;
  private levelTimer = 0;
  private deathTimer = 0;
  private winTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private quipIndex = 0;
  private deathMarkers: Point[] = [];
  private particles: Particle[] = [];
  private reducedMotion = false;

  private platforms: RuntimePlatform[] = [];
  private spikes: RuntimeSpike[] = [];
  private saws: RuntimeSaw[] = [];
  private crushers: RuntimeCrusher[] = [];
  private gravityPads: GravityPadDef[] = [];
  private triggers: RuntimeTrigger[] = [];
  private doors: RuntimeDoor[] = [];
  private padCooldown = 0;

  constructor(level: LevelDef, callbacks: EngineCallbacks, reducedMotion = false) {
    this.level = level;
    this.callbacks = callbacks;
    this.reducedMotion = reducedMotion;
    this.quipIndex = Math.floor(Math.random() * DEATH_QUIPS.length);
    this.initAmbientMotes();
    this.buildBackgroundCache();
    this.resetLevel(true);
  }

  private initAmbientMotes() {
    this.motes = Array.from({ length: 22 }, () => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      r: 1 + Math.random() * 1.6,
      alpha: 0.15 + Math.random() * 0.22,
    }));
  }

  private buildBackgroundCache() {
    if (typeof document === 'undefined') return;
    const off = document.createElement('canvas');
    off.width = LOGICAL_WIDTH;
    off.height = LOGICAL_HEIGHT;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    const pal = this.level.palette;

    // 1. Base gradient sky/wall
    const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    skyGrad.addColorStop(0, shadeHex(pal.bg, 10));
    skyGrad.addColorStop(0.65, pal.bg);
    skyGrad.addColorStop(1, shadeHex(pal.bg, -16));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 2. Subtle architectural recessed wall panels
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.035)';
    ctx.lineWidth = 1;
    for (let px = 60; px < LOGICAL_WIDTH - 60; px += 180) {
      ctx.strokeRect(px, 45, 140, LOGICAL_HEIGHT - 120);
    }

    // 3. Architectural drafting gridlines
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= LOGICAL_WIDTH; x += 30) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = 0; y <= LOGICAL_HEIGHT; y += 30) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // 4. Subtle tactile surface grain stipple
    ctx.fillStyle = 'rgba(0, 0, 0, 0.028)';
    for (let i = 0; i < 650; i++) {
      const gx = (i * 197) % LOGICAL_WIDTH;
      const gy = (i * 313) % LOGICAL_HEIGHT;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }

    // 5. Radial spotlight depth vignette
    const vig = ctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.42,
      140,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.72
    );
    vig.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    vig.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 6. Corner registration ticks
    ctx.strokeStyle = pal.noteColor;
    ctx.lineWidth = 1.5;
    const m = 14;
    const tick = 10;
    ctx.beginPath();
    ctx.moveTo(m, m + tick); ctx.lineTo(m, m); ctx.lineTo(m + tick, m);
    ctx.moveTo(LOGICAL_WIDTH - m - tick, m); ctx.lineTo(LOGICAL_WIDTH - m, m); ctx.lineTo(LOGICAL_WIDTH - m, m + tick);
    ctx.moveTo(m, LOGICAL_HEIGHT - m - tick); ctx.lineTo(m, LOGICAL_HEIGHT - m); ctx.lineTo(m + tick, LOGICAL_HEIGHT - m);
    ctx.moveTo(LOGICAL_WIDTH - m - tick, LOGICAL_HEIGHT - m); ctx.lineTo(LOGICAL_WIDTH - m, LOGICAL_HEIGHT - m); ctx.lineTo(LOGICAL_WIDTH - m, LOGICAL_HEIGHT - m - tick);
    ctx.stroke();

    this.bgCache = off;
  }

  public getElapsedTime(): number {
    return this.levelTimer;
  }

  public isDead(): boolean {
    return this.player.dead;
  }

  public resetLevel(clearMarkers = false) {
    if (clearMarkers) {
      this.deathMarkers = [];
    }

    this.player = {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      w: 22,
      h: 28,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      coyoteTimer: 0,
      jumpBuffer: 0,
      squashX: 1,
      squashY: 1,
      blinkTimer: 2.2,
      stepTimer: 0,
      dead: false,
      won: false,
      winDoorX: 0,
      winDoorY: 0,
    };

    this.gravityDir = 1;
    this.controlsReversed = false;
    this.deathTimer = 0;
    this.winTimer = 0;
    this.padCooldown = 0;
    this.bannerText = null;
    this.bannerTimer = 0;
    this.callbacks.onBanner(null);

    if (clearMarkers) {
      this.levelTimer = 0;
      this.particles = [];
    }

    this.platforms = this.level.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
      hidden: Boolean(p.initiallyHidden),
      vanished: false,
      crumbleState: 'idle',
      crumbleTimer: p.crumbleDelay ?? 0.3,
      fallVy: 0,
      patrolIdx: p.movePath && p.movePath.length > 1 ? 1 : 0,
      bounceCompress: 0,
      triggered: false,
    }));

    this.spikes = this.level.spikes.map((s) => {
      const startX = s.initiallyHidden && s.emergeOffset ? s.x + s.emergeOffset.dx : s.x;
      const startY = s.initiallyHidden && s.emergeOffset ? s.y + s.emergeOffset.dy : s.y;
      return {
        ...s,
        x: startX,
        y: startY,
        baseX: s.x,
        baseY: s.y,
        hidden: Boolean(s.initiallyHidden),
        vanished: false,
        triggered: false,
      };
    });

    this.saws = this.level.saws.map((s) => ({
      ...s,
      baseCx: s.cx,
      baseCy: s.cy,
      hidden: Boolean(s.initiallyHidden),
      angle: 0,
      patrolIdx: s.path && s.path.length > 1 ? 1 : 0,
      patrolActive: Boolean(s.path && s.path.length > 1 && !s.onTrigger),
      triggered: false,
    }));

    this.crushers = this.level.crushers.map((c) => ({
      ...c,
      baseX: c.x,
      baseY: c.y,
      state: c.autoCycle ? 'slamming' : 'idle',
      waitTimer: 0,
      looping: Boolean(c.autoCycle),
      pendingTimer: 0,
      triggered: false,
    }));

    this.gravityPads = this.level.gravityPads.map((g) => ({ ...g }));

    this.triggers = this.level.triggers.map((t) => ({
      ...t,
      fired: false,
    }));

    this.doors = this.level.doors.map((d) => ({
      ...d,
      baseX: d.x,
      baseY: d.y,
      dodgesLeft: d.behavior === 'dodge_twice' ? 2 : d.behavior === 'dodge_once' ? 1 : 0,
      dodgeIndex: 0,
      locked: Boolean(d.startsLocked),
      vanished: false,
    }));
  }

  private spawnParticles(x: number, y: number, count: number, color: string, speed = 180) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.9) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        size: 3 + Math.random() * 4.5,
        color,
        life: 0.38 + Math.random() * 0.34,
        maxLife: 0.72,
        gravity: 560,
      });
    }
  }

  private showBanner(text: string, duration = 2.2) {
    this.bannerText = text;
    this.bannerTimer = duration;
    this.callbacks.onBanner(text);
  }

  private killPlayer() {
    if (this.player.dead || this.player.won) return;
    this.player.dead = true;
    this.deathTimer = 0.28;
    if (!this.reducedMotion) {
      this.shakeTimer = 0.2;
      this.shakeIntensity = 7;
    }

    const cx = this.player.x + this.player.w / 2;
    const cy = this.player.y + this.player.h / 2;
    this.spawnParticles(cx, cy, 16, '#18191F', 250);
    this.spawnParticles(cx, cy, 10, '#DC2626', 220);

    if (
      cx > 16 &&
      cx < LOGICAL_WIDTH - 16 &&
      cy > 16 &&
      cy < LOGICAL_HEIGHT - 16
    ) {
      this.deathMarkers.push({ x: cx, y: cy });
      if (this.deathMarkers.length > 14) {
        this.deathMarkers.shift();
      }
    }

    sound.death();
    const quip = DEATH_QUIPS[this.quipIndex % DEATH_QUIPS.length];
    this.quipIndex += 1;
    this.callbacks.onDeath(quip);
  }

  public update(dt: number, input: InputState) {
    // Update ambient dust motes
    if (!this.reducedMotion) {
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -5) m.y = LOGICAL_HEIGHT + 5;
        if (m.x < -5) m.x = LOGICAL_WIDTH + 5;
        if (m.x > LOGICAL_WIDTH + 5) m.x = -5;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.callbacks.onBanner(null);
      }
    }

    if (this.player.won) {
      this.winTimer -= dt;
      // Gently pull hero into the glowing door portal
      this.player.x += (this.player.winDoorX - (this.player.x + this.player.w / 2)) * Math.min(1, dt * 14);
      this.player.y += (this.player.winDoorY - (this.player.y + this.player.h / 2)) * Math.min(1, dt * 14);
      this.player.squashX *= 0.94;
      this.player.squashY *= 0.94;
      if (this.winTimer <= 0) {
        this.callbacks.onLevelClear(this.levelTimer);
      }
      return;
    }

    if (this.player.dead) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0 || input.jumpPressed) {
        this.resetLevel(false);
      }
      return;
    }

    this.levelTimer += dt;
    if (this.padCooldown > 0) {
      this.padCooldown = Math.max(0, this.padCooldown - dt);
    }

    this.updatePlatforms(dt);
    this.updateSpikes(dt);
    this.updateSaws(dt);
    this.updateCrushers(dt);
    this.updateDoors(dt);
    this.updatePlayer(dt, input);
    this.checkTriggers();
    this.checkGravityPads();
    this.checkHazards();
    this.checkDoors();
  }

  private updatePlatforms(dt: number) {
    for (const p of this.platforms) {
      p.dx = 0;
      p.dy = 0;
      if (p.bounceCompress > 0) {
        p.bounceCompress = Math.max(0, p.bounceCompress - dt * 5);
      }
      if (p.vanished) continue;

      if (p.pendingAction) {
        p.pendingAction.timer -= dt;
        if (p.pendingAction.timer <= 0) {
          p.pendingAction = undefined;
          this.executePlatformAction(p);
        }
      }

      const prevX = p.x;
      const prevY = p.y;

      if (p.kind === 'moving' && p.movePath && p.movePath.length > 1 && !p.hidden) {
        const target = p.movePath[p.patrolIdx];
        const spd = p.moveSpeed ?? 110;
        const dist = Math.hypot(target.x - p.x, target.y - p.y);
        if (dist <= spd * dt) {
          p.x = target.x;
          p.y = target.y;
          p.patrolIdx = (p.patrolIdx + 1) % p.movePath.length;
        } else {
          p.x += ((target.x - p.x) / dist) * spd * dt;
          p.y += ((target.y - p.y) / dist) * spd * dt;
        }
      }

      if (p.moveTarget) {
        const dist = Math.hypot(p.moveTarget.x - p.x, p.moveTarget.y - p.y);
        const step = p.moveTarget.speed * dt;
        if (dist <= step) {
          p.x = p.moveTarget.x;
          p.y = p.moveTarget.y;
          p.moveTarget = undefined;
        } else {
          p.x += ((p.moveTarget.x - p.x) / dist) * step;
          p.y += ((p.moveTarget.y - p.y) / dist) * step;
        }
      }

      if (p.crumbleState === 'shaking') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'falling';
          p.fallVy = 40;
          sound.trap();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 7, this.level.palette.solid, 110);
        }
      } else if (p.crumbleState === 'falling') {
        p.fallVy += 1150 * dt;
        p.y += p.fallVy * dt;
        if (p.y > LOGICAL_HEIGHT + 80) {
          p.vanished = true;
        }
      }

      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
  }

  private executePlatformAction(p: RuntimePlatform) {
    const act = p.onTrigger;
    if (!act) return;
    if (act.action === 'vanish') {
      p.vanished = true;
      sound.trap();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 8, this.level.palette.solid, 120);
    } else if (act.action === 'appear') {
      p.hidden = false;
      sound.trap();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 8, this.level.palette.solid, 120);
    } else if (act.action === 'drop') {
      if (p.crumbleState === 'idle') {
        p.crumbleState = 'falling';
        p.fallVy = 60;
        sound.trap();
      }
    } else if (act.action === 'move_to') {
      p.hidden = false;
      p.moveTarget = {
        x: act.targetX ?? p.x,
        y: act.targetY ?? p.y,
        speed: act.speed ?? 320,
      };
      sound.trap();
    }
  }

  private updateSpikes(dt: number) {
    for (const s of this.spikes) {
      if (s.vanished) continue;
      if (s.pendingAction) {
        s.pendingAction.timer -= dt;
        if (s.pendingAction.timer <= 0) {
          s.pendingAction = undefined;
          this.executeSpikeAction(s);
        }
      }
      if (s.moveTarget) {
        const dist = Math.hypot(s.moveTarget.x - s.x, s.moveTarget.y - s.y);
        const step = s.moveTarget.speed * dt;
        if (dist <= step) {
          s.x = s.moveTarget.x;
          s.y = s.moveTarget.y;
          s.moveTarget = undefined;
        } else {
          s.x += ((s.moveTarget.x - s.x) / dist) * step;
          s.y += ((s.moveTarget.y - s.y) / dist) * step;
        }
      }
    }
  }

  private executeSpikeAction(s: RuntimeSpike) {
    const act = s.onTrigger;
    if (!act) return;
    if (act.action === 'emerge') {
      s.hidden = false;
      s.moveTarget = {
        x: s.baseX,
        y: s.baseY,
        speed: act.speed ?? 340,
      };
      sound.trap();
    } else if (act.action === 'retract' || act.action === 'vanish') {
      s.vanished = true;
    } else if (act.action === 'move_to') {
      s.hidden = false;
      s.moveTarget = {
        x: act.targetX ?? s.x,
        y: act.targetY ?? s.y,
        speed: act.speed ?? 300,
      };
      sound.trap();
    }
  }

  private updateSaws(dt: number) {
    for (const s of this.saws) {
      s.angle += dt * 10;
      if (s.pendingAction) {
        s.pendingAction.timer -= dt;
        if (s.pendingAction.timer <= 0) {
          s.pendingAction = undefined;
          this.executeSawAction(s);
        }
      }
      if (s.hidden) continue;

      if (s.chasePlayer) {
        const targetX = this.player.x + this.player.w / 2;
        const targetY = this.player.y + this.player.h / 2;
        const dx = targetX - s.cx;
        const dy = targetY - s.cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
          const spd = s.chaseSpeed ?? 155;
          s.cx += (dx / dist) * spd * dt;
          s.cy += (dy / dist) * spd * dt;
        }
      } else if (s.moveTarget) {
        const dist = Math.hypot(s.moveTarget.x - s.cx, s.moveTarget.y - s.cy);
        const step = s.moveTarget.speed * dt;
        if (dist <= step) {
          s.cx = s.moveTarget.x;
          s.cy = s.moveTarget.y;
          s.moveTarget = undefined;
        } else {
          s.cx += ((s.moveTarget.x - s.cx) / dist) * step;
          s.cy += ((s.moveTarget.y - s.cy) / dist) * step;
        }
      } else if (s.patrolActive && s.path && s.path.length > 1) {
        const target = s.path[s.patrolIdx];
        const spd = s.speed ?? 150;
        const dist = Math.hypot(target.x - s.cx, target.y - s.cy);
        if (dist <= spd * dt) {
          s.cx = target.x;
          s.cy = target.y;
          s.patrolIdx = (s.patrolIdx + 1) % s.path.length;
        } else {
          s.cx += ((target.x - s.cx) / dist) * spd * dt;
          s.cy += ((target.y - s.cy) / dist) * spd * dt;
        }
      }
    }
  }

  private executeSawAction(s: RuntimeSaw) {
    const act = s.onTrigger;
    if (!act) return;
    s.hidden = false;
    sound.trap();
    if (act.action === 'move_to') {
      s.moveTarget = {
        x: act.targetX ?? s.cx,
        y: act.targetY ?? s.cy,
        speed: act.speed ?? 260,
      };
    } else if (act.action === 'start_patrol') {
      s.patrolActive = true;
    }
  }

  private updateCrushers(dt: number) {
    for (const c of this.crushers) {
      if (c.pendingTimer > 0) {
        c.pendingTimer -= dt;
        if (c.pendingTimer <= 0 && c.state === 'idle') {
          c.state = 'slamming';
        }
      }

      if (c.state === 'slamming') {
        const targetX = c.slamX ?? c.baseX;
        const targetY = c.slamY;
        const mx = moveTowards(c.x, targetX, c.slamSpeed * dt);
        const my = moveTowards(c.y, targetY, c.slamSpeed * dt);
        c.x = mx.value;
        c.y = my.value;
        if (mx.arrived && my.arrived) {
          c.state = 'waiting';
          c.waitTimer = c.waitTime ?? 0.45;
          sound.crusher();
          this.spawnParticles(c.x + c.w / 2, c.y + c.h, 8, 'rgba(120,115,105,0.6)', 130);
          if (!this.reducedMotion) {
            this.shakeTimer = 0.12;
            this.shakeIntensity = 4;
          }
        }
      } else if (c.state === 'waiting') {
        c.waitTimer -= dt;
        if (c.waitTimer <= 0) {
          c.state = 'returning';
        }
      } else if (c.state === 'returning') {
        const mx = moveTowards(c.x, c.baseX, c.returnSpeed * dt);
        const my = moveTowards(c.y, c.baseY, c.returnSpeed * dt);
        c.x = mx.value;
        c.y = my.value;
        if (mx.arrived && my.arrived) {
          c.state = c.looping ? 'slamming' : 'idle';
        }
      }
    }
  }

  private updateDoors(dt: number) {
    for (const d of this.doors) {
      if (d.vanished) continue;

      if (d.moveTarget) {
        const dist = Math.hypot(d.moveTarget.x - d.x, d.moveTarget.y - d.y);
        const step = d.moveTarget.speed * dt;
        if (dist <= step) {
          d.x = d.moveTarget.x;
          d.y = d.moveTarget.y;
          d.moveTarget = undefined;
        } else {
          d.x += ((d.moveTarget.x - d.x) / dist) * step;
          d.y += ((d.moveTarget.y - d.y) / dist) * step;
        }
      }

      if (d.dodgesLeft > 0 && !d.moveTarget && !d.locked) {
        const px = this.player.x + this.player.w / 2;
        const py = this.player.y + this.player.h / 2;
        const dx = d.x + d.w / 2;
        const dy = d.y + d.h / 2;
        const dist = Math.hypot(px - dx, py - dy);
        const radius = d.triggerRadius ?? 76;
        if (dist < radius && d.dodgeTargets && d.dodgeTargets[d.dodgeIndex]) {
          const target = d.dodgeTargets[d.dodgeIndex];
          d.dodgeIndex += 1;
          d.dodgesLeft -= 1;
          d.moveTarget = { x: target.x, y: target.y, speed: 780 };
          sound.doorDodge();
          this.spawnParticles(dx, dy, 10, '#D97706', 160);
        }
      }
    }
  }

  private isSolid(p: RuntimePlatform): boolean {
    return !p.hidden && !p.vanished && p.kind !== 'fake' && p.crumbleState !== 'falling';
  }

  private updatePlayer(dt: number, input: InputState) {
    const p = this.player;

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 16);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 16);
    p.blinkTimer -= dt;
    if (p.blinkTimer < -0.11) p.blinkTimer = 2.4 + Math.random() * 2.2;

    if (p.grounded) {
      const probe: Rect = {
        x: p.x + 1,
        y: p.y + (this.gravityDir === 1 ? p.h : -2),
        w: p.w - 2,
        h: 2,
      };
      for (const plat of this.platforms) {
        if (!this.isSolid(plat)) continue;
        if (rectsOverlap(probe, plat)) {
          p.x += plat.dx;
          p.y += plat.dy;
          if (plat.kind === 'conveyor' && plat.conveyorSpeed) {
            p.x += plat.conveyorSpeed * dt;
          }
          if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
            plat.crumbleState = 'shaking';
          }
          break;
        }
      }
    }

    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;
    if (this.controlsReversed) moveDir *= -1;

    if (moveDir !== 0) {
      p.facing = moveDir > 0 ? 1 : -1;
      // Instant snap reverse for ultra-tight per-tap sensitivity
      if (p.grounded && Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== moveDir) {
        p.vx *= 0.25;
      }
    }

    const targetVx = moveDir * MOVE_SPEED;
    const accel = p.grounded ? GROUND_ACCEL : AIR_ACCEL;
    p.vx = moveTowards(p.vx, targetVx, accel * dt).value;

    // Subtle footstep dust
    if (p.grounded && Math.abs(p.vx) > 120) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.16;
        this.spawnParticles(
          p.x + p.w / 2,
          this.gravityDir === 1 ? p.y + p.h : p.y,
          1,
          'rgba(100,95,88,0.35)',
          35
        );
      }
    }

    if (p.grounded) {
      p.coyoteTimer = COYOTE_TIME;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      p.jumpBuffer = JUMP_BUFFER_TIME;
    } else {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    }

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = -JUMP_VEL * this.gravityDir;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      p.squashX = 0.76;
      p.squashY = 1.26;
      sound.jump();
      this.spawnParticles(
        p.x + p.w / 2,
        this.gravityDir === 1 ? p.y + p.h : p.y,
        5,
        'rgba(90,85,78,0.45)',
        95
      );
    }

    if (!input.jumpHeld && p.vy * this.gravityDir < -120) {
      p.vy *= 0.6;
    }

    p.vy += GRAVITY * this.gravityDir * dt;
    if (this.gravityDir === 1 && p.vy > MAX_FALL_SPEED) p.vy = MAX_FALL_SPEED;
    if (this.gravityDir === -1 && p.vy < -MAX_FALL_SPEED) p.vy = -MAX_FALL_SPEED;

    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    } else if (p.x + p.w > LOGICAL_WIDTH) {
      p.x = LOGICAL_WIDTH - p.w;
      p.vx = 0;
    }

    for (const plat of this.platforms) {
      if (!this.isSolid(plat)) continue;
      if (rectsOverlap(p, plat)) {
        if (p.vx > 0) {
          p.x = plat.x - p.w;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
        }
        p.vx = 0;
      }
    }

    const wasGrounded = p.grounded;
    p.grounded = false;
    p.y += p.vy * dt;

    for (const plat of this.platforms) {
      if (!this.isSolid(plat)) continue;
      if (rectsOverlap(p, plat)) {
        if (p.vy > 0) {
          p.y = plat.y - p.h;
          if (this.gravityDir === 1) {
            if (plat.kind === 'bounce') {
              p.vy = plat.bounceVy ?? -780;
              p.grounded = false;
              p.squashX = 0.72;
              p.squashY = 1.32;
              plat.bounceCompress = 1;
              sound.bounce();
              this.spawnParticles(p.x + p.w / 2, p.y + p.h, 8, '#EA580C', 140);
            } else {
              if (!wasGrounded && p.vy > 180) {
                p.squashX = 1.24;
                p.squashY = 0.78;
                sound.land();
              }
              p.vy = 0;
              p.grounded = true;
              if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
                plat.crumbleState = 'shaking';
              }
            }
          } else {
            p.vy = 0;
          }
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          if (this.gravityDir === -1) {
            if (plat.kind === 'bounce') {
              p.vy = -(plat.bounceVy ?? -780);
              p.grounded = false;
              plat.bounceCompress = 1;
              sound.bounce();
            } else {
              if (!wasGrounded && p.vy < -180) {
                p.squashX = 1.24;
                p.squashY = 0.78;
                sound.land();
              }
              p.vy = 0;
              p.grounded = true;
              if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
                plat.crumbleState = 'shaking';
              }
            }
          } else {
            p.vy = 0;
          }
        }
      }
    }

    if (p.y > LOGICAL_HEIGHT + 36 || p.y + p.h < -36) {
      this.killPlayer();
    }
  }

  private checkTriggers() {
    const p = this.player;
    for (const trig of this.triggers) {
      if (trig.fired && trig.once !== false) continue;
      if (trig.requireGrounded && !p.grounded) continue;
      if (!rectsOverlap(p, trig.zone)) continue;

      trig.fired = true;

      if (trig.effect === 'reverse_controls') {
        this.controlsReversed = true;
        sound.trap();
      } else if (trig.effect === 'normal_controls') {
        this.controlsReversed = false;
      } else if (trig.effect === 'flip_gravity') {
        this.gravityDir = -1;
        sound.gravityFlip();
      } else if (trig.effect === 'normal_gravity') {
        this.gravityDir = 1;
        sound.gravityFlip();
      } else if (trig.effect === 'unlock_door') {
        for (const d of this.doors) {
          d.locked = false;
        }
        sound.trap();
      }

      if (trig.bannerText) {
        this.showBanner(trig.bannerText, 2.2);
      }

      if (trig.targetIds) {
        for (const id of trig.targetIds) {
          this.fireTargetById(id);
        }
      }
    }
  }

  private fireTargetById(id: string) {
    for (const plat of this.platforms) {
      if (plat.id === id && !plat.triggered) {
        plat.triggered = true;
        const d = plat.onTrigger?.delay ?? 0;
        if (d > 0) {
          plat.pendingAction = { timer: d };
        } else {
          this.executePlatformAction(plat);
        }
      }
    }
    for (const sp of this.spikes) {
      if (sp.id === id && !sp.triggered) {
        sp.triggered = true;
        const d = sp.onTrigger?.delay ?? 0;
        if (d > 0) {
          sp.pendingAction = { timer: d };
        } else {
          this.executeSpikeAction(sp);
        }
      }
    }
    for (const saw of this.saws) {
      if (saw.id === id && !saw.triggered) {
        saw.triggered = true;
        const d = saw.onTrigger?.delay ?? 0;
        if (d > 0) {
          saw.pendingAction = { timer: d };
        } else {
          this.executeSawAction(saw);
        }
      }
    }
    for (const cr of this.crushers) {
      if (cr.id === id && !cr.triggered) {
        cr.triggered = true;
        if (cr.onTrigger?.action === 'loop') {
          cr.looping = true;
        }
        const d = cr.onTrigger?.delay ?? 0;
        if (d > 0) {
          cr.pendingTimer = d;
        } else if (cr.state === 'idle') {
          cr.state = 'slamming';
        }
      }
    }
  }

  private checkGravityPads() {
    if (this.padCooldown > 0) return;
    for (const pad of this.gravityPads) {
      if (rectsOverlap(this.player, pad)) {
        if (this.gravityDir !== pad.targetGravity) {
          this.gravityDir = pad.targetGravity;
          this.player.vy *= 0.25;
          this.player.grounded = false;
          this.padCooldown = 0.25;
          sound.gravityFlip();
          this.spawnParticles(pad.x + pad.w / 2, pad.y + pad.h / 2, 10, '#2563EB', 150);
        }
      }
    }
  }

  private checkHazards() {
    const p = this.player;
    const hurtbox: Rect = {
      x: p.x + 3,
      y: p.y + 3,
      w: p.w - 6,
      h: p.h - 5,
    };

    for (const s of this.spikes) {
      if (s.hidden || s.vanished) continue;
      const spikeRect: Rect = {
        x: s.x + 3,
        y: s.y + 4,
        w: Math.max(4, s.w - 6),
        h: Math.max(4, s.h - 6),
      };
      if (rectsOverlap(hurtbox, spikeRect)) {
        this.killPlayer();
        return;
      }
    }

    for (const saw of this.saws) {
      if (saw.hidden) continue;
      if (circleRectOverlap(saw.cx, saw.cy, saw.r * 0.82, hurtbox)) {
        this.killPlayer();
        return;
      }
    }

    for (const cr of this.crushers) {
      if (rectsOverlap(hurtbox, cr)) {
        this.killPlayer();
        return;
      }
    }
  }

  private checkDoors() {
    const p = this.player;
    for (const d of this.doors) {
      if (d.vanished || d.locked) continue;
      if (d.dodgesLeft > 0) continue;

      const doorCore: Rect = {
        x: d.x + 5,
        y: d.y + 4,
        w: d.w - 10,
        h: d.h - 4,
      };
      if (rectsOverlap(p, doorCore)) {
        if (d.behavior === 'fake_explode') {
          d.vanished = true;
          sound.trap();
          this.spawnParticles(d.x + d.w / 2, d.y + d.h / 2, 16, '#D97706', 220);
          this.showBanner('Wrong door. Real one unlocked.', 2.2);
          for (const other of this.doors) {
            if (other.id !== d.id) {
              other.locked = false;
            }
          }
          this.fireTargetById('fake_door_bridge');
          return;
        }

        p.won = true;
        p.vx = 0;
        p.vy = 0;
        p.winDoorX = d.x + d.w / 2;
        p.winDoorY = d.y + d.h / 2 + 4;
        this.winTimer = 0.36;
        sound.clear();
        this.spawnParticles(d.x + d.w / 2, d.y + d.h / 2, 28, '#F59E0B', 260);
        this.spawnParticles(d.x + d.w / 2, d.y + d.h / 2, 14, '#FEF3C7', 210);
        return;
      }
    }
  }

  private findFloorBelow(cx: number, bottomY: number): number | null {
    let bestY: number | null = null;
    for (const plat of this.platforms) {
      if (!this.isSolid(plat)) continue;
      if (cx >= plat.x && cx <= plat.x + plat.w && plat.y >= bottomY - 2) {
        if (bestY === null || plat.y < bestY) {
          bestY = plat.y;
        }
      }
    }
    return bestY;
  }

  public render(ctx: CanvasRenderingContext2D) {
    const pal = this.level.palette;

    ctx.save();
    if (this.shakeTimer > 0 && !this.reducedMotion) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    // 1. Pre-rendered atmospheric background & architectural plate
    if (this.bgCache) {
      ctx.drawImage(this.bgCache, 0, 0);
    } else {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // 2. Ambient floating dust motes
    for (const m of this.motes) {
      ctx.fillStyle = `rgba(255, 250, 235, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Wall notes
    if (this.level.notes) {
      ctx.fillStyle = pal.noteColor;
      ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
      for (const note of this.level.notes) {
        ctx.textAlign = note.align ?? 'center';
        ctx.fillText(note.text, note.x, note.y);
      }
      ctx.textAlign = 'left';
    }

    // 4. Death chalk markers
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.36)';
    ctx.lineWidth = 2;
    for (const mPt of this.deathMarkers) {
      ctx.beginPath();
      ctx.moveTo(mPt.x - 5, mPt.y - 5);
      ctx.lineTo(mPt.x + 5, mPt.y + 5);
      ctx.moveTo(mPt.x + 5, mPt.y - 5);
      ctx.lineTo(mPt.x - 5, mPt.y + 5);
      ctx.stroke();
    }

    // 5. Gravity pads
    for (const pad of this.gravityPads) {
      const up = pad.targetGravity === -1;
      ctx.fillStyle = up ? 'rgba(37, 99, 235, 0.22)' : 'rgba(16, 185, 129, 0.22)';
      ctx.fillRect(pad.x, pad.y, pad.w, pad.h);
      ctx.strokeStyle = up ? '#2563EB' : '#059669';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad.x + 1, pad.y + 1, pad.w - 2, pad.h - 2);

      const cx = pad.x + pad.w / 2;
      const cy = pad.y + pad.h / 2;
      ctx.fillStyle = up ? '#3B82F6' : '#10B981';
      ctx.beginPath();
      if (up) {
        ctx.moveTo(cx, cy - 7);
        ctx.lineTo(cx - 6, cy + 5);
        ctx.lineTo(cx + 6, cy + 5);
      } else {
        ctx.moveTo(cx, cy + 7);
        ctx.lineTo(cx - 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 5);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 6. Spikes (drawn behind solid edges so emerging spikes slide out of stone!)
    for (const s of this.spikes) {
      if (s.hidden || s.vanished) continue;
      this.drawSpikes(ctx, s, pal.hazard, pal.hazardEdge);
    }

    // 7. Doors (with volumetric light beam)
    for (const d of this.doors) {
      if (d.vanished) continue;
      this.drawDoor(ctx, d);
    }

    // 8. 2.5D Realistic Platforms
    for (const p of this.platforms) {
      if (p.hidden || p.vanished) continue;
      this.drawPlatform(ctx, p, pal.solid, pal.solidEdge);
    }

    // 9. Crushers with dynamic floor contact shadow & hydraulic pistons
    for (const cr of this.crushers) {
      this.drawCrusher(ctx, cr, pal.solid, pal.hazard);
    }

    // 10. Realistic metallic circular saws
    for (const saw of this.saws) {
      if (saw.hidden) continue;
      this.drawSaw(ctx, saw, pal.hazard, pal.hazardEdge);
    }

    // 11. Player with real-time floor contact shadow
    if (!this.player.dead) {
      this.drawPlayerShadow(ctx);
      this.drawPlayer(ctx, pal.accent);
    }

    // 12. Rotating physics debris & sparks
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 13. Spotlight darkness mask (Stage 14 / Endless Dark)
    if (this.level.spotlightRadius && !this.player.dead) {
      this.drawSpotlight(ctx, this.level.spotlightRadius);
    }

    // 14. Active mid-level warning banner
    if (this.bannerText) {
      ctx.save();
      ctx.font = '700 13px "JetBrains Mono", monospace';
      const w = Math.min(460, ctx.measureText(this.bannerText).width + 64);
      ctx.fillStyle = 'rgba(12, 14, 20, 0.92)';
      ctx.fillRect(LOGICAL_WIDTH / 2 - w / 2, 22, w, 34);
      ctx.strokeStyle = '#F04438';
      ctx.lineWidth = 2;
      ctx.strokeRect(LOGICAL_WIDTH / 2 - w / 2, 22, w, 34);
      ctx.fillStyle = '#F7F3EA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.bannerText, LOGICAL_WIDTH / 2, 39);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPlatform(
    ctx: CanvasRenderingContext2D,
    p: RuntimePlatform,
    solidColor: string,
    edgeColor: string
  ) {
    let drawX = p.x;
    let drawY = p.y;
    if (p.crumbleState === 'shaking') {
      drawX += (Math.random() - 0.5) * 4;
      drawY += (Math.random() - 0.5) * 2;
    }

    if (p.kind === 'bounce') {
      const compress = p.bounceCompress * 4;
      // Base housing
      ctx.fillStyle = solidColor;
      ctx.fillRect(drawX, drawY + 8, p.w, Math.max(4, p.h - 8));
      // Chrome spring coils
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(drawX + 8, drawY + 9);
      ctx.lineTo(drawX + p.w * 0.35, drawY + 4 + compress);
      ctx.lineTo(drawX + p.w * 0.65, drawY + 9);
      ctx.lineTo(drawX + p.w - 8, drawY + 4 + compress);
      ctx.stroke();
      // Strike plate
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(drawX, drawY + compress, p.w, 6);
      ctx.fillStyle = '#FED7AA';
      ctx.fillRect(drawX + 2, drawY + compress, p.w - 4, 2);
      return;
    }

    if (p.kind === 'crumble') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(drawX + 4, drawY + 5, p.w, p.h);
      ctx.fillStyle = solidColor;
      ctx.fillRect(drawX, drawY, p.w, p.h);
      ctx.fillStyle = edgeColor;
      ctx.fillRect(drawX, drawY, p.w, 3);
      // Fracture veins
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(drawX + p.w * 0.28, drawY);
      ctx.lineTo(drawX + p.w * 0.38, drawY + p.h * 0.55);
      ctx.lineTo(drawX + p.w * 0.32, drawY + p.h);
      ctx.moveTo(drawX + p.w * 0.72, drawY);
      ctx.lineTo(drawX + p.w * 0.63, drawY + p.h * 0.65);
      ctx.stroke();
      return;
    }

    if (p.kind === 'moving') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(drawX + 4, drawY + 5, p.w, p.h);
      ctx.fillStyle = solidColor;
      ctx.fillRect(drawX, drawY, p.w, p.h);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(drawX + 1, drawY + 1, p.w - 2, p.h - 2);
      // Rivets
      ctx.fillStyle = '#FCD34D';
      ctx.fillRect(drawX + 5, drawY + p.h / 2 - 1.5, 3, 3);
      ctx.fillRect(drawX + p.w - 8, drawY + p.h / 2 - 1.5, 3, 3);
      return;
    }

    // Realistic 2.5D architectural stone block
    // 1. Cast drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(drawX + 4, drawY + 5, p.w, p.h);

    // 2. Main stone block face
    ctx.fillStyle = solidColor;
    ctx.fillRect(drawX, drawY, p.w, p.h);

    // 3. 2.5D Beveled right/bottom depth shadow edge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(drawX + p.w - 5, drawY, 5, p.h);

    // 4. Subtle masonry stone seams every 60x30
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let sx = drawX + 60; sx < drawX + p.w; sx += 60) {
      ctx.moveTo(sx, drawY + 4);
      ctx.lineTo(sx, drawY + Math.min(p.h, 30));
    }
    if (p.h > 36) {
      ctx.moveTo(drawX, drawY + 30);
      ctx.lineTo(drawX + p.w, drawY + 30);
    }
    ctx.stroke();

    // 5. Top catch-light bevel
    ctx.fillStyle = edgeColor;
    ctx.fillRect(drawX, drawY, p.w, Math.min(4, p.h));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(drawX, drawY, p.w, 1.5);
  }

  private drawSpikes(
    ctx: CanvasRenderingContext2D,
    s: RuntimeSpike,
    color: string,
    edgeColor: string
  ) {
    const toothSize = 15;

    if (s.dir === 'up' || s.dir === 'down') {
      const count = Math.max(1, Math.round(s.w / toothSize));
      const step = s.w / count;
      for (let i = 0; i < count; i++) {
        const x0 = s.x + i * step;
        const xMid = x0 + step / 2;
        const x1 = x0 + step;
        const tipY = s.dir === 'up' ? s.y : s.y + s.h;
        const baseY = s.dir === 'up' ? s.y + s.h : s.y;

        // Left lit brushed steel facet
        ctx.fillStyle = '#E5E7EB';
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        ctx.lineTo(xMid, tipY);
        ctx.lineTo(xMid, baseY);
        ctx.closePath();
        ctx.fill();

        // Right shaded facet
        ctx.fillStyle = '#6B7280';
        ctx.beginPath();
        ctx.moveTo(xMid, baseY);
        ctx.lineTo(xMid, tipY);
        ctx.lineTo(x1, baseY);
        ctx.closePath();
        ctx.fill();

        // Crimson hazard tip accent
        ctx.fillStyle = color;
        ctx.beginPath();
        const tipMixY = s.dir === 'up' ? tipY + s.h * 0.42 : tipY - s.h * 0.42;
        ctx.moveTo(xMid - step * 0.21, tipMixY);
        ctx.lineTo(xMid, tipY);
        ctx.lineTo(xMid + step * 0.21, tipMixY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        ctx.lineTo(xMid, tipY);
        ctx.lineTo(x1, baseY);
        ctx.stroke();
      }
    } else {
      const count = Math.max(1, Math.round(s.h / toothSize));
      const step = s.h / count;
      ctx.fillStyle = color;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const y0 = s.y + i * step;
        const yMid = y0 + step / 2;
        const y1 = y0 + step;
        if (s.dir === 'left') {
          ctx.moveTo(s.x + s.w, y0);
          ctx.lineTo(s.x, yMid);
          ctx.lineTo(s.x + s.w, y1);
        } else {
          ctx.moveTo(s.x, y0);
          ctx.lineTo(s.x + s.w, yMid);
          ctx.lineTo(s.x, y1);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawSaw(
    ctx: CanvasRenderingContext2D,
    saw: RuntimeSaw,
    color: string,
    edgeColor: string
  ) {
    ctx.save();
    ctx.translate(saw.cx, saw.cy);

    // Subtle cast shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.arc(3, 4, saw.r * 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(saw.angle);

    const teeth = 12;
    const outerR = saw.r;
    const innerR = saw.r * 0.73;

    // Crimson-tipped teeth
    ctx.fillStyle = color;
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const aMid = ((i + 0.5) / teeth) * Math.PI * 2;
      const x0 = Math.cos(a0) * innerR;
      const y0 = Math.sin(a0) * innerR;
      const x1 = Math.cos(aMid) * outerR;
      const y1 = Math.sin(aMid) * outerR;
      if (i === 0) ctx.moveTo(x0, y0);
      else ctx.lineTo(x0, y0);
      ctx.lineTo(x1, y1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brushed steel inner disc
    ctx.fillStyle = '#D1D5DB';
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.88, 0, Math.PI * 2);
    ctx.fill();

    // Machined ring
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    // Center axle bolt
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, 0, saw.r * 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCrusher(
    ctx: CanvasRenderingContext2D,
    cr: RuntimeCrusher,
    solidColor: string,
    hazardColor: string
  ) {
    // Dynamic cast shadow on the floor directly beneath crusher!
    const floorY = this.findFloorBelow(cr.x + cr.w / 2, cr.y + cr.h);
    if (floorY !== null) {
      const dist = Math.max(0, floorY - (cr.y + cr.h));
      const factor = Math.max(0.15, 1 - dist / 260);
      ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * factor})`;
      const sw = cr.w * (0.65 + 0.35 * factor);
      ctx.fillRect(cr.x + (cr.w - sw) / 2, floorY - 2, sw, 4);
    }

    // Metallic chrome hydraulic piston rails connecting crusher back to ceiling anchor
    if (cr.y > cr.baseY) {
      const h = cr.y - cr.baseY;
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(cr.x + 12, cr.baseY, 8, h);
      ctx.fillRect(cr.x + cr.w - 20, cr.baseY, 8, h);
      ctx.fillStyle = '#D1D5DB';
      ctx.fillRect(cr.x + 14, cr.baseY, 2.5, h);
      ctx.fillRect(cr.x + cr.w - 18, cr.baseY, 2.5, h);
    }

    // Cast drop shadow & iron body
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(cr.x + 4, cr.y + 4, cr.w, cr.h);

    ctx.fillStyle = solidColor;
    ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(cr.x, cr.y, cr.w, 2.5);

    // Hazard stripe on crushing face
    ctx.fillStyle = hazardColor;
    ctx.fillRect(cr.x, cr.y + cr.h - 8, cr.w, 8);

    // Subtle mechanical eye slits
    ctx.fillStyle = '#F7F3EA';
    const midX = cr.x + cr.w / 2;
    const midY = cr.y + cr.h / 2 - 2;
    ctx.fillRect(midX - 10, midY, 6, 4);
    ctx.fillRect(midX + 4, midY, 6, 4);
  }

  private drawDoor(ctx: CanvasRenderingContext2D, d: RuntimeDoor) {
    // Volumetric warm light beam spilling outward when unlocked
    if (!d.locked) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      const pulse = 0.24 + Math.sin(this.levelTimer * 3.8) * 0.06;

      // Floor light cone
      const floorCone = ctx.createLinearGradient(cx, d.y + d.h, cx, d.y + d.h + 18);
      floorCone.addColorStop(0, `rgba(251, 191, 36, ${pulse * 0.9})`);
      floorCone.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = floorCone;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y + d.h);
      ctx.lineTo(d.x + d.w, d.y + d.h);
      ctx.lineTo(d.x + d.w + 16, d.y + d.h + 12);
      ctx.lineTo(d.x - 16, d.y + d.h + 12);
      ctx.closePath();
      ctx.fill();

      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
      glow.addColorStop(0, `rgba(245, 158, 11, ${pulse})`);
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 48, cy - 48, 96, 96);
    }

    // Recessed stone archway backing
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(d.x - 3, d.y - 3, d.w + 6, d.h + 3);

    // Brushed brass frame
    ctx.fillStyle = '#92400E';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.fillStyle = '#B45309';
    ctx.fillRect(d.x, d.y, d.w, 3);

    // Glowing portal interior
    ctx.fillStyle = d.locked ? '#374151' : '#FEF3C7';
    ctx.fillRect(d.x + 4, d.y + 4, d.w - 8, d.h - 4);

    // Inner depth gradient
    ctx.fillStyle = d.locked ? '#1F2937' : '#F59E0B';
    ctx.fillRect(d.x + 8, d.y + 8, d.w - 16, d.h - 8);

    if (d.locked) {
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(d.x + 2, d.y + 6);
      ctx.lineTo(d.x + d.w - 2, d.y + d.h - 4);
      ctx.moveTo(d.x + d.w - 2, d.y + 6);
      ctx.lineTo(d.x + 2, d.y + d.h - 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(d.x + d.w - 11, d.y + d.h / 2 + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPlayerShadow(ctx: CanvasRenderingContext2D) {
    if (this.gravityDir !== 1) return;
    const p = this.player;
    const cx = p.x + p.w / 2;
    const floorY = this.findFloorBelow(cx, p.y + p.h);
    if (floorY === null) return;

    const dist = Math.max(0, floorY - (p.y + p.h));
    if (dist > 180) return;

    const scale = Math.max(0.25, 1 - dist / 180);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * scale})`;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, (p.w * 0.58) * scale, 3 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, accentColor: string) {
    const p = this.player;
    const cx = p.x + p.w / 2;
    const anchorY = this.gravityDir === 1 ? p.y + p.h : p.y;

    ctx.save();
    ctx.translate(cx, anchorY);
    ctx.scale(p.squashX, p.squashY);

    const drawY = this.gravityDir === 1 ? -p.h : 0;

    // Flowing cloth scarf ribbon tail
    const bandY = this.gravityDir === 1 ? drawY + 4 : drawY + p.h - 9;
    const tailDir = -p.facing;
    const speedFactor = Math.min(1, Math.abs(p.vx) / MOVE_SPEED);
    const wave = Math.sin(this.levelTimer * 15) * (1.2 + speedFactor * 2.5);
    const tailLen = 8 + speedFactor * 5;
    ctx.fillStyle = shadeHex(accentColor, -20);
    ctx.beginPath();
    ctx.moveTo(tailDir * (p.w / 2), bandY + 1);
    ctx.lineTo(tailDir * (p.w / 2 + tailLen), bandY + 2 + wave);
    ctx.lineTo(tailDir * (p.w / 2 + tailLen - 2), bandY + 6 + wave);
    ctx.lineTo(tailDir * (p.w / 2), bandY + 5);
    ctx.closePath();
    ctx.fill();

    // Beveled 2.5D body
    ctx.fillStyle = '#181A22';
    ctx.fillRect(-p.w / 2, drawY, p.w, p.h);

    // Subtle right side shading & top rim highlight
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(p.w / 2 - 4, drawY, 4, p.h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(-p.w / 2, drawY, p.w, 2);

    // Headband / Scarf stripe
    ctx.fillStyle = accentColor;
    ctx.fillRect(-p.w / 2, bandY, p.w, 5);

    // Expressive blinking eyes
    const blinking = p.blinkTimer < 0;
    const eyeOffset = p.facing * 3;
    const eyeY = this.gravityDir === 1 ? drawY + 11 : drawY + p.h - 17;
    if (blinking) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5 + eyeOffset, eyeY + 2, 4, 1.5);
      ctx.fillRect(2 + eyeOffset, eyeY + 2, 4, 1.5);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5 + eyeOffset, eyeY, 4, 5);
      ctx.fillRect(2 + eyeOffset, eyeY, 4, 5);

      ctx.fillStyle = '#0F1117';
      const pupilShift = p.facing > 0 ? 1.5 : 0;
      ctx.fillRect(-5 + eyeOffset + pupilShift, eyeY + 1.5, 2, 2.5);
      ctx.fillRect(2 + eyeOffset + pupilShift, eyeY + 1.5, 2, 2.5);
    }

    ctx.restore();
  }

  private drawSpotlight(ctx: CanvasRenderingContext2D, radius: number) {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;

    const grad = ctx.createRadialGradient(px, py, radius * 0.45, px, py, radius);
    grad.addColorStop(0, 'rgba(10, 11, 16, 0)');
    grad.addColorStop(0.75, 'rgba(10, 11, 16, 0.75)');
    grad.addColorStop(1, 'rgba(10, 11, 16, 0.97)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    for (const d of this.doors) {
      if (d.vanished || d.locked) continue;
      const dx = d.x + d.w / 2;
      const dy = d.y + d.h / 2;
      const doorGlow = ctx.createRadialGradient(dx, dy, 4, dx, dy, 48);
      doorGlow.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
      doorGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = doorGlow;
      ctx.fillRect(dx - 48, dy - 48, 96, 96);
    }
  }
}
