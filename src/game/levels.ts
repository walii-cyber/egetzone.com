import { LevelDef, StagePalette, TILE } from './types';

export const STAGE_PALETTES: Record<number, StagePalette> = {
  1: {
    bg: '#F3EDE0',
    grid: 'rgba(23, 25, 35, 0.045)',
    solid: '#171923',
    solidEdge: '#323648',
    hazard: '#DC2626',
    hazardEdge: '#991B1B',
    accent: '#EA580C',
    noteColor: 'rgba(23, 25, 35, 0.48)',
  },
  2: {
    bg: '#E2E9F0',
    grid: 'rgba(22, 32, 46, 0.055)',
    solid: '#16202E',
    solidEdge: '#324359',
    hazard: '#E11D48',
    hazardEdge: '#9F1239',
    accent: '#D97706',
    noteColor: 'rgba(22, 32, 46, 0.52)',
  },
  3: {
    bg: '#F1E5CC',
    grid: 'rgba(35, 27, 22, 0.05)',
    solid: '#231B16',
    solidEdge: '#43352C',
    hazard: '#B91C1C',
    hazardEdge: '#7F1D1D',
    accent: '#2563EB',
    noteColor: 'rgba(35, 27, 22, 0.5)',
  },
  4: {
    bg: '#1E222D',
    grid: 'rgba(247, 243, 234, 0.045)',
    solid: '#0C0E14',
    solidEdge: '#353B4E',
    hazard: '#F43F5E',
    hazardEdge: '#9F1239',
    accent: '#F59E0B',
    noteColor: 'rgba(247, 243, 234, 0.42)',
  },
  5: {
    bg: '#DFEAE2',
    grid: 'rgba(20, 34, 28, 0.05)',
    solid: '#14221C',
    solidEdge: '#2A4338',
    hazard: '#DC2626',
    hazardEdge: '#991B1B',
    accent: '#0D9488',
    noteColor: 'rgba(20, 34, 28, 0.5)',
  },
  6: {
    bg: '#1B1D2C',
    grid: 'rgba(247, 243, 234, 0.045)',
    solid: '#0C0D16',
    solidEdge: '#323650',
    hazard: '#FB7185',
    hazardEdge: '#BE123C',
    accent: '#FBBF24',
    noteColor: 'rgba(247, 243, 234, 0.44)',
  },
};

const PALETTES = STAGE_PALETTES;

const T = TILE; // 30px

export const LEVELS: LevelDef[] = [
  // =========================================================
  // STAGE 1: Warm Welcome
  // =========================================================
  {
    id: 1,
    chapter: 1,
    chapterName: 'False Security',
    name: 'Warm Welcome',
    subtitle: 'Just walk to the door. Easy.',
    palette: PALETTES[1],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'floor_l', x: 0, y: 14 * T, w: 12 * T, h: 4 * T, kind: 'solid' },
      {
        id: 'trap_floor',
        x: 12 * T,
        y: 14 * T,
        w: 3 * T,
        h: 4 * T,
        kind: 'solid',
        onTrigger: { action: 'drop', delay: 0 },
      },
      { id: 'floor_r', x: 15 * T, y: 14 * T, w: 17 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'door_spike',
        x: 24 * T,
        y: 14 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 340 },
      },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_drop',
        zone: { x: 10.2 * T, y: 11 * T, w: 1.5 * T, h: 3 * T },
        targetIds: ['trap_floor'],
      },
      {
        id: 't_spike',
        zone: { x: 21.8 * T, y: 11 * T, w: 1.5 * T, h: 3 * T },
        targetIds: ['door_spike'],
      },
    ],
    doors: [
      { id: 'door', x: 28 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 13.5 * T, y: 10 * T, text: 'Totally solid floor.' },
      { x: 24.5 * T, y: 10 * T, text: 'Almost there.' },
    ],
  },

  // =========================================================
  // STAGE 2: Trust Fall
  // =========================================================
  {
    id: 2,
    chapter: 1,
    chapterName: 'False Security',
    name: 'Trust Fall',
    subtitle: 'Three pillars. Two lies.',
    palette: PALETTES[1],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'start', x: 0, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' },
      { id: 'p1', x: 9.5 * T, y: 13 * T, w: 2.5 * T, h: 5 * T, kind: 'solid' },
      {
        id: 'p2',
        x: 14.5 * T,
        y: 12 * T,
        w: 2.5 * T,
        h: 6 * T,
        kind: 'crumble',
        crumbleDelay: 0.24,
      },
      { id: 'p3', x: 19.5 * T, y: 13 * T, w: 3 * T, h: 5 * T, kind: 'solid' },
      { id: 'end', x: 25 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'p3_spike',
        x: 21 * T,
        y: 13 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 320 },
      },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_p3',
        zone: { x: 19.2 * T, y: 9 * T, w: 1.5 * T, h: 4 * T },
        targetIds: ['p3_spike'],
      },
    ],
    doors: [
      { id: 'door', x: 28.5 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 15.7 * T, y: 8.5 * T, text: 'Keep moving.' },
    ],
  },

  // =========================================================
  // STAGE 3: Door Shy
  // =========================================================
  {
    id: 3,
    chapter: 1,
    chapterName: 'False Security',
    name: 'Door Shy',
    subtitle: 'Personal space matters.',
    palette: PALETTES[1],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'f1', x: 0, y: 14 * T, w: 10 * T, h: 4 * T, kind: 'solid' },
      { id: 'f2', x: 12 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' },
      { id: 'f3', x: 21 * T, y: 14 * T, w: 11 * T, h: 4 * T, kind: 'solid' },
      { id: 'pit1', x: 10 * T, y: 16 * T, w: 2 * T, h: 2 * T, kind: 'solid' },
      { id: 'pit2', x: 19 * T, y: 16 * T, w: 2 * T, h: 2 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 's1', x: 10 * T, y: 16 * T - 22, w: 2 * T, h: 22, dir: 'up' },
      { id: 's2', x: 19 * T, y: 16 * T - 22, w: 2 * T, h: 22, dir: 'up' },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [],
    doors: [
      {
        id: 'door',
        x: 27.5 * T,
        y: 14 * T - 44,
        w: 32,
        h: 44,
        behavior: 'dodge_once',
        dodgeTargets: [{ x: 14.5 * T, y: 14 * T - 44 }],
        triggerRadius: 74,
      },
    ],
    notes: [
      { x: 27.5 * T, y: 10 * T, text: 'Wait for it...' },
    ],
  },

  // =========================================================
  // STAGE 4: Ceiling Inspector
  // =========================================================
  {
    id: 4,
    chapter: 1,
    chapterName: 'False Security',
    name: 'Ceiling Inspector',
    subtitle: 'Look up before you sprint.',
    palette: PALETTES[1],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'floor', x: 0, y: 14 * T, w: 32 * T, h: 4 * T, kind: 'solid' },
      { id: 'ceiling', x: 0, y: 0, w: 32 * T, h: 6 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'end_spike',
        x: 25.5 * T,
        y: 14 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 340 },
      },
    ],
    saws: [],
    crushers: [
      {
        id: 'c1',
        x: 8 * T,
        y: 6 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 12 * T,
        slamSpeed: 760,
        returnSpeed: 135,
        waitTime: 0.45,
      },
      {
        id: 'c2',
        x: 14.5 * T,
        y: 6 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 12 * T,
        slamSpeed: 780,
        returnSpeed: 135,
        waitTime: 0.45,
      },
      {
        id: 'c3',
        x: 21 * T,
        y: 6 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 12 * T,
        slamSpeed: 820,
        returnSpeed: 135,
        waitTime: 0.45,
      },
    ],
    gravityPads: [],
    triggers: [
      { id: 'tc1', zone: { x: 6.5 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['c1'] },
      { id: 'tc2', zone: { x: 13 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['c2'] },
      { id: 'tc3', zone: { x: 19.5 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['c3'] },
      { id: 'ts1', zone: { x: 23.6 * T, y: 10 * T, w: 1.4 * T, h: 4 * T }, targetIds: ['end_spike'] },
    ],
    doors: [
      { id: 'door', x: 28.5 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 15.5 * T, y: 10.2 * T, text: 'Bait. Pause. Dash.' },
    ],
  },

  // =========================================================
  // STAGE 5: Floor is Optional
  // =========================================================
  {
    id: 5,
    chapter: 2,
    chapterName: 'Kinetic Betrayal',
    name: 'Floor is Optional',
    subtitle: 'Every other step is a trap.',
    palette: PALETTES[2],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'seg0', x: 0, y: 14 * T, w: 6 * T, h: 4 * T, kind: 'solid' },
      {
        id: 'seg1',
        x: 6 * T,
        y: 14 * T,
        w: 3 * T,
        h: 4 * T,
        kind: 'solid',
        onTrigger: { action: 'drop', delay: 0 },
      },
      { id: 'seg2', x: 9 * T, y: 14 * T, w: 3 * T, h: 4 * T, kind: 'solid' },
      {
        id: 'seg3',
        x: 12 * T,
        y: 14 * T,
        w: 3 * T,
        h: 4 * T,
        kind: 'solid',
        onTrigger: { action: 'drop', delay: 0 },
      },
      { id: 'seg4', x: 15 * T, y: 14 * T, w: 3 * T, h: 4 * T, kind: 'solid' },
      {
        id: 'seg5',
        x: 18 * T,
        y: 14 * T,
        w: 3 * T,
        h: 4 * T,
        kind: 'solid',
        onTrigger: { action: 'drop', delay: 0 },
      },
      { id: 'seg6', x: 21 * T, y: 14 * T, w: 11 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'land_spike',
        x: 21.5 * T,
        y: 14 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 360 },
      },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      { id: 't1', zone: { x: 5 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['seg1'] },
      { id: 't3', zone: { x: 11 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['seg3'] },
      { id: 't5', zone: { x: 17 * T, y: 10 * T, w: 1.5 * T, h: 4 * T }, targetIds: ['seg5'] },
      { id: 'tsp', zone: { x: 19 * T, y: 9 * T, w: 2 * T, h: 5 * T }, targetIds: ['land_spike'] },
    ],
    doors: [
      { id: 'door', x: 28 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 13.5 * T, y: 9 * T, text: 'Hop rhythmically.' },
    ],
  },

  // =========================================================
  // STAGE 6: Spring Loaded
  // =========================================================
  {
    id: 6,
    chapter: 2,
    chapterName: 'Kinetic Betrayal',
    name: 'Spring Loaded',
    subtitle: 'Not every launch goes straight up.',
    palette: PALETTES[2],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'start', x: 0, y: 14 * T, w: 9 * T, h: 4 * T, kind: 'solid' },
      { id: 'b1', x: 6.2 * T, y: 13.5 * T, w: 2 * T, h: 0.5 * T, kind: 'bounce', bounceVy: -760 },
      { id: 'mid', x: 10 * T, y: 9 * T, w: 6 * T, h: T, kind: 'solid' },
      { id: 'b2', x: 13.8 * T, y: 8.5 * T, w: 2 * T, h: 0.5 * T, kind: 'bounce', bounceVy: -760 },
      { id: 'ceil_block', x: 12 * T, y: 0, w: 5.5 * T, h: 1.5 * T, kind: 'solid' },
      { id: 'high_right', x: 19 * T, y: 7 * T, w: 5 * T, h: T, kind: 'solid' },
      { id: 'exit', x: 26 * T, y: 12 * T, w: 6 * T, h: 6 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 'ceil_sp', x: 12.5 * T, y: 1.5 * T, w: 4.5 * T, h: 22, dir: 'down' },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [],
    doors: [
      { id: 'door', x: 28.5 * T, y: 12 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 18 * T, y: 4.5 * T, text: 'Steer right mid-air!' },
    ],
  },

  // =========================================================
  // STAGE 7: Patience Test
  // =========================================================
  {
    id: 7,
    chapter: 2,
    chapterName: 'Kinetic Betrayal',
    name: 'Patience Test',
    subtitle: 'Open the gate. Watch the floor.',
    palette: PALETTES[2],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'floor', x: 0, y: 14 * T, w: 32 * T, h: 4 * T, kind: 'solid' },
      { id: 'step', x: 7.5 * T, y: 12 * T, w: 2.5 * T, h: 0.8 * T, kind: 'solid' },
      { id: 'switch_plat', x: 12 * T, y: 10 * T, w: 4 * T, h: 0.8 * T, kind: 'solid' },
      {
        id: 'gate',
        x: 23 * T,
        y: 6 * T,
        w: 1.2 * T,
        h: 8 * T,
        kind: 'solid',
        onTrigger: { action: 'move_to', targetX: 23 * T, targetY: 14.5 * T, speed: 340 },
      },
    ],
    spikes: [],
    saws: [
      {
        id: 'rush_saw',
        cx: 30.5 * T,
        cy: 13.4 * T,
        r: 18,
        initiallyHidden: true,
        onTrigger: { action: 'move_to', targetX: -1 * T, targetY: 13.4 * T, speed: 340, delay: 0.2 },
      },
    ],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_gate',
        zone: { x: 13 * T, y: 8 * T, w: 2 * T, h: 2 * T },
        requireGrounded: true,
        targetIds: ['gate', 'rush_saw'],
        bannerText: 'GATE LOWERED',
      },
    ],
    doors: [
      { id: 'door', x: 27.5 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 14 * T, y: 7.2 * T, text: 'Touch switch platform' },
    ],
  },

  // =========================================================
  // STAGE 8: Twin Doors
  // =========================================================
  {
    id: 8,
    chapter: 2,
    chapterName: 'Kinetic Betrayal',
    name: 'Twin Doors',
    subtitle: '50% chance. 100% rigged.',
    palette: PALETTES[2],
    spawn: { x: 15.6 * T, y: 15 * T - 28 },
    platforms: [
      { id: 'center', x: 13.5 * T, y: 15 * T, w: 5 * T, h: 3 * T, kind: 'solid' },
      { id: 'l1', x: 8.5 * T, y: 13 * T, w: 3.5 * T, h: T, kind: 'solid' },
      { id: 'l2', x: 3 * T, y: 10.5 * T, w: 4.5 * T, h: T, kind: 'solid' },
      { id: 'r1', x: 20 * T, y: 13 * T, w: 3.5 * T, h: T, kind: 'solid' },
      { id: 'r2', x: 24.5 * T, y: 10.5 * T, w: 4.5 * T, h: T, kind: 'solid' },
      {
        id: 'fake_door_bridge',
        x: 9 * T,
        y: 10.5 * T,
        w: 14 * T,
        h: T,
        kind: 'solid',
        initiallyHidden: true,
        onTrigger: { action: 'appear' },
      },
    ],
    spikes: [],
    saws: [
      {
        id: 'bridge_saw',
        cx: 16 * T,
        cy: 9.8 * T,
        r: 17,
        path: [
          { x: 11 * T, y: 9.8 * T },
          { x: 21 * T, y: 9.8 * T },
        ],
        speed: 145,
      },
    ],
    crushers: [],
    gravityPads: [],
    triggers: [],
    doors: [
      {
        id: 'real_door',
        x: 4.2 * T,
        y: 10.5 * T - 44,
        w: 32,
        h: 44,
        behavior: 'normal',
        startsLocked: true,
      },
      {
        id: 'fake_door',
        x: 26.8 * T,
        y: 10.5 * T - 44,
        w: 32,
        h: 44,
        behavior: 'fake_explode',
      },
    ],
    notes: [
      { x: 16 * T, y: 5.5 * T, text: 'Pick a door.' },
    ],
  },

  // =========================================================
  // STAGE 9: Opposite Day
  // =========================================================
  {
    id: 9,
    chapter: 3,
    chapterName: 'Mind Games',
    name: 'Opposite Day',
    subtitle: 'Left is right. Right is wrong.',
    palette: PALETTES[3],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'f1', x: 0, y: 14 * T, w: 10 * T, h: 4 * T, kind: 'solid' },
      { id: 'f2', x: 12.5 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' },
      { id: 'f3', x: 22 * T, y: 14 * T, w: 10 * T, h: 4 * T, kind: 'solid' },
      { id: 'pit1', x: 10 * T, y: 16 * T, w: 2.5 * T, h: 2 * T, kind: 'solid' },
      { id: 'pit2', x: 19.5 * T, y: 16 * T, w: 2.5 * T, h: 2 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 's1', x: 10 * T, y: 16 * T - 22, w: 2.5 * T, h: 22, dir: 'up' },
      { id: 's2', x: 19.5 * T, y: 16 * T - 22, w: 2.5 * T, h: 22, dir: 'up' },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_rev',
        zone: { x: 13.5 * T, y: 10 * T, w: 2 * T, h: 4 * T },
        effect: 'reverse_controls',
        bannerText: 'CONTROLS REVERSED',
      },
    ],
    doors: [
      { id: 'door', x: 28 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 16 * T, y: 8.5 * T, text: 'Brain check ahead.' },
    ],
  },

  // =========================================================
  // STAGE 10: Gravity Sickness
  // =========================================================
  {
    id: 10,
    chapter: 3,
    chapterName: 'Mind Games',
    name: 'Gravity Sickness',
    subtitle: 'Ceiling is the new floor.',
    palette: PALETTES[3],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'start', x: 0, y: 14 * T, w: 10 * T, h: 4 * T, kind: 'solid' },
      { id: 'ceil', x: 7.5 * T, y: 2 * T, w: 17 * T, h: 2 * T, kind: 'solid' },
      { id: 'end', x: 22 * T, y: 14 * T, w: 10 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 'cs1', x: 13 * T, y: 4 * T, w: 1.5 * T, h: 20, dir: 'down' },
      { id: 'cs2', x: 18 * T, y: 4 * T, w: 1.5 * T, h: 20, dir: 'down' },
    ],
    saws: [],
    crushers: [],
    gravityPads: [
      { id: 'gp_up', x: 7.8 * T, y: 13.1 * T, w: 1.8 * T, h: 0.9 * T, targetGravity: -1 },
      { id: 'gp_dn', x: 22.3 * T, y: 4 * T, w: 1.8 * T, h: 0.9 * T, targetGravity: 1 },
    ],
    triggers: [],
    doors: [
      { id: 'door', x: 28 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [
      { x: 16 * T, y: 9.2 * T, text: 'Flip up. Flip down.' },
    ],
  },

  // =========================================================
  // STAGE 11: Follow the Leader
  // =========================================================
  {
    id: 11,
    chapter: 3,
    chapterName: 'Mind Games',
    name: 'Follow the Leader',
    subtitle: 'Do not look back.',
    palette: PALETTES[3],
    spawn: { x: 4 * T, y: 14 * T - 28 },
    platforms: [
      { id: 's1', x: 0, y: 14 * T, w: 12 * T, h: 4 * T, kind: 'solid' },
      { id: 'c1', x: 13.5 * T, y: 14 * T, w: 3 * T, h: T, kind: 'crumble', crumbleDelay: 0.32 },
      { id: 'c2', x: 18 * T, y: 13 * T, w: 3 * T, h: T, kind: 'crumble', crumbleDelay: 0.32 },
      { id: 'end', x: 22.5 * T, y: 14 * T, w: 9.5 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 'sp1', x: 9 * T, y: 14 * T - 20, w: T, h: 20, dir: 'up' },
      { id: 'sp2', x: 25 * T, y: 14 * T - 20, w: T, h: 20, dir: 'up' },
    ],
    saws: [
      {
        id: 'chaser',
        cx: 1.2 * T,
        cy: 13 * T,
        r: 22,
        initiallyHidden: true,
        chasePlayer: true,
        chaseSpeed: 185,
        onTrigger: { action: 'appear' },
      },
    ],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_chase',
        zone: { x: 5.5 * T, y: 10 * T, w: 2 * T, h: 4 * T },
        targetIds: ['chaser'],
        bannerText: 'RUN.',
      },
    ],
    doors: [
      { id: 'door', x: 28.5 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [],
  },

  // =========================================================
  // STAGE 12: The Fakeout
  // =========================================================
  {
    id: 12,
    chapter: 3,
    chapterName: 'Mind Games',
    name: 'The Fakeout',
    subtitle: 'Unlock the exit. Sprint home.',
    palette: PALETTES[3],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'balcony', x: 1.5 * T, y: 7 * T, w: 5.5 * T, h: T, kind: 'solid' },
      { id: 'f1', x: 0, y: 14 * T, w: 9 * T, h: 4 * T, kind: 'solid' },
      { id: 'step1', x: 10.5 * T, y: 12.5 * T, w: 3.5 * T, h: T, kind: 'solid' },
      { id: 'step2', x: 16 * T, y: 10.5 * T, w: 3.5 * T, h: T, kind: 'solid' },
      { id: 'step3', x: 21.5 * T, y: 8.5 * T, w: 3.5 * T, h: T, kind: 'solid' },
      { id: 'switch_ledge', x: 26.5 * T, y: 7 * T, w: 4.5 * T, h: T, kind: 'solid' },
      {
        id: 'ret1',
        x: 21 * T,
        y: 7 * T,
        w: 4 * T,
        h: T,
        kind: 'crumble',
        crumbleDelay: 0.45,
        initiallyHidden: true,
        onTrigger: { action: 'appear' },
      },
      {
        id: 'ret2',
        x: 15 * T,
        y: 7 * T,
        w: 4 * T,
        h: T,
        kind: 'crumble',
        crumbleDelay: 0.45,
        initiallyHidden: true,
        onTrigger: { action: 'appear' },
      },
      {
        id: 'ret3',
        x: 9 * T,
        y: 7 * T,
        w: 4 * T,
        h: T,
        kind: 'crumble',
        crumbleDelay: 0.45,
        initiallyHidden: true,
        onTrigger: { action: 'appear' },
      },
    ],
    spikes: [
      { id: 'low_sp', x: 12 * T, y: 12.5 * T - 18, w: T, h: 18, dir: 'up' },
    ],
    saws: [
      {
        id: 'ret_saw',
        cx: 17 * T,
        cy: 5.5 * T,
        r: 17,
        path: [
          { x: 12 * T, y: 5.5 * T },
          { x: 23 * T, y: 5.5 * T },
        ],
        speed: 140,
      },
    ],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 'unlock_trig',
        zone: { x: 27.5 * T, y: 4.5 * T, w: 2.5 * T, h: 2.5 * T },
        effect: 'unlock_door',
        targetIds: ['ret1', 'ret2', 'ret3'],
        bannerText: 'DOOR UNLOCKED · BRIDGE APPEARED',
      },
    ],
    doors: [
      {
        id: 'door',
        x: 2.8 * T,
        y: 7 * T - 44,
        w: 32,
        h: 44,
        behavior: 'normal',
        startsLocked: true,
      },
    ],
    notes: [
      { x: 28.7 * T, y: 4 * T, text: 'Unlock here' },
    ],
  },

  // =========================================================
  // STAGE 13: Micro-Steps
  // =========================================================
  {
    id: 13,
    chapter: 4,
    chapterName: 'Final Torment',
    name: 'Micro-Steps',
    subtitle: 'Precision over speed.',
    palette: PALETTES[4],
    spawn: { x: 1.5 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'start', x: 0, y: 14 * T, w: 5 * T, h: 4 * T, kind: 'solid' },
      { id: 'p1', x: 7.2 * T, y: 13 * T, w: 2 * T, h: 5 * T, kind: 'solid' },
      {
        id: 'p2',
        x: 11.2 * T,
        y: 12 * T,
        w: 2 * T,
        h: T,
        kind: 'moving',
        movePath: [
          { x: 11.2 * T, y: 12 * T },
          { x: 11.2 * T, y: 8.5 * T },
        ],
        moveSpeed: 95,
      },
      { id: 'p3', x: 15.2 * T, y: 9.5 * T, w: 2 * T, h: T, kind: 'crumble', crumbleDelay: 0.35 },
      { id: 'p4', x: 19.2 * T, y: 11 * T, w: 3 * T, h: 7 * T, kind: 'solid' },
      { id: 'end', x: 24.5 * T, y: 12.5 * T, w: 7.5 * T, h: 5.5 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'p4_sp',
        x: 19.2 * T,
        y: 11 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 340 },
      },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_p4',
        zone: { x: 15.2 * T, y: 6.5 * T, w: 2 * T, h: 3 * T },
        targetIds: ['p4_sp'],
      },
    ],
    doors: [
      { id: 'door', x: 28 * T, y: 12.5 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [],
  },

  // =========================================================
  // STAGE 14: Lights Out
  // =========================================================
  {
    id: 14,
    chapter: 4,
    chapterName: 'Final Torment',
    name: 'Lights Out',
    subtitle: 'Follow the warm glow.',
    palette: PALETTES[4],
    spotlightRadius: 150,
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'f1', x: 0, y: 14 * T, w: 8 * T, h: 4 * T, kind: 'solid' },
      { id: 'f2', x: 10 * T, y: 14 * T, w: 5 * T, h: 4 * T, kind: 'solid' },
      { id: 'f3', x: 17 * T, y: 14 * T, w: 5 * T, h: 4 * T, kind: 'solid' },
      { id: 'f4', x: 24 * T, y: 14 * T, w: 8 * T, h: 4 * T, kind: 'solid' },
      { id: 'p1', x: 8 * T, y: 16 * T, w: 2 * T, h: 2 * T, kind: 'solid' },
      { id: 'p2', x: 15 * T, y: 16 * T, w: 2 * T, h: 2 * T, kind: 'solid' },
      { id: 'p3', x: 22 * T, y: 16 * T, w: 2 * T, h: 2 * T, kind: 'solid' },
    ],
    spikes: [
      { id: 's1', x: 8 * T, y: 16 * T - 22, w: 2 * T, h: 22, dir: 'up' },
      { id: 's2', x: 15 * T, y: 16 * T - 22, w: 2 * T, h: 22, dir: 'up' },
      { id: 's3', x: 22 * T, y: 16 * T - 22, w: 2 * T, h: 22, dir: 'up' },
    ],
    saws: [],
    crushers: [
      {
        id: 'dark_cr',
        x: 18.5 * T,
        y: 5 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 12 * T,
        slamSpeed: 540,
        returnSpeed: 150,
        waitTime: 0.5,
        autoCycle: true,
      },
    ],
    gravityPads: [],
    triggers: [],
    doors: [
      { id: 'door', x: 28 * T, y: 14 * T - 44, w: 32, h: 44, behavior: 'normal' },
    ],
    notes: [],
  },

  // =========================================================
  // STAGE 15: Double Bluff
  // =========================================================
  {
    id: 15,
    chapter: 4,
    chapterName: 'Final Torment',
    name: 'Double Bluff',
    subtitle: 'Fool me twice.',
    palette: PALETTES[4],
    spawn: { x: 2 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'f1', x: 0, y: 14 * T, w: 12 * T, h: 4 * T, kind: 'solid' },
      { id: 'pit', x: 12 * T, y: 16 * T, w: 2.5 * T, h: 2 * T, kind: 'solid' },
      { id: 'f2', x: 14.5 * T, y: 14 * T, w: 17.5 * T, h: 4 * T, kind: 'solid' },
      { id: 'bpad', x: 16.5 * T, y: 13.5 * T, w: 2 * T, h: 0.5 * T, kind: 'bounce', bounceVy: -720 },
      { id: 'balcony', x: 19.5 * T, y: 9 * T, w: 9 * T, h: T, kind: 'solid' },
    ],
    spikes: [
      { id: 'sp', x: 12 * T, y: 16 * T - 22, w: 2.5 * T, h: 22, dir: 'up' },
    ],
    saws: [],
    crushers: [],
    gravityPads: [],
    triggers: [
      {
        id: 't_balc_rev',
        zone: { x: 21 * T, y: 5 * T, w: 2.5 * T, h: 4 * T },
        effect: 'reverse_controls',
        bannerText: 'CONTROLS REVERSED',
      },
    ],
    doors: [
      {
        id: 'door',
        x: 26 * T,
        y: 14 * T - 44,
        w: 32,
        h: 44,
        behavior: 'dodge_twice',
        dodgeTargets: [
          { x: 25.5 * T, y: 9 * T - 44 },
          { x: 5 * T, y: 14 * T - 44 },
        ],
        triggerRadius: 74,
      },
    ],
    notes: [
      { x: 25.5 * T, y: 4.5 * T, text: 'Catch it if you can.' },
    ],
  },

  // =========================================================
  // STAGE 16: Grand Finale
  // =========================================================
  {
    id: 16,
    chapter: 4,
    chapterName: 'Final Torment',
    name: 'Die Again',
    subtitle: 'Everything you learned. All at once.',
    palette: PALETTES[4],
    spawn: { x: 1.5 * T, y: 14 * T - 28 },
    platforms: [
      { id: 'start', x: 0, y: 14 * T, w: 4.5 * T, h: 4 * T, kind: 'solid' },
      { id: 'c1', x: 6 * T, y: 14 * T, w: 2.5 * T, h: T, kind: 'crumble', crumbleDelay: 0.28 },
      { id: 'c2', x: 10 * T, y: 13 * T, w: 2.5 * T, h: T, kind: 'crumble', crumbleDelay: 0.28 },
      { id: 'mid', x: 14 * T, y: 12 * T, w: 5.5 * T, h: 6 * T, kind: 'solid' },
      { id: 'bpad', x: 17.5 * T, y: 11.5 * T, w: 1.8 * T, h: 0.5 * T, kind: 'bounce', bounceVy: -730 },
      { id: 'high', x: 21 * T, y: 7 * T, w: 5.5 * T, h: T, kind: 'solid' },
      { id: 'end', x: 25 * T, y: 14 * T, w: 7 * T, h: 4 * T, kind: 'solid' },
    ],
    spikes: [
      {
        id: 'final_sp',
        x: 25.5 * T,
        y: 14 * T - 20,
        w: T,
        h: 20,
        dir: 'up',
        initiallyHidden: true,
        emergeOffset: { dx: 0, dy: 22 },
        onTrigger: { action: 'emerge', speed: 380 },
      },
    ],
    saws: [],
    crushers: [
      {
        id: 'mid_cr',
        x: 15 * T,
        y: 2 * T,
        w: 2 * T,
        h: 2 * T,
        slamY: 10 * T,
        slamSpeed: 760,
        returnSpeed: 150,
        waitTime: 0.4,
      },
    ],
    gravityPads: [],
    triggers: [
      {
        id: 't_mid_cr',
        zone: { x: 13.5 * T, y: 8 * T, w: 1.5 * T, h: 4 * T },
        targetIds: ['mid_cr'],
      },
      {
        id: 't_unlock',
        zone: { x: 22.5 * T, y: 4 * T, w: 3 * T, h: 3 * T },
        effect: 'unlock_door',
        bannerText: 'EXIT UNLOCKED',
      },
      {
        id: 't_final_sp',
        zone: { x: 24.5 * T, y: 9 * T, w: 3 * T, h: 3 * T },
        targetIds: ['final_sp'],
      },
    ],
    doors: [
      {
        id: 'door',
        x: 28.5 * T,
        y: 14 * T - 44,
        w: 32,
        h: 44,
        behavior: 'normal',
        startsLocked: true,
      },
    ],
    notes: [
      { x: 23.7 * T, y: 3.5 * T, text: 'Unlock & drop right' },
    ],
  },
];
