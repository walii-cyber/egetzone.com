export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 540;
export const TILE = 30;

export type GameState =
  | 'TITLE_MENU'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_COMPLETE';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export type PlatformKind = 'solid' | 'fake' | 'crumble' | 'bounce' | 'moving' | 'conveyor';

export interface PlatformTriggerAction {
  action: 'move_to' | 'drop' | 'vanish' | 'appear';
  targetX?: number;
  targetY?: number;
  speed?: number;
  delay?: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  bounceVy?: number;
  crumbleDelay?: number;
  movePath?: Point[];
  moveSpeed?: number;
  conveyorSpeed?: number;
  initiallyHidden?: boolean;
  onTrigger?: PlatformTriggerAction;
}

export type SpikeDir = 'up' | 'down' | 'left' | 'right';

export interface SpikeTriggerAction {
  action: 'emerge' | 'retract' | 'move_to' | 'vanish';
  targetX?: number;
  targetY?: number;
  speed?: number;
  delay?: number;
}

export interface SpikeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  dir: SpikeDir;
  initiallyHidden?: boolean;
  emergeOffset?: { dx: number; dy: number };
  onTrigger?: SpikeTriggerAction;
}

export interface SawTriggerAction {
  action: 'appear' | 'move_to' | 'start_patrol';
  targetX?: number;
  targetY?: number;
  speed?: number;
  delay?: number;
}

export interface SawDef {
  id: string;
  cx: number;
  cy: number;
  r: number;
  path?: Point[];
  speed?: number;
  initiallyHidden?: boolean;
  chasePlayer?: boolean;
  chaseSpeed?: number;
  onTrigger?: SawTriggerAction;
}

export interface CrusherDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  slamX?: number;
  slamY: number;
  slamSpeed: number;
  returnSpeed: number;
  waitTime?: number;
  autoCycle?: boolean;
  onTrigger?: {
    action: 'slam' | 'loop';
    delay?: number;
  };
}

export interface GravityPadDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetGravity: 1 | -1;
}

export interface TriggerDef {
  id: string;
  zone: Rect;
  once?: boolean;
  requireGrounded?: boolean;
  targetIds?: string[];
  effect?: 'reverse_controls' | 'normal_controls' | 'flip_gravity' | 'normal_gravity' | 'banner' | 'unlock_door';
  bannerText?: string;
  delay?: number;
}

export interface DoorDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  behavior: 'normal' | 'dodge_once' | 'dodge_twice' | 'fake_explode';
  dodgeTargets?: Point[];
  triggerRadius?: number;
  startsLocked?: boolean;
}

export interface WallNoteDef {
  x: number;
  y: number;
  text: string;
  align?: 'left' | 'center' | 'right';
}

export interface StagePalette {
  bg: string;
  grid: string;
  solid: string;
  solidEdge: string;
  hazard: string;
  hazardEdge: string;
  accent: string;
  noteColor: string;
}

export interface LevelDef {
  id: number;
  chapter: number;
  chapterName: string;
  name: string;
  subtitle: string;
  palette: StagePalette;
  spawn: Point;
  spotlightRadius?: number;
  platforms: PlatformDef[];
  spikes: SpikeDef[];
  saws: SawDef[];
  crushers: CrusherDef[];
  gravityPads: GravityPadDef[];
  triggers: TriggerDef[];
  doors: DoorDef[];
  notes?: WallNoteDef[];
}

export interface SaveData {
  unlockedLevel: number;
  clearedLevels: number[];
  deathsByLevel: Record<number, number>;
  bestTimeByLevel: Record<number, number>;
  totalDeaths: number;
  muted: boolean;
  allUnlocked: boolean;
}
