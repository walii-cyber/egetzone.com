import { SaveData } from './types';

const STORAGE_KEY = 'die_again_save_v1';

const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  clearedLevels: [],
  deathsByLevel: {},
  bestTimeByLevel: {},
  totalDeaths: 0,
  muted: false,
  allUnlocked: false,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedLevel: typeof parsed.unlockedLevel === 'number' ? Math.max(1, parsed.unlockedLevel) : 1,
      clearedLevels: Array.isArray(parsed.clearedLevels) ? parsed.clearedLevels : [],
      deathsByLevel: parsed.deathsByLevel && typeof parsed.deathsByLevel === 'object' ? parsed.deathsByLevel : {},
      bestTimeByLevel: parsed.bestTimeByLevel && typeof parsed.bestTimeByLevel === 'object' ? parsed.bestTimeByLevel : {},
      totalDeaths: typeof parsed.totalDeaths === 'number' ? parsed.totalDeaths : 0,
      muted: Boolean(parsed.muted),
      allUnlocked: Boolean(parsed.allUnlocked),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSaveData(): SaveData {
  const fresh: SaveData = { ...DEFAULT_SAVE };
  writeSaveData(fresh);
  return fresh;
}
