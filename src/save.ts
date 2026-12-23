import { MAX_LEVEL, SKILLS, ITEMS, FRIEND_SUGGESTIONS, COMPANIONS, GUILD_LIST, BOSSES, type Slot } from './data';
import { createMissionState, sanitizeMissionState, type MissionState } from './missions';

export interface PendingRaid { bossId: string; options: string[]; relicId: string }

export interface SaveData {
  version: number;
  level: number;
  xp: number;
  coins: number;
  skillPoints: number;
  wave: number;
  kills: number;
  inventory: Record<string, number>;
  itemLevels: Record<string, number>;
  equipped: Record<Slot, string | null>;
  skills: Record<string, number>;
  skillSlots: string[];
  companions: Record<string, number>;
  friends: string[];
  guild: {
    id: string | null;
    contribution: number;
    guildXp: number;
    hallLevel: number;
    research: { wisdom: number; bulwark: number; arsenal: number };
    donationDay: string;
    donationsToday: number;
  };
  missions: MissionState;
  relics: string[];
  raidClears: Record<string, number>;
  pendingRaid: PendingRaid | null;
  pity: { companions: number; weapons: number };
  history: string[];
  selectedWorld: number;
  settings: { effects: boolean; sound: boolean; damageNumbers: boolean };
}

const KEY = 'veu-ascendente-save-v5';
const UPDATED_AT_KEY = 'veu-ascendente-save-updated-at-v1';
const LEGACY_KEYS = ['veu-ascendente-save-v4', 'veu-ascendente-save-v3', 'veu-save-v2', 'veu-save-v1'];
const DEFAULT_EQUIPPED: Record<Slot, string | null> = {
  weapon: 'adaga', head: null, chest: null, hands: null, feet: null, ring: null, amulet: null, seal: null,
};

export function createFreshSave(): SaveData {
  return {
    version: 5, level: 1, xp: 0, coins: 450, skillPoints: 0, wave: 1, kills: 0,
    inventory: { adaga: 1, 'coroa-cobre': 1, 'tunica-linho': 1, 'luvas-couro': 1, 'botas-viajante': 1 },
    itemLevels: {},
    equipped: { ...DEFAULT_EQUIPPED, head: 'coroa-cobre', chest: 'tunica-linho', hands: 'luvas-couro', feet: 'botas-viajante' },
    skills: { ember: 1 }, skillSlots: ['ember', 'spark-dash', 'solar', 'astral-shield'],
    companions: {}, friends: [],
    guild: { id: null, contribution: 0, guildXp: 0, hallLevel: 1, research: { wisdom: 0, bulwark: 0, arsenal: 0 }, donationDay: '', donationsToday: 0 },
    missions: createMissionState(), relics: [],
    raidClears: {}, pendingRaid: null, pity: { companions: 0, weapons: 0 }, history: [], selectedWorld: 0,
    settings: { effects: true, sound: true, damageNumbers: true },
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const int = (value: unknown, fallback: number, min = 0, max = 9_999_999) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : fallback;
const stringArray = (value: unknown) => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(0, 100) : [];

export function loadSave(): SaveData {
  const base = createFreshSave();
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
    if (!raw) return base;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return base;
    const inventory: Record<string, number> = {};
    const validItemIds = new Set(ITEMS.map((item) => item.id));
    if (isRecord(parsed.inventory ?? parsed.inv)) {
      for (const [id, count] of Object.entries((parsed.inventory ?? parsed.inv) as Record<string, unknown>)) {
        const n = int(count, 0, 0, 9999);
        if (n > 0 && validItemIds.has(id)) inventory[id] = n;
      }
    }
    if (isRecord(parsed.inv) && !isRecord(parsed.inventory)) {
      for (const [id, count] of Object.entries(parsed.inv)) {
        const n = int(count, 0, 0, 9999);
        if (n > 0 && validItemIds.has(id)) inventory[id] = n;
      }
    }
    const equipped: Record<Slot, string | null> = { ...DEFAULT_EQUIPPED };
    if (isRecord(parsed.equipped)) {
      for (const slot of Object.keys(equipped) as Slot[]) {
        const value = parsed.equipped[slot];
        equipped[slot] = typeof value === 'string' ? value : null;
      }
    }
    if (typeof parsed.eq === 'string' && inventory[parsed.eq]) equipped.weapon = parsed.eq;
    const skills: Record<string, number> = {};
    if (isRecord(parsed.skills ?? parsed.sk)) {
      for (const [id, rank] of Object.entries((parsed.skills ?? parsed.sk) as Record<string, unknown>)) {
        const n = int(rank, 0, 0, 5);
        if (n > 0 && SKILLS.some((skill) => skill.id === id)) skills[id] = n;
      }
    }
    if (isRecord(parsed.sk)) {
      if (int(parsed.sk.forca, 0) > 0) skills.ember = Math.max(skills.ember ?? 0, 1);
      if (int(parsed.sk.nova, 0) > 0) skills.solar = 1;
    }
    const friends = [...new Set(stringArray(parsed.friends).filter((id) => FRIEND_SUGGESTIONS.some((friend) => friend.id === id)))].slice(0, 10);
    const companionCounts: Record<string, number> = {};
    if (isRecord(parsed.companions)) {
      for (const [id, count] of Object.entries(parsed.companions)) {
        if (COMPANIONS.some((companion) => companion.id === id)) companionCounts[id] = int(count, 0, 0, 999);
      }
    }
    const guild = isRecord(parsed.guild) ? parsed.guild : {};
    const guildResearch = isRecord(guild.research) ? guild.research : {};
    const pity = isRecord(parsed.pity) ? parsed.pity : {};
    const settings = isRecord(parsed.settings) ? parsed.settings : {};
    const result: SaveData = {
      version: 5,
      level: int(parsed.level ?? parsed.lvl, 1, 1, MAX_LEVEL),
      xp: int(parsed.xp, 0, 0, 10_000_000),
      coins: int(parsed.coins, 450),
      skillPoints: int(parsed.skillPoints ?? parsed.pts, 0),
      wave: int(parsed.wave, 1, 1),
      kills: int(parsed.kills, 0),
      inventory: isRecord(parsed.inventory) || isRecord(parsed.inv) ? inventory : { ...base.inventory },
      itemLevels: isRecord(parsed.itemLevels) ? Object.fromEntries(Object.entries(parsed.itemLevels).filter(([id]) => validItemIds.has(id)).map(([id, value]) => [id, int(value, 0, 0, 10)])) : {},
      equipped,
      skills,
      skillSlots: [...new Set(stringArray(parsed.skillSlots).filter((id) => SKILLS.some((skill) => skill.id === id)))].slice(0, 4).length ? [...new Set(stringArray(parsed.skillSlots).filter((id) => SKILLS.some((skill) => skill.id === id)))].slice(0, 4) : [...base.skillSlots],
      companions: companionCounts,
      friends,
      guild: {
        id: typeof guild.id === 'string' && GUILD_LIST.some((entry) => entry.id === guild.id) ? guild.id : null,
        contribution: int(guild.contribution, 0),
        guildXp: int(guild.guildXp, 0),
        hallLevel: int(guild.hallLevel, 1, 1, 5),
        research: { wisdom: int(guildResearch.wisdom, 0, 0, 5), bulwark: int(guildResearch.bulwark, 0, 0, 5), arsenal: int(guildResearch.arsenal, 0, 0, 5) },
        donationDay: typeof guild.donationDay === 'string' ? guild.donationDay : '',
        donationsToday: int(guild.donationsToday, 0, 0, 3),
      },
      missions: sanitizeMissionState(parsed.missions ?? parsed.questState),
      relics: [...new Set([...stringArray(parsed.relics), ...Object.keys(inventory)])].filter((id) => ITEMS.some((item) => item.id === id && item.relic)).slice(0, 50),
      raidClears: isRecord(parsed.raidClears) ? Object.fromEntries(Object.entries(parsed.raidClears).filter(([k]) => BOSSES.some((boss) => boss.id === k)).map(([k, v]) => [k, int(v, 0)])) : {},
      pendingRaid: (() => {
        const pending = parsed.pendingRaid;
        if (!isRecord(pending) || typeof pending.bossId !== 'string' || typeof pending.relicId !== 'string') return null;
        const boss = BOSSES.find((entry) => entry.id === pending.bossId);
        if (!boss || boss.relicId !== pending.relicId || !ITEMS.some((item) => item.id === pending.relicId && item.relic)) return null;
        const options = [...new Set(stringArray(pending.options).filter((id) => validItemIds.has(id)))].slice(0, 3);
        return options.length ? { bossId: pending.bossId, options, relicId: pending.relicId } : null;
      })(),
      pity: { companions: int(pity.companions, 0, 0, 29), weapons: int(pity.weapons, 0, 0, 29) },
      history: stringArray(parsed.history ?? parsed.hist).slice(0, 20),
      selectedWorld: int(parsed.selectedWorld, 0, 0, 3),
      settings: { effects: settings.effects !== false, sound: settings.sound !== false, damageNumbers: settings.damageNumbers !== false },
    };
    if (result.level >= MAX_LEVEL) result.xp = 0;
    for (const slot of Object.keys(result.equipped) as Slot[]) {
      const id = result.equipped[slot];
      const item = id ? ITEMS.find((entry) => entry.id === id) : undefined;
      if (id && (!result.inventory[id] || !item || item.slot !== slot)) result.equipped[slot] = null;
    }
    for (const skill of SKILLS) {
      const rank = result.skills[skill.id] ?? 0;
      if (rank > 0 && result.level < skill.unlock) delete result.skills[skill.id];
    }
    return result;
  } catch {
    return base;
  }
}

export function getSaveLastUpdated(): number {
  try {
    const value = Number(localStorage.getItem(UPDATED_AT_KEY) ?? 0);
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function saveGame(save: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...save, version: 5 }));
    localStorage.setItem(UPDATED_AT_KEY, String(Date.now()));
  } catch (error) {
    console.warn('Não foi possível salvar o progresso local.', error);
  }
}

export function exportSave(save: SaveData): string {
  const bytes = new TextEncoder().encode(JSON.stringify(save));
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

export function importSave(code: string): SaveData {
  let parsed: unknown;
  try {
    const binary = atob(code.trim());
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('Código de progresso inválido ou corrompido.');
  }
  if (!isRecord(parsed)) throw new Error('Arquivo de progresso inválido.');
  const recognized = typeof parsed.level === 'number' || typeof parsed.lvl === 'number' || typeof parsed.xp === 'number' || typeof parsed.coins === 'number' || isRecord(parsed.inventory) || isRecord(parsed.inv);
  if (!recognized) throw new Error('Este arquivo não contém dados de progresso reconhecidos.');
  const old = localStorage.getItem(KEY);
  try {
    localStorage.setItem(KEY, JSON.stringify(parsed));
    const sanitized = loadSave();
    saveGame(sanitized);
    return sanitized;
  } catch (error) {
    if (old !== null) localStorage.setItem(KEY, old);
    else localStorage.removeItem(KEY);
    throw error;
  }
}
