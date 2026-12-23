export type Tier = 'C' | 'B' | 'A' | 'S';
export type Slot = 'weapon' | 'head' | 'chest' | 'hands' | 'feet' | 'ring' | 'amulet' | 'seal';
export type Element = 'flame' | 'storm' | 'astral';

export interface Item {
  id: string;
  name: string;
  tier: Tier;
  slot: Slot;
  atk?: number;
  def?: number;
  hp?: number;
  crit?: number;
  color: number;
  description: string;
  bossOnly?: boolean;
  relic?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  path: Element;
  unlock: number;
  maxRank: number;
  cooldown: number;
  radius: number;
  damage: number;
  color: number;
  description: string;
  effect: 'burst' | 'dash' | 'chain' | 'shield' | 'heal' | 'nova' | 'beam';
}

export interface Form {
  level: number;
  name: string;
  color: number;
  aura: number;
  accent: number;
  subtitle: string;
}

export interface Companion {
  id: string;
  name: string;
  tier: Tier;
  color: number;
  bonus: string;
  description: string;
}

export interface BossDefinition {
  id: string;
  name: string;
  title: string;
  color: number;
  accent: number;
  hp: number;
  damage: number;
  rewardCoins: number;
  weaponId: string;
  relicId: string;
  phases: string[];
}

export const RATES = { S: 3, A: 12, B: 30, C: 55 } as const;
export const MAX_LEVEL = 300;
export const XP_BASE = 85;
export const XP_GROWTH = 24;
export const xpRequired = (level: number): number => Math.floor(XP_BASE + level * XP_GROWTH + Math.pow(level, 1.36) * 2.2);

export const FORMS: Form[] = [
  { level: 1, name: 'Forma Inicial', color: 0x8c91bd, aura: 0x5666a9, accent: 0xc5c9ff, subtitle: 'O primeiro passo além do véu' },
  { level: 60, name: 'Despertar do Éter', color: 0x6fc9ff, aura: 0x287dce, accent: 0xb4f3ff, subtitle: 'A energia desperta no coração' },
  { level: 120, name: 'Ascensão Celestial', color: 0x73e3b0, aura: 0x27a878, accent: 0xc7ffe2, subtitle: 'O corpo aprende a dominar a luz' },
  { level: 180, name: 'Soberano Astral', color: 0xf4cc72, aura: 0xb17a22, accent: 0xffefb4, subtitle: 'A vontade dobra as estrelas' },
  { level: 240, name: 'Avatar do Eclipse', color: 0xc59aff, aura: 0x7540bd, accent: 0xf0d7ff, subtitle: 'A fronteira entre luz e sombra desaparece' },
  { level: 300, name: 'Forma Transcendente', color: 0xfff1c2, aura: 0xd8a84d, accent: 0xffffff, subtitle: 'O próprio Éter reconhece seu soberano' },
];

export const ITEMS: Item[] = [
  { id: 'adaga', name: 'Adaga de Bronze', tier: 'C', slot: 'weapon', atk: 8, color: 0xc49a70, description: 'Leve e confiável. Uma arma para os primeiros passos.' },
  { id: 'lamina-raiz', name: 'Lâmina da Raiz', tier: 'C', slot: 'weapon', atk: 13, color: 0x8eaa70, description: 'Forjada com madeira petrificada.' },
  { id: 'sabre-lunar', name: 'Sabre Lunar', tier: 'B', slot: 'weapon', atk: 22, crit: 2, color: 0x9fd8ff, description: 'Seu fio reflete a luz da lua.' },
  { id: 'arpoa-mare', name: 'Lança de Maré', tier: 'B', slot: 'weapon', atk: 25, color: 0x50d4c7, description: 'Uma arma de alcance preciso.' },
  { id: 'machado-runico', name: 'Machado Rúnico', tier: 'A', slot: 'weapon', atk: 38, color: 0xff936b, description: 'As runas amplificam cada impacto.' },
  { id: 'laminas-gemeas', name: 'Lâminas Gêmeas', tier: 'A', slot: 'weapon', atk: 30, crit: 5, color: 0xff83c7, description: 'Dois cortes em um único movimento.' },
  { id: 'espada-aurora', name: 'Espada da Aurora', tier: 'S', slot: 'weapon', atk: 58, crit: 5, color: 0xffdf83, description: 'Uma lâmina que anuncia o amanhecer.', bossOnly: true },
  { id: 'cajado-soberano', name: 'Cajado do Soberano', tier: 'S', slot: 'weapon', atk: 48, hp: 160, color: 0xb795ff, description: 'Canaliza a energia do reino astral.' },
  { id: 'martelo-raizes', name: 'Martelo do Guardião', tier: 'S', slot: 'weapon', atk: 66, def: 9, color: 0x9bd17a, description: 'Uma arma ancestral que ecoa sob as raízes.', bossOnly: true },
  { id: 'eclipse', name: 'Lâmina do Eclipse', tier: 'S', slot: 'weapon', atk: 76, crit: 8, color: 0xff557c, description: 'Relíquia de um soberano esquecido.', bossOnly: true },
  { id: 'lanca-dragao', name: 'Lança do Dragão Astral', tier: 'S', slot: 'weapon', atk: 82, hp: 100, color: 0x69ffda, description: 'Sua ponta atravessa as barreiras dimensionais.', bossOnly: true },
  { id: 'foice-abismo', name: 'Foice do Abismo', tier: 'S', slot: 'weapon', atk: 72, crit: 6, hp: 180, color: 0x9c79ff, description: 'Absorve fragmentos da energia inimiga.', bossOnly: true },
  { id: 'coroa-cobre', name: 'Capuz do Explorador', tier: 'C', slot: 'head', def: 3, hp: 25, color: 0xb98c64, description: 'Proteção simples para jornadas longas.' },
  { id: 'elmo-vento', name: 'Elmo do Vento', tier: 'B', slot: 'head', def: 8, hp: 55, color: 0x7bc9d8, description: 'Leve como uma corrente de ar.' },
  { id: 'coroa-astro', name: 'Coroa Astral', tier: 'S', slot: 'head', def: 19, hp: 180, color: 0xe8c77e, description: 'Um símbolo de autoridade celestial.', bossOnly: true },
  { id: 'tunica-linho', name: 'Túnica de Linho', tier: 'C', slot: 'chest', def: 5, hp: 45, color: 0x9a8f87, description: 'Tecido reforçado para iniciantes.' },
  { id: 'peitoral-cristal', name: 'Peitoral Cristalino', tier: 'A', slot: 'chest', def: 17, hp: 145, color: 0x71c9ef, description: 'Cristais absorvem parte do impacto.' },
  { id: 'manto-eclipse', name: 'Manto do Eclipse', tier: 'S', slot: 'chest', def: 25, hp: 240, color: 0x9163c8, description: 'Um manto tecido com sombras antigas.', bossOnly: true },
  { id: 'luvas-couro', name: 'Luvas de Couro', tier: 'C', slot: 'hands', def: 2, atk: 2, color: 0x9c704f, description: 'Melhoram a firmeza dos golpes.' },
  { id: 'manoplas-tempestade', name: 'Manoplas da Tempestade', tier: 'A', slot: 'hands', def: 9, atk: 13, color: 0x5bd4db, description: 'Conduzem descargas elétricas.' },
  { id: 'botas-viajante', name: 'Botas do Viajante', tier: 'C', slot: 'feet', hp: 30, def: 2, color: 0x987451, description: 'Confortáveis para longas caminhadas.' },
  { id: 'grevas-aurora', name: 'Grevas da Aurora', tier: 'A', slot: 'feet', hp: 110, def: 10, color: 0xf0c978, description: 'Permitem avançar sem hesitação.' },
  { id: 'anel-faísca', name: 'Anel da Faísca', tier: 'B', slot: 'ring', atk: 8, crit: 2, color: 0x78d9dc, description: 'Uma pequena faísca de poder.' },
  { id: 'anel-eternidade', name: 'Anel da Eternidade', tier: 'S', slot: 'ring', atk: 22, hp: 150, crit: 5, color: 0xf5dc91, description: 'Um ciclo de energia perfeitamente estável.', bossOnly: true },
  { id: 'amuleto-vida', name: 'Amuleto Vital', tier: 'B', slot: 'amulet', hp: 125, def: 3, color: 0x83d59e, description: 'Protege a força vital de quem o usa.' },
  { id: 'amuleto-vazio', name: 'Amuleto do Vazio', tier: 'S', slot: 'amulet', hp: 260, atk: 15, color: 0xb28af5, description: 'Guarda um eco de outra dimensão.', bossOnly: true },
  { id: 'selo-bronze', name: 'Selo de Bronze', tier: 'C', slot: 'seal', def: 3, hp: 35, color: 0xc58b5e, description: 'Um selo de proteção básico.' },
  { id: 'selo-cosmos', name: 'Selo do Cosmos', tier: 'A', slot: 'seal', atk: 12, def: 8, color: 0x9b8af3, description: 'Converte energia cósmica em poder.' },
  { id: 'selo-transcendente', name: 'Selo Transcendente', tier: 'S', slot: 'seal', atk: 23, def: 18, hp: 190, color: 0xffe7a1, description: 'Um fragmento do poder além do véu.', bossOnly: true },
  { id: 'relic-aurora', name: 'Núcleo da Aurora', tier: 'A', slot: 'seal', atk: 8, hp: 100, color: 0xffd76d, description: 'Aumenta o poder de habilidades de chama.', relic: true },
  { id: 'relic-tempestade', name: 'Selo da Tempestade', tier: 'A', slot: 'seal', atk: 10, crit: 3, color: 0x63dbe8, description: 'Acelera a recuperação de habilidades.', relic: true },
  { id: 'relic-eclipse', name: 'Orbe do Eclipse', tier: 'S', slot: 'seal', atk: 18, hp: 150, color: 0xaa82ff, description: 'Amplifica habilidades astrais.', relic: true },
  { id: 'relic-leviata', name: 'Coração do Leviatã', tier: 'S', slot: 'amulet', atk: 12, hp: 280, color: 0x68dbe0, description: 'A força das profundezas protege seu portador.', relic: true },
  { id: 'relic-eternidade', name: 'Prisma da Eternidade', tier: 'S', slot: 'ring', atk: 20, def: 12, hp: 180, color: 0xffedbd, description: 'Um prisma que estabiliza o fluxo do Éter.', relic: true },
];

export const WEAPONS = ITEMS.filter((item) => item.slot === 'weapon');
export const GEAR_SLOTS: { id: Slot; label: string }[] = [
  { id: 'weapon', label: 'Arma' }, { id: 'head', label: 'Cabeça' }, { id: 'chest', label: 'Corpo' },
  { id: 'hands', label: 'Mãos' }, { id: 'feet', label: 'Pés' }, { id: 'ring', label: 'Anel' },
  { id: 'amulet', label: 'Amuleto' }, { id: 'seal', label: 'Selo / Relíquia' },
];

export const SKILLS: Skill[] = [
  { id: 'ember', name: 'Projétil Ígneo', path: 'flame', unlock: 1, maxRank: 5, cooldown: 2200, radius: 90, damage: 1.7, color: 0xff985b, description: 'Dispara uma esfera flamejante contra o inimigo mais próximo.', effect: 'beam' },
  { id: 'solar', name: 'Explosão Solar', path: 'flame', unlock: 10, maxRank: 5, cooldown: 6500, radius: 145, damage: 2.7, color: 0xffd46b, description: 'Uma explosão de fogo atinge todos os inimigos próximos.', effect: 'burst' },
  { id: 'flame-wave', name: 'Onda Incandescente', path: 'flame', unlock: 25, maxRank: 5, cooldown: 8200, radius: 210, damage: 2.3, color: 0xff754d, description: 'Uma onda circular percorre a arena.', effect: 'nova' },
  { id: 'inferno', name: 'Campo de Combustão', path: 'flame', unlock: 45, maxRank: 5, cooldown: 11000, radius: 185, damage: 3.4, color: 0xff643e, description: 'Cria uma zona de fogo que fere os inimigos.', effect: 'burst' },
  { id: 'phoenix', name: 'Manifestação da Fênix', path: 'flame', unlock: 80, maxRank: 5, cooldown: 18000, radius: 260, damage: 5.2, color: 0xffcf79, description: 'A energia de uma fênix atravessa a arena e restaura vida.', effect: 'heal' },
  { id: 'spark-dash', name: 'Passo Relampejante', path: 'storm', unlock: 5, maxRank: 5, cooldown: 4000, radius: 115, damage: 1.6, color: 0x77e7ff, description: 'Avança rapidamente e causa dano no trajeto.', effect: 'dash' },
  { id: 'chain', name: 'Cadeia de Relâmpagos', path: 'storm', unlock: 15, maxRank: 5, cooldown: 7000, radius: 185, damage: 2.5, color: 0x8beaff, description: 'Encadeia descargas entre vários inimigos.', effect: 'chain' },
  { id: 'storm-field', name: 'Campo Tempestuoso', path: 'storm', unlock: 35, maxRank: 5, cooldown: 10500, radius: 205, damage: 3.1, color: 0x6bc8ff, description: 'Uma tempestade circular acompanha o personagem.', effect: 'nova' },
  { id: 'thunder-lance', name: 'Lança Trovejante', path: 'storm', unlock: 65, maxRank: 5, cooldown: 13000, radius: 260, damage: 4.1, color: 0xc0f4ff, description: 'Concentra energia em uma linha devastadora.', effect: 'beam' },
  { id: 'storm-avatar', name: 'Avatar da Tempestade', path: 'storm', unlock: 100, maxRank: 5, cooldown: 19000, radius: 280, damage: 5.5, color: 0x85dfff, description: 'Libera uma descarga colossal e fortalece o corpo.', effect: 'shield' },
  { id: 'astral-shield', name: 'Escudo Dimensional', path: 'astral', unlock: 8, maxRank: 5, cooldown: 9000, radius: 125, damage: 0, color: 0xb699ff, description: 'Cria uma barreira e reduz o dano recebido.', effect: 'shield' },
  { id: 'gravity', name: 'Vórtice Gravitacional', path: 'astral', unlock: 30, maxRank: 5, cooldown: 10000, radius: 210, damage: 2.8, color: 0x9b79ff, description: 'Atrai inimigos para o centro e os atinge.', effect: 'nova' },
  { id: 'astral-pulse', name: 'Pulso Astral', path: 'astral', unlock: 55, maxRank: 5, cooldown: 8500, radius: 170, damage: 3.2, color: 0xc7a4ff, description: 'Libera uma onda de energia dimensional.', effect: 'burst' },
  { id: 'cosmic-heal', name: 'Restauração Cósmica', path: 'astral', unlock: 75, maxRank: 5, cooldown: 15000, radius: 0, damage: 0, color: 0x91edcf, description: 'Restaura parte da vida máxima.', effect: 'heal' },
  { id: 'eclipse', name: 'Grande Eclipse', path: 'astral', unlock: 120, maxRank: 5, cooldown: 24000, radius: 300, damage: 6.4, color: 0xf1c7ff, description: 'Une luz e sombra em uma manifestação suprema.', effect: 'nova' },
];

export const COMPANIONS: Companion[] = [
  { id: 'lira', name: 'Lira, Guardiã Verde', tier: 'C', color: 0x84d99a, bonus: 'Apoio de cura', description: 'Uma exploradora que conhece as trilhas da floresta.' },
  { id: 'tomas', name: 'Tomas, Aprendiz', tier: 'C', color: 0xd7ad79, bonus: 'Treinamento', description: 'Um aprendiz que nunca abandona seus aliados.' },
  { id: 'nix', name: 'Nix, Corredora', tier: 'B', color: 0x79d2e8, bonus: 'Mobilidade', description: 'Uma mensageira veloz das cidades costeiras.' },
  { id: 'kael', name: 'Kael, Espadachim', tier: 'B', color: 0xb1a0f3, bonus: 'Ataque', description: 'Um espadachim disciplinado e estratégico.' },
  { id: 'mira', name: 'Mira, Oráculo', tier: 'A', color: 0xe6a6e9, bonus: 'Energia', description: 'Uma oráculo que interpreta os sinais do Éter.' },
  { id: 'oren', name: 'Oren, Protetor', tier: 'A', color: 0xd5bb79, bonus: 'Defesa', description: 'Um guardião de juramentos antigos.' },
  { id: 'sera', name: 'Sera, Arqueira Astral', tier: 'A', color: 0x8fd6c5, bonus: 'Precisão', description: 'Uma arqueira que mira através das dimensões.' },
  { id: 'azrael', name: 'Azrael, Vigia', tier: 'S', color: 0xb693ff, bonus: 'Poder astral', description: 'Um vigia que conhece o caminho entre mundos.' },
  { id: 'elyra', name: 'Elyra, Chama Celeste', tier: 'S', color: 0xffcc79, bonus: 'Dano elemental', description: 'Uma chama viva que protege os viajantes.' },
  { id: 'draven', name: 'Draven, Eclipse', tier: 'S', color: 0x8d83c9, bonus: 'Equilíbrio', description: 'Um guerreiro que domina a fronteira do eclipse.' },
];

export const FRIEND_SUGGESTIONS = [
  { id: 'npc-lira', name: 'Lira', level: 42, title: 'Exploradora da Floresta', color: 0x84d99a },
  { id: 'npc-kael', name: 'Kael', level: 68, title: 'Espadachim Errante', color: 0xb1a0f3 },
  { id: 'npc-mira', name: 'Mira', level: 105, title: 'Oráculo do Éter', color: 0xe6a6e9 },
  { id: 'npc-oren', name: 'Oren', level: 91, title: 'Protetor do Templo', color: 0xd5bb79 },
  { id: 'npc-nix', name: 'Nix', level: 33, title: 'Mensageira da Maré', color: 0x79d2e8 },
  { id: 'npc-sera', name: 'Sera', level: 148, title: 'Arqueira Astral', color: 0x8fd6c5 },
  { id: 'npc-azrael', name: 'Azrael', level: 212, title: 'Vigia do Véu', color: 0xb693ff },
  { id: 'npc-elyra', name: 'Elyra', level: 260, title: 'Chama Celeste', color: 0xffcc79 },
  { id: 'npc-tomas', name: 'Tomas', level: 18, title: 'Aprendiz', color: 0xd7ad79 },
  { id: 'npc-draven', name: 'Draven', level: 300, title: 'Soberano do Eclipse', color: 0x8d83c9 },
  { id: 'npc-iris', name: 'Íris', level: 76, title: 'Cronista das Ruínas', color: 0xe7a2c2 },
  { id: 'npc-kaori', name: 'Kaori', level: 184, title: 'Dançarina da Tempestade', color: 0x8ab9ff },
];

export const BOSSES: BossDefinition[] = [
  { id: 'roots', name: 'Guardião das Raízes', title: 'Colosso Ancestral', color: 0x7caa62, accent: 0xc5e28a, hp: 620, damage: 16, rewardCoins: 260, weaponId: 'martelo-raizes', relicId: 'relic-aurora', phases: ['Raízes despertas', 'Fúria da floresta', 'Coração ancestral'] },
  { id: 'crystal', name: 'Colosso Cristalino', title: 'Sentinela Prismática', color: 0x55b8df, accent: 0xb2f3ff, hp: 1050, damage: 23, rewardCoins: 420, weaponId: 'espada-aurora', relicId: 'relic-tempestade', phases: ['Cristal estável', 'Fratura prismática', 'Sobrecarga'] },
  { id: 'serpent', name: 'Serpente do Vazio', title: 'Devoradora de Ecos', color: 0x8c6acb, accent: 0xe3baff, hp: 1750, damage: 30, rewardCoins: 650, weaponId: 'foice-abismo', relicId: 'relic-leviata', phases: ['Rastro do vazio', 'Espiral dimensional', 'Fenda aberta'] },
  { id: 'queen', name: 'Rainha das Cinzas', title: 'Soberana das Brasas', color: 0xd46a55, accent: 0xffd08b, hp: 2700, damage: 38, rewardCoins: 950, weaponId: 'eclipse', relicId: 'relic-eclipse', phases: ['Cinzas vivas', 'Coroa ardente', 'Sol negro'] },
  { id: 'eclipse-lord', name: 'Soberano do Eclipse', title: 'Último Guardião do Véu', color: 0x8d70c8, accent: 0xffe4a3, hp: 4800, damage: 48, rewardCoins: 1600, weaponId: 'lanca-dragao', relicId: 'relic-eternidade', phases: ['Equilíbrio', 'Eclipse total', 'Além do véu'] },
];

export const WORLDS = [
  { id: 'forest', name: 'Floresta das Almas', subtitle: 'Raízes antigas despertam', ground: 0x243a35, tile: 0x2d4b40, accent: 0x77b879 },
  { id: 'crystal', name: 'Abismo Cristalino', subtitle: 'Ecos sob o gelo', ground: 0x25384e, tile: 0x2d4b65, accent: 0x7ed8ef },
  { id: 'ashes', name: 'Templo das Cinzas', subtitle: 'O fogo nunca dorme', ground: 0x48332f, tile: 0x5a3b34, accent: 0xe18b62 },
  { id: 'eclipse', name: 'Dimensão do Eclipse', subtitle: 'O último limiar', ground: 0x302545, tile: 0x40305f, accent: 0xb28ae8 },
];

export const EQUIPMENT_DROPS: Record<Tier, string[]> = {
  C: ['coroa-cobre', 'tunica-linho', 'luvas-couro', 'botas-viajante', 'selo-bronze', 'lamina-raiz'],
  B: ['elmo-vento', 'anel-faísca', 'amuleto-vida', 'sabre-lunar', 'arpoa-mare'],
  A: ['peitoral-cristal', 'manoplas-tempestade', 'grevas-aurora', 'selo-cosmos', 'machado-runico', 'laminas-gemeas'],
  S: ['coroa-astro', 'manto-eclipse', 'anel-eternidade', 'amuleto-vazio', 'selo-transcendente', 'espada-aurora', 'cajado-soberano'],
};

export const GUILD_LIST = [
  { id: 'dawn', name: 'Ordem da Aurora', level: 12, members: 18, motto: 'A luz abre o caminho.' },
  { id: 'storm', name: 'Lâminas da Tempestade', level: 9, members: 14, motto: 'Rápidos como o trovão.' },
  { id: 'veil', name: 'Vigias do Véu', level: 18, members: 22, motto: 'Guardamos o equilíbrio.' },
  { id: 'ember', name: 'Círculo das Cinzas', level: 7, members: 11, motto: 'Renascemos do fogo.' },
];
