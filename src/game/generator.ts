import { LEVELS, STAGE_PALETTES } from './levels';
import {
  CrusherDef,
  DoorDef,
  GravityPadDef,
  LevelDef,
  PlatformDef,
  SawDef,
  SpikeDef,
  TILE,
  TriggerDef,
  WallNoteDef,
} from './types';

const T = TILE;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ENDLESS_TITLES = [
  'Shifting Foundations',
  'Kinetic Gauntlet',
  'False Horizon',
  'Razor Margin',
  'Gravity Debt',
  'Crumbling Odds',
  'Iron Ambush',
  'Blind Leap',
  'Split Timing',
  'Sawtooth Trial',
  'Deceptive Calm',
  'Last Inch',
];

const ENDLESS_SUBTITLES = [
  'Generated fresh. Still rigged.',
  'No two betrayals are alike.',
  'Endless stages. Finite patience.',
  'Trust the air more than the floor.',
  'Watch the ceiling and your footing.',
  'Every step is a negotiation.',
];

type SegmentKind =
  | 'drop_bridge'
  | 'crumble_stones'
  | 'ambush_spike'
  | 'crusher_lane'
  | 'bounce_vault'
  | 'moving_bridge'
  | 'saw_corridor'
  | 'opposite_strip';

interface SegmentBuildContext {
  slotIdx: number;
  startTx: number;
  wTx: number;
  tier: number;
  rng: () => number;
  platforms: PlatformDef[];
  spikes: SpikeDef[];
  saws: SawDef[];
  crushers: CrusherDef[];
  triggers: TriggerDef[];
}

function buildSegment(kind: SegmentKind, ctx: SegmentBuildContext) {
  const { slotIdx, startTx, wTx, tier, rng, platforms, spikes, saws, crushers, triggers } = ctx;
  const pfx = `seg${slotIdx}`;
  const speedScale = Math.min(1.45, 1 + tier * 0.04);

  switch (kind) {
    case 'drop_bridge': {
      const leftW = 1.5;
      const dropW = 2.5;
      const rightW = wTx - leftW - dropW;
      platforms.push({
        id: `${pfx}_l`,
        x: startTx * T,
        y: 14 * T,
        w: leftW * T,
        h: 4 * T,
        kind: 'solid',
      });
      platforms.push({
        id: `${pfx}_drop`,
        x: (startTx + leftW) * T,
        y: 14 * T,
        w: dropW * T,
        h: 4 * T,
        kind: 'solid',
        onTrigger: { action: 'drop', delay: 0 },
      });
      platforms.push({
        id: `${pfx}_r`,
        x: (startTx + leftW + dropW) * T,
        y: 14 * T,
        w: rightW * T,
        h: 4 * T,
        kind: 'solid',
      });
      triggers.push({
        id: `${pfx}_trig`,
        zone: { x: (startTx + 0.2) * T, y: 10 * T, w: 1.3 * T, h: 4 * T },
        targetIds: [`${pfx}_drop`],
      });
      break;
    }

    case 'crumble_stones': {
      const delay = Math.max(0.22, 0.34 - tier * 0.01);
      platforms.push({
        id: `${pfx}_entry`,
        x: startTx * T,
        y: 14 * T,
        w: 1 * T,
        h: 4 * T,
        kind: 'solid',
      });
      if (wTx >= 7) {
        platforms.push({
          id: `${pfx}_c1`,
          x: (startTx + 1.9) * T,
          y: 13.5 * T,
          w: 2.1 * T,
          h: T,
          kind: 'crumble',
          crumbleDelay: delay,
        });
        platforms.push({
          id: `${pfx}_c2`,
          x: (startTx + 4.8) * T,
          y: 13.5 * T,
          w: 2.0 * T,
          h: T,
          kind: 'crumble',
          crumbleDelay: delay,
        });
      } else {
        platforms.push({
          id: `${pfx}_c1`,
          x: (startTx + 2.0) * T,
          y: 13.5 * T,
          w: 2.4 * T,
          h: T,
          kind: 'crumble',
          crumbleDelay: delay,
        });
      }
      break;
    }

    case 'ambush_spike': {
      platforms.push({
        id: `${pfx}_floor`,
        x: startTx * T,
        y: 14 * T,
        w: wTx * T,
        h: 4 * T,
        kind: 'solid',
      });
      const spTx = startTx + Math.floor(wTx * 0.45);
      spikes.push({
        id: `${pfx}_sp`,
        x: spTx * T,
        y: 14 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 340 * speedScale },
      });
      triggers.push({
        id: `${pfx}_trig`,
        zone: { x: (spTx - 1.8) * T, y: 10.5 * T, w: 1.4 * T, h: 3.5 * T },
        targetIds: [`${pfx}_sp`],
      });
      break;
    }

    case 'crusher_lane': {
      platforms.push({
        id: `${pfx}_floor`,
        x: startTx * T,
        y: 14 * T,
        w: wTx * T,
        h: 4 * T,
        kind: 'solid',
      });
      platforms.push({
        id: `${pfx}_ceil`,
        x: (startTx + 0.5) * T,
        y: 0,
        w: (wTx - 1) * T,
        h: 4.5 * T,
        kind: 'solid',
      });
      const crX = startTx + wTx * 0.5 - 1;
      crushers.push({
        id: `${pfx}_cr`,
        x: crX * T,
        y: 4.5 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 12 * T,
        slamSpeed: 740 * speedScale,
        returnSpeed: 140,
        waitTime: 0.42,
      });
      triggers.push({
        id: `${pfx}_trig`,
        zone: { x: (crX - 1.4) * T, y: 10 * T, w: 1.5 * T, h: 4 * T },
        targetIds: [`${pfx}_cr`],
      });
      break;
    }

    case 'bounce_vault': {
      platforms.push({
        id: `${pfx}_l`,
        x: startTx * T,
        y: 14 * T,
        w: 2.2 * T,
        h: 4 * T,
        kind: 'solid',
      });
      platforms.push({
        id: `${pfx}_bpad`,
        x: (startTx + 0.4) * T,
        y: 13.5 * T,
        w: 1.6 * T,
        h: 0.5 * T,
        kind: 'bounce',
        bounceVy: -740,
      });
      platforms.push({
        id: `${pfx}_wall`,
        x: (startTx + 2.6) * T,
        y: 11 * T,
        w: 1.2 * T,
        h: 7 * T,
        kind: 'solid',
      });
      spikes.push({
        id: `${pfx}_wsp`,
        x: (startTx + 2.6) * T,
        y: 11 * T - 18,
        w: 1.2 * T,
        h: 18,
        dir: 'up',
      });
      platforms.push({
        id: `${pfx}_r`,
        x: (startTx + 4.3) * T,
        y: 14 * T,
        w: (wTx - 4.3) * T,
        h: 4 * T,
        kind: 'solid',
      });
      break;
    }

    case 'moving_bridge': {
      platforms.push({
        id: `${pfx}_l`,
        x: startTx * T,
        y: 14 * T,
        w: 1 * T,
        h: 4 * T,
        kind: 'solid',
      });
      platforms.push({
        id: `${pfx}_mov`,
        x: (startTx + 1.4) * T,
        y: 14 * T,
        w: 2 * T,
        h: T,
        kind: 'moving',
        movePath: [
          { x: (startTx + 1.4) * T, y: 14 * T },
          { x: (startTx + wTx - 3.2) * T, y: 14 * T },
        ],
        moveSpeed: 95 + Math.min(65, tier * 4),
      });
      platforms.push({
        id: `${pfx}_r`,
        x: (startTx + wTx - 1) * T,
        y: 14 * T,
        w: 1 * T,
        h: 4 * T,
        kind: 'solid',
      });
      break;
    }

    case 'saw_corridor': {
      platforms.push({
        id: `${pfx}_floor`,
        x: startTx * T,
        y: 14 * T,
        w: wTx * T,
        h: 4 * T,
        kind: 'solid',
      });
      const vertical = rng() > 0.5;
      const midX = startTx + wTx * 0.5;
      saws.push({
        id: `${pfx}_saw`,
        cx: midX * T,
        cy: vertical ? 11.2 * T : 13.4 * T,
        r: 16,
        path: vertical
          ? [
              { x: midX * T, y: 10.2 * T },
              { x: midX * T, y: 13.5 * T },
            ]
          : [
              { x: (startTx + 1.3) * T, y: 13.4 * T },
              { x: (startTx + wTx - 1.3) * T, y: 13.4 * T },
            ],
        speed: 120 + Math.min(80, tier * 5),
      });
      break;
    }

    case 'opposite_strip': {
      const pitOffset = Math.floor(wTx * 0.45);
      platforms.push({
        id: `${pfx}_l`,
        x: startTx * T,
        y: 14 * T,
        w: pitOffset * T,
        h: 4 * T,
        kind: 'solid',
      });
      platforms.push({
        id: `${pfx}_pit`,
        x: (startTx + pitOffset) * T,
        y: 16 * T,
        w: 2 * T,
        h: 2 * T,
        kind: 'solid',
      });
      spikes.push({
        id: `${pfx}_sp`,
        x: (startTx + pitOffset) * T,
        y: 16 * T - 22,
        w: 2 * T,
        h: 22,
        dir: 'up',
      });
      platforms.push({
        id: `${pfx}_r`,
        x: (startTx + pitOffset + 2) * T,
        y: 14 * T,
        w: (wTx - pitOffset - 2) * T,
        h: 4 * T,
        kind: 'solid',
      });
      triggers.push({
        id: `${pfx}_rev`,
        zone: { x: (startTx + 0.3) * T, y: 10 * T, w: 1.2 * T, h: 4 * T },
        effect: 'reverse_controls',
        bannerText: 'CONTROLS REVERSED',
      });
      break;
    }
  }
}

export function generateEndlessStage(stageId: number): LevelDef {
  const rng = mulberry32(stageId * 2654435761);
  const endlessIndex = stageId - LEVELS.length; // 1 for Stage 17, 2 for Stage 18...
  const tier = Math.floor((endlessIndex - 1) / 3);

  const paletteKeys = Object.keys(STAGE_PALETTES).map(Number);
  const paletteIdx = paletteKeys[(stageId - 1) % paletteKeys.length];
  const palette = STAGE_PALETTES[paletteIdx];

  const chapter = 5 + Math.floor((endlessIndex - 1) / 4);
  const title = ENDLESS_TITLES[(stageId * 5) % ENDLESS_TITLES.length];
  const subtitle = ENDLESS_SUBTITLES[(stageId * 3) % ENDLESS_SUBTITLES.length];

  const platforms: PlatformDef[] = [
    { id: 'start_pad', x: 0, y: 14 * T, w: 5 * T, h: 4 * T, kind: 'solid' },
  ];
  const spikes: SpikeDef[] = [];
  const saws: SawDef[] = [];
  const crushers: CrusherDef[] = [];
  const gravityPads: GravityPadDef[] = [];
  const triggers: TriggerDef[] = [];
  const doors: DoorDef[] = [];
  const notes: WallNoteDef[] = [];

  const pool: SegmentKind[] = [
    'drop_bridge',
    'crumble_stones',
    'ambush_spike',
    'crusher_lane',
    'bounce_vault',
    'moving_bridge',
    'saw_corridor',
  ];

  // Pick 3 varied segments
  const chosen: SegmentKind[] = [];
  let usedOpposite = false;

  const slots = [
    { startTx: 5, wTx: 7 },
    { startTx: 12, wTx: 7 },
    { startTx: 19, wTx: 6 },
  ];

  slots.forEach((slot, idx) => {
    let candidates = pool.filter((k) => !chosen.includes(k));
    if (idx === 1 && !usedOpposite && endlessIndex >= 2 && rng() < 0.28) {
      candidates = ['opposite_strip'];
      usedOpposite = true;
    }
    const pick = candidates[Math.floor(rng() * candidates.length)] ?? 'ambush_spike';
    chosen.push(pick);

    buildSegment(pick, {
      slotIdx: idx + 1,
      startTx: slot.startTx,
      wTx: slot.wTx,
      tier,
      rng,
      platforms,
      spikes,
      saws,
      crushers,
      triggers,
    });
  });

  // Build Exit Zone (tx 25..32)
  const exitMode = Math.floor(rng() * 3);
  if (exitMode === 0) {
    // Ambush spike right before exit
    platforms.push({ id: 'exit_floor', x: 25 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' });
    spikes.push({
      id: 'exit_sp',
      x: 26.8 * T,
      y: 14 * T - 20,
      w: T,
      h: 20,
      dir: 'up',
      initiallyHidden: true,
      emergeOffset: { dx: 0, dy: 22 },
      onTrigger: { action: 'emerge', speed: 360 },
    });
    triggers.push({
      id: 'exit_sp_trig',
      zone: { x: 25 * T, y: 10 * T, w: 1.4 * T, h: 4 * T },
      targetIds: ['exit_sp'],
    });
    doors.push({ id: 'door', x: 29.5 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' });
  } else if (exitMode === 1) {
    // Shy exit door hops onto an upper balcony inside Exit Zone!
    platforms.push({ id: 'exit_floor', x: 25 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' });
    platforms.push({
      id: 'exit_bpad',
      x: 25.4 * T,
      y: 13.5 * T,
      w: 1.6 * T,
      h: 0.5 * T,
      kind: 'bounce',
      bounceVy: -700,
    });
    platforms.push({
      id: 'exit_balc',
      x: 27.5 * T,
      y: 10 * T,
      w: 3.5 * T,
      h: T,
      kind: 'solid',
    });
    doors.push({
      id: 'door',
      x: 29.5 * T,
      y: 14 * T - 44,
      w: 32,
      h: 44,
      behavior: 'dodge_once',
      dodgeTargets: [{ x: 28.8 * T, y: 10 * T - 44 }],
      triggerRadius: 72,
    });
  } else {
    // Crumbling threshold + rushing floor saw
    platforms.push({
      id: 'exit_cr',
      x: 25 * T,
      y: 14 * T,
      w: 2.2 * T,
      h: T,
      kind: 'crumble',
      crumbleDelay: 0.3,
    });
    platforms.push({ id: 'exit_floor', x: 27.2 * T, y: 14 * T, w: 4.8 * T, h: 4 * T, kind: 'solid' });
    saws.push({
      id: 'exit_saw',
      cx: 31.2 * T,
      cy: 13.4 * T,
      r: 16,
      initiallyHidden: true,
      onTrigger: { action: 'move_to', targetX: 23 * T, targetY: 13.4 * T, speed: 300 },
    });
    triggers.push({
      id: 'exit_saw_trig',
      zone: { x: 25.5 * T, y: 10 * T, w: 1.5 * T, h: 4 * T },
      targetIds: ['exit_saw'],
    });
    doors.push({ id: 'door', x: 29.6 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' });
  }

  // Every 6th endless stage gets atmospheric spotlight darkness
  const isSpotlight = endlessIndex % 6 === 0;

  return {
    id: stageId,
    chapter,
    chapterName: 'Endless Trials',
    name: `${title} #${endlessIndex}`,
    subtitle: isSpotlight ? 'Darkness falls. Follow the amber glow.' : subtitle,
    palette,
    spawn: { x: 1.8 * T, y: 14 * T - 28 },
    spotlightRadius: isSpotlight ? 165 : undefined,
    platforms,
    spikes,
    saws,
    crushers,
    gravityPads,
    triggers,
    doors,
    notes,
  };
}

export function getStage(stageId: number): LevelDef {
  if (stageId <= LEVELS.length) {
    return LEVELS.find((l) => l.id === stageId) ?? LEVELS[0];
  }
  return generateEndlessStage(stageId);
}
