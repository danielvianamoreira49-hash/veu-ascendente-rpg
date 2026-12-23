import { MAX_LEVEL } from './data';

export type MissionCategory = 'daily' | 'weekly' | 'guild' | 'world' | 'story';
export type MissionMetric = 'kills' | 'xp' | 'skills' | 'bosses' | 'waves' | 'raids' | 'donations';
export type MissionCycle = 'daily' | 'weekly' | 'permanent';

export interface MissionDefinition {
  id: string;
  category: MissionCategory;
  cycle: MissionCycle;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGuildXp?: number;
  worldIndex?: number;
  bossId?: string;
}

export interface StoryChapter {
  id: string;
  title: string;
  subtitle: string;
  worldIndex: number;
  level: number;
  narrative: string;
  closing: string;
  missionIds: string[];
  rewardCoins: number;
  rewardXp: number;
}

export interface MissionState {
  dayKey: string;
  weekKey: string;
  progress: Record<string, number>;
  claimed: string[];
  chaptersClaimed: string[];
}

export const DAILY_MISSIONS: MissionDefinition[] = [
  { id: 'daily-kills', category: 'daily', cycle: 'daily', title: 'Ameaças no caminho', description: 'Derrote 15 criaturas em qualquer mundo.', metric: 'kills', target: 15, rewardCoins: 140, rewardXp: 90 },
  { id: 'daily-xp', category: 'daily', cycle: 'daily', title: 'Afinidade com o Éter', description: 'Acumule 300 pontos de experiência.', metric: 'xp', target: 300, rewardCoins: 120, rewardXp: 80 },
  { id: 'daily-skills', category: 'daily', cycle: 'daily', title: 'Prática arcana', description: 'Use habilidades 4 vezes durante o combate.', metric: 'skills', target: 4, rewardCoins: 130, rewardXp: 85 },
  { id: 'daily-wave', category: 'daily', cycle: 'daily', title: 'Explorador persistente', description: 'Alcance a onda 5 ou superior.', metric: 'waves', target: 5, rewardCoins: 160, rewardXp: 100 },
];

export const WEEKLY_MISSIONS: MissionDefinition[] = [
  { id: 'weekly-kills', category: 'weekly', cycle: 'weekly', title: 'Ameaça crescente', description: 'Derrote 120 criaturas ao longo da semana.', metric: 'kills', target: 120, rewardCoins: 720, rewardXp: 420 },
  { id: 'weekly-bosses', category: 'weekly', cycle: 'weekly', title: 'Caçador de colossos', description: 'Derrote 3 chefes em ondas ou raids.', metric: 'bosses', target: 3, rewardCoins: 900, rewardXp: 520 },
  { id: 'weekly-raids', category: 'weekly', cycle: 'weekly', title: 'Incursões do Véu', description: 'Conclua 2 raids individuais.', metric: 'raids', target: 2, rewardCoins: 780, rewardXp: 460 },
  { id: 'weekly-waves', category: 'weekly', cycle: 'weekly', title: 'Além do horizonte', description: 'Alcance a onda 20.', metric: 'waves', target: 20, rewardCoins: 820, rewardXp: 480 },
];

export const GUILD_MISSIONS: MissionDefinition[] = [
  { id: 'guild-kills', category: 'guild', cycle: 'weekly', title: 'Patrulha da ordem', description: 'Derrote 60 criaturas enquanto estiver em uma guilda.', metric: 'kills', target: 60, rewardCoins: 320, rewardXp: 180, rewardGuildXp: 65 },
  { id: 'guild-boss', category: 'guild', cycle: 'weekly', title: 'Prova dos guardiões', description: 'Derrote 1 chefe para fortalecer o nome da guilda.', metric: 'bosses', target: 1, rewardCoins: 420, rewardXp: 220, rewardGuildXp: 100 },
  { id: 'guild-donations', category: 'guild', cycle: 'weekly', title: 'Fundo comunitário', description: 'Faça 2 doações para os projetos da guilda.', metric: 'donations', target: 2, rewardCoins: 250, rewardXp: 160, rewardGuildXp: 90 },
];

export const WORLD_MISSIONS: MissionDefinition[] = [
  { id: 'world-forest-kills', category: 'world', cycle: 'permanent', title: 'Sussurros da floresta', description: 'Derrote 15 criaturas na Floresta das Almas.', metric: 'kills', target: 15, rewardCoins: 260, rewardXp: 170, worldIndex: 0 },
  { id: 'world-forest-boss', category: 'world', cycle: 'permanent', title: 'Coração das raízes', description: 'Derrote o Guardião das Raízes na Floresta das Almas.', metric: 'bosses', target: 1, rewardCoins: 420, rewardXp: 240, worldIndex: 0, bossId: 'roots' },
  { id: 'world-crystal-kills', category: 'world', cycle: 'permanent', title: 'Ecos congelados', description: 'Derrote 18 criaturas no Abismo Cristalino.', metric: 'kills', target: 18, rewardCoins: 300, rewardXp: 190, worldIndex: 1 },
  { id: 'world-crystal-boss', category: 'world', cycle: 'permanent', title: 'Sentinela prismática', description: 'Derrote o Colosso Cristalino no Abismo Cristalino.', metric: 'bosses', target: 1, rewardCoins: 520, rewardXp: 280, worldIndex: 1, bossId: 'crystal' },
  { id: 'world-ashes-kills', category: 'world', cycle: 'permanent', title: 'Cinzas inquietas', description: 'Derrote 22 criaturas no Templo das Cinzas.', metric: 'kills', target: 22, rewardCoins: 360, rewardXp: 220, worldIndex: 2 },
  { id: 'world-ashes-boss', category: 'world', cycle: 'permanent', title: 'A coroa partida', description: 'Derrote a Rainha das Cinzas no Templo das Cinzas.', metric: 'bosses', target: 1, rewardCoins: 680, rewardXp: 340, worldIndex: 2, bossId: 'queen' },
  { id: 'world-eclipse-kills', category: 'world', cycle: 'permanent', title: 'Vigias da fenda', description: 'Derrote 25 criaturas na Dimensão do Eclipse.', metric: 'kills', target: 25, rewardCoins: 440, rewardXp: 260, worldIndex: 3 },
  { id: 'world-eclipse-boss', category: 'world', cycle: 'permanent', title: 'O último limiar', description: 'Derrote o Soberano do Eclipse na Dimensão do Eclipse.', metric: 'bosses', target: 1, rewardCoins: 900, rewardXp: 500, worldIndex: 3, bossId: 'eclipse-lord' },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'chapter-1', title: 'O Chamado sob as Raízes', subtitle: 'Capítulo I · Floresta das Almas', worldIndex: 0, level: 1,
    narrative: 'Quando o Véu se rompeu, uma luz antiga atravessou a Floresta das Almas. Lira, a exploradora, encontrou você ao lado de um monólito rachado. As raízes sussurram um nome que ninguém pronuncia há séculos: o Primeiro Vigia. Para descobrir o que despertou, será preciso seguir os ecos até o coração da floresta.',
    closing: 'O Guardião das Raízes não protegia um tesouro: ele mantinha adormecido um fragmento do Véu. Ao vencê-lo, você encontra um mapa feito de luz e o símbolo de uma cidade submersa.',
    missionIds: ['story-1-kills', 'story-1-wave', 'story-1-boss'], rewardCoins: 520, rewardXp: 320,
  },
  {
    id: 'chapter-2', title: 'Memórias sob o Cristal', subtitle: 'Capítulo II · Abismo Cristalino', worldIndex: 1, level: 10,
    narrative: 'O mapa conduz ao Abismo Cristalino. Nix, mensageira das marés, revela que os cristais guardam lembranças de quem tocou o Éter. Duas presenças se agitam no gelo: o Colosso Prismático e uma serpente que se alimenta de ecos. As memórias que eles guardam podem explicar por que o Véu está se partindo.',
    closing: 'Nas profundezas do cristal, você vê uma lembrança: quatro selos foram criados para manter o mundo unido. Um deles foi levado ao Templo das Cinzas.',
    missionIds: ['story-2-kills', 'story-2-crystal', 'story-2-serpent'], rewardCoins: 760, rewardXp: 460,
  },
  {
    id: 'chapter-3', title: 'A Coroa das Cinzas', subtitle: 'Capítulo III · Templo das Cinzas', worldIndex: 2, level: 30,
    narrative: 'O Templo das Cinzas ainda arde, embora suas forjas estejam vazias. Oren, guardião do santuário, explica que a Rainha das Cinzas tentou reconstruir o selo usando o próprio coração. A tentativa falhou e agora sua chama alimenta a fenda. Você precisa atravessar os salões e descobrir se ainda existe algo da rainha além das cinzas.',
    closing: 'A chama se apaga e revela a verdade: a Rainha não abriu a fenda. Ela tentava impedir que algo do outro lado atravessasse. O último selo está na Dimensão do Eclipse.',
    missionIds: ['story-3-kills', 'story-3-wave', 'story-3-boss'], rewardCoins: 1050, rewardXp: 620,
  },
  {
    id: 'chapter-4', title: 'Além do Último Limiar', subtitle: 'Capítulo IV · Dimensão do Eclipse', worldIndex: 3, level: 60,
    narrative: 'A Dimensão do Eclipse não é um lugar: é a cicatriz deixada quando o mundo quase deixou de existir. Draven, o antigo Vigia, tornou-se o guardião do último selo. Ele não deseja destruir o mundo; teme que, ao romper sua prisão, o Éter consuma tudo. Sua decisão definirá o futuro das quatro regiões.',
    closing: 'O Véu se estabiliza, mas não desaparece. Agora você conhece a origem das fissuras e pode escolher proteger os fragmentos restantes. Esta crônica termina; uma nova era começa.',
    missionIds: ['story-4-kills', 'story-4-wave', 'story-4-boss'], rewardCoins: 1600, rewardXp: 900,
  },
];

export const STORY_MISSIONS: MissionDefinition[] = [
  { id: 'story-1-kills', category: 'story', cycle: 'permanent', title: 'Rastrear as criaturas', description: 'Derrote 12 criaturas na Floresta das Almas.', metric: 'kills', target: 12, rewardCoins: 120, rewardXp: 80, worldIndex: 0 },
  { id: 'story-1-wave', category: 'story', cycle: 'permanent', title: 'Chegar ao círculo antigo', description: 'Alcance a onda 10 na Floresta das Almas.', metric: 'waves', target: 10, rewardCoins: 160, rewardXp: 100, worldIndex: 0 },
  { id: 'story-1-boss', category: 'story', cycle: 'permanent', title: 'Prova do Primeiro Vigia', description: 'Derrote o Guardião das Raízes na Floresta das Almas.', metric: 'bosses', target: 1, rewardCoins: 220, rewardXp: 130, worldIndex: 0, bossId: 'roots' },
  { id: 'story-2-kills', category: 'story', cycle: 'permanent', title: 'Seguir os ecos', description: 'Derrote 18 criaturas no Abismo Cristalino.', metric: 'kills', target: 18, rewardCoins: 180, rewardXp: 110, worldIndex: 1 },
  { id: 'story-2-crystal', category: 'story', cycle: 'permanent', title: 'Quebrar o silêncio', description: 'Derrote o Colosso Cristalino.', metric: 'bosses', target: 1, rewardCoins: 240, rewardXp: 140, worldIndex: 1, bossId: 'crystal' },
  { id: 'story-2-serpent', category: 'story', cycle: 'permanent', title: 'Confrontar o eco do vazio', description: 'Derrote a Serpente do Vazio no Abismo Cristalino.', metric: 'bosses', target: 1, rewardCoins: 280, rewardXp: 160, worldIndex: 1, bossId: 'serpent' },
  { id: 'story-3-kills', category: 'story', cycle: 'permanent', title: 'Atravessar o salão em brasa', description: 'Derrote 22 criaturas no Templo das Cinzas.', metric: 'kills', target: 22, rewardCoins: 220, rewardXp: 130, worldIndex: 2 },
  { id: 'story-3-wave', category: 'story', cycle: 'permanent', title: 'Alcançar a forja central', description: 'Alcance a onda 70 no Templo das Cinzas.', metric: 'waves', target: 70, rewardCoins: 320, rewardXp: 190, worldIndex: 2 },
  { id: 'story-3-boss', category: 'story', cycle: 'permanent', title: 'A última chama', description: 'Derrote a Rainha das Cinzas.', metric: 'bosses', target: 1, rewardCoins: 380, rewardXp: 230, worldIndex: 2, bossId: 'queen' },
  { id: 'story-4-kills', category: 'story', cycle: 'permanent', title: 'Atravessar a fenda', description: 'Derrote 25 criaturas na Dimensão do Eclipse.', metric: 'kills', target: 25, rewardCoins: 260, rewardXp: 160, worldIndex: 3 },
  { id: 'story-4-wave', category: 'story', cycle: 'permanent', title: 'Chegar ao último limiar', description: 'Alcance a onda 90 na Dimensão do Eclipse.', metric: 'waves', target: 90, rewardCoins: 420, rewardXp: 250, worldIndex: 3 },
  { id: 'story-4-boss', category: 'story', cycle: 'permanent', title: 'O antigo Vigia', description: 'Derrote o Soberano do Eclipse.', metric: 'bosses', target: 1, rewardCoins: 520, rewardXp: 320, worldIndex: 3, bossId: 'eclipse-lord' },
];

export const ALL_MISSIONS: MissionDefinition[] = [
  ...DAILY_MISSIONS, ...WEEKLY_MISSIONS, ...GUILD_MISSIONS, ...WORLD_MISSIONS, ...STORY_MISSIONS,
];
export const MISSION_BY_ID = new Map(ALL_MISSIONS.map((mission) => [mission.id, mission]));
export const STORY_CHAPTER_BY_ID = new Map(STORY_CHAPTERS.map((chapter) => [chapter.id, chapter]));

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function localWeekKey(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return localDayKey(monday);
}

export function createMissionState(now = new Date()): MissionState {
  return { dayKey: localDayKey(now), weekKey: localWeekKey(now), progress: {}, claimed: [], chaptersClaimed: [] };
}

export function sanitizeMissionState(value: unknown, now = new Date()): MissionState {
  const base = createMissionState(now);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
  const raw = value as Record<string, unknown>;
  const progressRaw = raw.progress && typeof raw.progress === 'object' && !Array.isArray(raw.progress) ? raw.progress as Record<string, unknown> : {};
  const validIds = new Set(ALL_MISSIONS.map((mission) => mission.id));
  const progress: Record<string, number> = {};
  for (const [id, amount] of Object.entries(progressRaw)) {
    if (validIds.has(id) && typeof amount === 'number' && Number.isFinite(amount)) progress[id] = Math.max(0, Math.min(1_000_000, Math.floor(amount)));
  }
  const list = (input: unknown) => Array.isArray(input) ? input.filter((id): id is string => typeof id === 'string') : [];
  const claimed = [...new Set(list(raw.claimed).filter((id) => validIds.has(id)))];
  const chaptersClaimed = [...new Set(list(raw.chaptersClaimed).filter((id) => STORY_CHAPTER_BY_ID.has(id)))];
  const state = {
    dayKey: typeof raw.dayKey === 'string' ? raw.dayKey : base.dayKey,
    weekKey: typeof raw.weekKey === 'string' ? raw.weekKey : base.weekKey,
    progress,
    claimed,
    chaptersClaimed,
  };
  return refreshMissionPeriods(state, now);
}

export function refreshMissionPeriods(state: MissionState, now = new Date()): MissionState {
  const day = localDayKey(now);
  const week = localWeekKey(now);
  if (state.dayKey !== day) {
    for (const mission of ALL_MISSIONS.filter((entry) => entry.cycle === 'daily')) {
      delete state.progress[mission.id];
      state.claimed = state.claimed.filter((id) => id !== mission.id);
    }
    state.dayKey = day;
  }
  if (state.weekKey !== week) {
    for (const mission of ALL_MISSIONS.filter((entry) => entry.cycle === 'weekly')) {
      delete state.progress[mission.id];
      state.claimed = state.claimed.filter((id) => id !== mission.id);
    }
    state.weekKey = week;
  }
  return state;
}

export function recordMissionProgress(
  state: MissionState,
  metric: MissionMetric,
  amount = 1,
  worldIndex?: number,
  bossId?: string,
  inGuild = false,
  currentLevel = MAX_LEVEL,
): MissionState {
  refreshMissionPeriods(state);
  for (const mission of ALL_MISSIONS) {
    if (mission.metric !== metric || (mission.category === 'guild' && !inGuild)) continue;
    if (mission.category === 'story') {
      const chapterIndex = STORY_CHAPTERS.findIndex((chapter) => chapter.missionIds.includes(mission.id));
      if (chapterIndex > 0 && !chapterIsUnlocked(state, chapterIndex, currentLevel)) continue;
    }
    if (mission.worldIndex !== undefined && mission.worldIndex !== worldIndex) continue;
    if (mission.bossId && mission.bossId !== bossId) continue;
    if (state.claimed.includes(mission.id)) continue;
    const current = state.progress[mission.id] ?? 0;
    const next = metric === 'waves' ? Math.max(current, Math.floor(amount)) : current + Math.floor(amount);
    state.progress[mission.id] = Math.min(mission.target, Math.max(0, next));
  }
  return state;
}

export function missionProgress(state: MissionState, mission: MissionDefinition): number {
  return Math.min(mission.target, state.progress[mission.id] ?? 0);
}

export function chapterIsUnlocked(state: MissionState, chapterIndex: number, currentLevel = MAX_LEVEL): boolean {
  const chapter = STORY_CHAPTERS[chapterIndex];
  if (!chapter) return false;
  if (currentLevel < chapter.level) return false;
  if (chapterIndex <= 0) return true;
  return state.chaptersClaimed.includes(STORY_CHAPTERS[chapterIndex - 1]?.id ?? '');
}

export function chapterIsComplete(state: MissionState, chapter: StoryChapter): boolean {
  return chapter.missionIds.every((id) => {
    const mission = MISSION_BY_ID.get(id);
    return !!mission && state.claimed.includes(id);
  });
}
