import Phaser from 'phaser';
import {
  BOSSES, COMPANIONS, EQUIPMENT_DROPS, FORMS, FRIEND_SUGGESTIONS, GEAR_SLOTS,
  GUILD_LIST, ITEMS, MAX_LEVEL, RATES, SKILLS, WEAPONS, WORLDS,
  xpRequired, type BossDefinition, type Item, type Skill, type Slot, type Tier,
} from './data';
import { loadSave, saveGame, createFreshSave, exportSave, importSave, getSaveLastUpdated, type SaveData } from './save';
import {
  fetchCloudSave, fetchGlobalLeaderboard, fetchOwnProfile, getOnlineUser,
  initializeOnline, isOnlineConfigured, saveOwnProfile, signInWithEmail,
  signOutOnline, signUpWithEmail, uploadCloudSave,
  type OnlineProfile,
} from './online';
import {
  DAILY_MISSIONS, WEEKLY_MISSIONS, GUILD_MISSIONS, WORLD_MISSIONS,
  STORY_CHAPTERS, MISSION_BY_ID, chapterIsComplete, chapterIsUnlocked,
  missionProgress, recordMissionProgress, refreshMissionPeriods,
  type MissionCategory, type MissionDefinition, type MissionMetric,
} from './missions';
import './style.css';

const S = loadSave();
const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento de interface não encontrado: ${selector}`);
  return element;
};
const byId = (id: string) => ITEMS.find((item) => item.id === id);
const currentForm = () => [...FORMS].reverse().find((form) => S.level >= form.level) ?? FORMS[0];
const xpNeed = () => xpRequired(S.level);
const xpBonus = () => Math.min(0.6, S.friends.length * 0.05 + (S.guild.id ? S.guild.research.wisdom * 0.015 : 0));
const companionAura = () => Math.min(0.2, COMPANIONS.filter((companion) => (S.companions[companion.id] ?? 0) > 0).reduce((sum, companion) => sum + ({ C: 0.01, B: 0.015, A: 0.02, S: 0.03 }[companion.tier]), 0));
const tierOrder: Record<Tier, number> = { C: 0, B: 1, A: 2, S: 3 };
const tierClass = (tier: Tier) => `tier-${tier.toLowerCase()}`;
const formatNumber = (value: number) => Math.floor(value).toLocaleString('pt-BR');
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
const getWorld = () => WORLDS[S.selectedWorld] ?? WORLDS[0];

function getEquippedItems(): Item[] {
  return Object.values(S.equipped).filter((id): id is string => !!id).map((id) => byId(id)).filter((item): item is Item => !!item);
}
function totalStats() {
  const items = getEquippedItems();
  const baseAtk = 12 + S.level * 1.4;
  const baseDef = 4 + S.level * 0.48;
  const baseHp = 110 + S.level * 11;
  const scaled = (item: Item, value: number | undefined) => (value ?? 0) * (1 + (S.itemLevels[item.id] ?? 0) * 0.06);
  const companionBonus = companionAura();
  const guildAttack = S.guild.id ? 1 + S.guild.research.arsenal * 0.015 : 1;
  const guildGuard = S.guild.id ? 1 + S.guild.research.bulwark * 0.02 : 1;
  const baseCrit = 3 + items.reduce((sum, item) => sum + scaled(item, item.crit), 0);
  return {
    atk: (baseAtk + items.reduce((sum, item) => sum + scaled(item, item.atk), 0)) * (1 + companionBonus) * guildAttack,
    def: (baseDef + items.reduce((sum, item) => sum + scaled(item, item.def), 0)) * (1 + companionBonus) * guildGuard,
    hp: (baseHp + items.reduce((sum, item) => sum + scaled(item, item.hp), 0)) * (1 + companionBonus) * guildGuard,
    crit: baseCrit * (1 + companionBonus),
  };
}
function persist() {
  saveGame(S);
  updateMetaHud();
  queueCloudSave();
}
function addItem(id: string, count = 1) {
  S.inventory[id] = (S.inventory[id] ?? 0) + count;
  const item = byId(id);
  if (item?.relic && !S.relics.includes(id)) S.relics.push(id);
}
function addCoins(amount: number) {
  S.coins = Math.max(0, S.coins + Math.floor(amount));
}
function gainXP(base: number, onLevel?: (level: number, formName?: string) => void) {
  if (S.level >= MAX_LEVEL) return 0;
  const gained = Math.floor(base * (1 + xpBonus()));
  recordQuestEvent('xp', gained);
  S.xp += gained;
  while (S.level < MAX_LEVEL && S.xp >= xpNeed()) {
    S.xp -= xpNeed();
    S.level += 1;
    S.skillPoints += 1;
    const form = FORMS.find((entry) => entry.level === S.level);
    onLevel?.(S.level, form?.name);
  }
  if (S.level >= MAX_LEVEL) S.xp = 0;
  return gained;
}
function itemPower(item: Item) {
  return Math.round((item.atk ?? 0) + (item.def ?? 0) + (item.hp ?? 0) / 10 + (item.crit ?? 0) * 2);
}
function addHistory(message: string) {
  S.history.unshift(`${new Date().toLocaleDateString('pt-BR')} • ${message}`);
  S.history = S.history.slice(0, 20);
}

function recordQuestEvent(metric: MissionMetric, amount = 1, worldIndex = S.selectedWorld, bossId?: string) {
  S.missions = recordMissionProgress(S.missions, metric, amount, worldIndex, bossId, Boolean(S.guild.id), S.level);
}

function localDayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function syncGuildDailyLimit() {
  const today = localDayKey();
  if (S.guild.donationDay !== today) {
    S.guild.donationDay = today;
    S.guild.donationsToday = 0;
  }
}

function guildLevel() {
  const definition = GUILD_LIST.find((entry) => entry.id === S.guild.id);
  return definition ? definition.level + Math.floor(S.guild.guildXp / 500) : 0;
}

let activeMenu = 'none';
let activeScene: VeilScene | null = null;
let activeFilter: 'all' | Slot = 'all';
let pendingRaid: SaveData['pendingRaid'] = S.pendingRaid;
let pendingRecruit: { name: string; tier: Tier; color: number; bonus: string } | null = null;
let currentSkillSelection = 0;
let activeMissionTab: MissionCategory = 'daily';
let activeMenuView = 'none';
let accountMode: 'signup' | 'signin' = 'signup';
let onlineProfile: OnlineProfile | null = null;
let onlineMessage = '';
let cloudSyncActive = false;
let cloudSaveAvailable = false;
let cloudSaveTimer: number | undefined;
let onlineBusy = false;
let soundContext: AudioContext | null = null;
function playTone(frequency: number, duration = 0.09) {
  if (!S.settings.sound) return;
  try {
    soundContext ??= new AudioContext();
    if (soundContext.state === 'suspended') void soundContext.resume();
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.045, soundContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, soundContext.currentTime + duration);
    oscillator.connect(gain); gain.connect(soundContext.destination);
    oscillator.start(); oscillator.stop(soundContext.currentTime + duration);
  } catch { /* Áudio opcional: o jogo continua sem som quando indisponível. */ }
}

class VeilScene extends Phaser.Scene {
  private graphics!: any;
  private playerSprite?: Phaser.GameObjects.Sprite;
  private playerGround?: Phaser.GameObjects.Graphics;
  private playerOverlay?: Phaser.GameObjects.Graphics;
  private currentHeroAnimation = 'hero-front';
  private dashUntil = 0;
  private px = 0;
  private py = 0;
  private lastGameSize = { width: 0, height: 0 };
  private hp = 1;
  private foes: Foe[] = [];
  private effects: Fx[] = [];
  private joystick?: { x: number; y: number };
  private move = { x: 0, y: 0 };
  private keys?: Record<string, { isDown: boolean }>;
  private movePointer: { x: number; y: number } | null = null;
  private lastAttack = 0;
  private attackAnimUntil = 0;
  private attackAnimStartedAt = 0;
  private attackTrail: { x1: number; y1: number; x2: number; y2: number; color: number; until: number; width: number; pattern: 'line' | 'slam' | 'sweep' | 'bolt' } | null = null;
  private evolutionUntil = 0;
  private evolutionStartedAt = 0;
  private skillReady: Record<string, number> = {};
  private elapsedMs = 0;
  private flashMessage = '';
  private flashUntil = 0;
  private invulnerableUntil = 0;
  private shieldUntil = 0;
  private raidMode = false;
  private raidBossId = '';
  private bossPhase = 0;
  private worldObjects: { x: number; y: number; type: number }[] = [];

  constructor() { super('veil-arena'); }

  preload() {
    // Spritesheet pixel art 4x4 com quadros de 32x40 pixels.
    // O caminho relativo mantém o carregamento compatível com Vite e Capacitor.
    this.load.on('loaderror', (file: { key?: string; src?: string }) => {
      if (file.key === 'hero-base') {
        console.error('[Véu Ascendente] Não foi possível carregar o sprite do herói:', file.src);
      }
    });
    this.load.spritesheet('hero-base', 'assets/sprites/player/hero-base.png', {
      frameWidth: 32,
      frameHeight: 40,
    });
  }

  create() {
    activeScene = this;
    this.graphics = this.add.graphics();
    // A posição precisa existir antes de criar o sprite; caso contrário ele nasce no canto (0, 0).
    this.px = this.scale.width / 2;
    this.py = this.scale.height / 2;
    this.lastGameSize = { width: this.scale.width, height: this.scale.height };
    this.scale.on('resize', (gameSize: { width: number; height: number }) => {
      const oldWidth = Math.max(1, this.lastGameSize.width);
      const oldHeight = Math.max(1, this.lastGameSize.height);
      const scaleX = gameSize.width / oldWidth;
      const scaleY = gameSize.height / oldHeight;
      this.px = Phaser.Math.Clamp(this.px * scaleX, 22, Math.max(22, gameSize.width - 22));
      this.py = Phaser.Math.Clamp(this.py * scaleY, 60, Math.max(61, gameSize.height - 22));
      this.foes.forEach((foe) => {
        foe.x = Phaser.Math.Clamp(foe.x * scaleX, 18, Math.max(19, gameSize.width - 18));
        foe.y = Phaser.Math.Clamp(foe.y * scaleY, 60, Math.max(61, gameSize.height - 18));
        foe.targetX = Phaser.Math.Clamp(foe.targetX * scaleX, 18, Math.max(19, gameSize.width - 18));
        foe.targetY = Phaser.Math.Clamp(foe.targetY * scaleY, 60, Math.max(61, gameSize.height - 18));
      });
      this.playerSprite?.setPosition(this.px, this.py + 3);
      this.lastGameSize = { width: gameSize.width, height: gameSize.height };
      this.makeDecor();
      this.drawArena();
    });
    this.playerGround = this.add.graphics().setDepth(8);
    this.playerOverlay = this.add.graphics().setDepth(20);
    if (this.textures.exists('hero-base')) {
      const heroAnimations = [
        { key: 'hero-front', start: 0, end: 3, frameRate: 5 },
        { key: 'hero-side', start: 4, end: 7, frameRate: 10 },
        { key: 'hero-dash', start: 8, end: 11, frameRate: 14 },
        { key: 'hero-back', start: 12, end: 15, frameRate: 8 },
      ];
      heroAnimations.forEach((animation) => {
        if (!this.anims.exists(animation.key)) {
          this.anims.create({
            key: animation.key,
            frames: this.anims.generateFrameNumbers('hero-base', { start: animation.start, end: animation.end }),
            frameRate: animation.frameRate,
            repeat: -1,
          });
        }
      });
      this.playerSprite = this.add.sprite(this.px, this.py + 3, 'hero-base', 0)
        .setOrigin(0.5, 0.85)
        .setScale(2.25)
        .setDepth(10)
        // Mantém as cores originais do novo sprite e garante a renderização visível.
        .setBlendMode(Phaser.BlendModes.NORMAL)
        .setAlpha(1)
        .setVisible(true);
      this.playerSprite.play('hero-front');
      this.updateHeroAnimation(0, 0);
    }
    this.hp = this.stats().hp;
    this.keys = this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT') as Record<string, { isDown: boolean }> | undefined;
    this.input.on('pointerdown', (pointer: { x: number; y: number }) => {
      if (pointer.x < this.scale.width * 0.56 && pointer.y > this.scale.height * 0.35) {
        this.joystick = { x: pointer.x, y: pointer.y };
        this.updateJoystick(pointer);
      }
    });
    this.input.on('pointermove', (pointer: { x: number; y: number }) => { if (this.joystick) this.updateJoystick(pointer); });
    const stop = () => { this.joystick = undefined; this.move = { x: 0, y: 0 }; };
    this.input.on('pointerup', stop);
    this.input.on('pointerupoutside', stop);
    this.makeDecor();
    this.spawnWave();
    updateMetaHud();
  }

  private stats() { return totalStats(); }
  private updateJoystick(pointer: { x: number; y: number }) {
    if (!this.joystick) return;
    const dx = pointer.x - this.joystick.x;
    const dy = pointer.y - this.joystick.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const scale = Math.min(1, distance / 42);
    this.move = { x: dx / distance * scale, y: dy / distance * scale };
  }
  private updateHeroAnimation(vx: number, vy: number) {
    if (!this.playerSprite) return;
    const moving = Math.hypot(vx, vy) > 0.08;
    const dashing = this.elapsedMs < this.dashUntil;
    let animation = 'hero-front';
    let flipX = this.playerSprite.flipX;
    if (dashing) {
      animation = 'hero-dash';
      if (Math.abs(vx) > Math.abs(vy)) flipX = vx < 0;
    } else if (moving && Math.abs(vx) > Math.abs(vy)) {
      animation = 'hero-side';
      flipX = vx < 0;
    } else if (moving && vy < 0) {
      animation = 'hero-back';
      flipX = false;
    } else if (moving) {
      animation = 'hero-front';
      flipX = false;
    } else if (this.currentHeroAnimation !== 'hero-dash') {
      animation = this.currentHeroAnimation;
    }
    if (animation !== this.currentHeroAnimation) {
      this.playerSprite.play(animation, true);
      this.currentHeroAnimation = animation;
    }
    this.playerSprite.setFlipX(flipX);
    this.playerSprite.setVisible(true).setPosition(this.px, this.py + 3);
    if (moving || dashing) {
      this.playerSprite.anims.resume();
    } else {
      this.playerSprite.anims.pause();
      const idleFrame: Record<string, number> = {
        'hero-front': 0, 'hero-side': 4, 'hero-dash': 8, 'hero-back': 12,
      };
      this.playerSprite.setFrame(idleFrame[animation] ?? 0);
    }
    const flashing = this.elapsedMs < this.invulnerableUntil && Math.floor(this.elapsedMs / 90) % 2 === 0;
    this.playerSprite.setAlpha(flashing ? 0.48 : 1);
  }

  private makeDecor() {
    this.worldObjects = Array.from({ length: 28 }, (_, i) => ({
      x: Phaser.Math.Between(20, Math.max(21, this.scale.width - 20)),
      y: Phaser.Math.Between(60, Math.max(61, this.scale.height - 30)),
      type: i % 4,
    }));
  }
  private getBossForWave(): BossDefinition {
    const worldIndex = Math.min(BOSSES.length - 1, Math.floor((S.wave - 1) / 20));
    return BOSSES[worldIndex] ?? BOSSES[0];
  }
  private spawnWave() {
    const width = this.scale.width;
    const height = this.scale.height;
    const isBossWave = S.wave % 10 === 0;
    const isEliteWave = S.wave % 5 === 0 && !isBossWave;
    this.foes = [];
    this.bossPhase = 0;
    if (isBossWave) {
      const boss = this.getBossForWave();
      this.foes.push(this.makeFoe(width * 0.78, height * 0.48, boss.hp * (1 + Math.max(0, S.wave - 10) * 0.055), true, false, boss));
      this.message(`CHEFE ESPECIAL • ${boss.name}`);
    } else {
      const count = isEliteWave ? 1 + Math.min(3, Math.floor(S.wave / 25)) : Math.min(17, 3 + Math.floor(S.wave * 0.72));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const radius = Math.min(width, height) * 0.43;
        const elite = isEliteWave && i === 0;
        this.foes.push(this.makeFoe(width / 2 + Math.cos(angle) * radius, height / 2 + Math.sin(angle) * radius, (elite ? 190 : 44) * (1 + S.wave * 0.16), false, elite));
      }
      this.message(isEliteWave ? 'ONDA DE ELITE' : `ONDA ${S.wave}`);
    }
  }
  private makeFoe(x: number, y: number, hp: number, boss = false, elite = false, definition?: BossDefinition): Foe {
    const biomeCreatures = [
      [
        { kind: 'wisp', name: 'Lume Errante', color: 0x8e72bd, accent: 0xd9c5ff },
        { kind: 'moss', name: 'Broto Voraz', color: 0x76ad80, accent: 0xc8f0a6 },
        { kind: 'crawler', name: 'Rastejante de Raiz', color: 0x5e8e68, accent: 0xd7e6a0 },
        { kind: 'shade', name: 'Sombra Silvestre', color: 0x9b668a, accent: 0xf0c0e6 },
      ],
      [
        { kind: 'crystalling', name: 'Estilhaço Vivo', color: 0x55b8df, accent: 0xb2f3ff },
        { kind: 'crystalshade', name: 'Espectro Prismático', color: 0x698fca, accent: 0xe0f8ff },
        { kind: 'frostcrawler', name: 'Rastejante Glacial', color: 0x4a9eb4, accent: 0xc9f5ff },
        { kind: 'shardbeast', name: 'Fera de Quartzo', color: 0x8e7fd0, accent: 0xdccaff },
      ],
      [
        { kind: 'emberling', name: 'Brasa Faminta', color: 0xd46a55, accent: 0xffd08b },
        { kind: 'ashshade', name: 'Espectro das Cinzas', color: 0x8b5b53, accent: 0xffb07d },
        { kind: 'cinder-crawler', name: 'Rastejante de Carvão', color: 0x9e5441, accent: 0xffc16d },
        { kind: 'fire-wisp', name: 'Fagulha Errante', color: 0xe58c55, accent: 0xffe1a0 },
      ],
      [
        { kind: 'voidling', name: 'Fragmento do Vazio', color: 0x8d70c8, accent: 0xe0c1ff },
        { kind: 'eclipse-shade', name: 'Sombra do Eclipse', color: 0x544a85, accent: 0xffe4a3 },
        { kind: 'rift-crawler', name: 'Rastejante Dimensional', color: 0x6955a7, accent: 0x8ff5e8 },
        { kind: 'star-wisp', name: 'Fagulha Estelar', color: 0x5f9cba, accent: 0xe5faff },
      ],
    ];
    const pool = biomeCreatures[S.selectedWorld] ?? biomeCreatures[0];
    const creature = pool[(S.wave + this.foes.length) % pool.length];
    return {
      x, y, hp, maxHp: hp, size: boss ? 39 : elite ? 20 : 12,
      boss, elite, kind: boss ? (definition?.id ?? 'boss') : creature.kind,
      color: definition?.color ?? (elite ? 0xe19b56 : creature.color),
      accent: definition?.accent ?? (elite ? 0xffdda0 : creature.accent),
      name: definition?.name ?? (elite ? `Sentinela ${getWorld().name}` : creature.name),
      damage: definition?.damage ?? (elite ? 17 : 8 + S.wave * 0.55),
      attackAt: this.elapsedMs + Phaser.Math.Between(1600, 2800),
      telegraphUntil: 0,
      targetX: x,
      targetY: y,
      phase: 0,
    };
  }
  private message(text: string) {
    this.flashMessage = text;
    this.flashUntil = this.elapsedMs + 2500;
  }
  startRaid(bossId: string) {
    const boss = BOSSES.find((entry) => entry.id === bossId) ?? BOSSES[0];
    this.raidMode = true;
    pendingRaid = null;
    S.pendingRaid = null;
    this.raidBossId = boss.id;
    const hp = boss.hp * (1.55 + Math.max(0, S.level - 30) * 0.012);
    this.foes = [this.makeFoe(this.scale.width * 0.75, this.scale.height * 0.45, hp, true, false, boss)];
    persist();
    this.message(`RAID SOLO • ${boss.name}`);
    closeMenu();
  }
  castSkill(skillId: string) {
    const skill = SKILLS.find((entry) => entry.id === skillId);
    if (!skill || (S.skills[skillId] ?? 0) <= 0) { this.message('Habilidade ainda não desbloqueada.'); return; }
    const rank = S.skills[skillId] ?? 1;
    if ((this.skillReady[skillId] ?? 0) > this.elapsedMs) { this.message('Habilidade em recarga.'); return; }
    this.skillReady[skillId] = this.elapsedMs + Math.max(1700, skill.cooldown * (1 - rank * 0.045));
    const stats = this.stats();
    const damage = (stats.atk + S.level * 0.7) * skill.damage * (1 + rank * 0.22);
    const nearest = this.foes.slice().sort((a, b) => this.distance(a) - this.distance(b))[0];
    if (skill.effect === 'heal') this.hp = Math.min(stats.hp, this.hp + stats.hp * (0.24 + rank * 0.06));
    if (skill.effect === 'shield') { this.shieldUntil = this.elapsedMs + 4200 + rank * 500; this.hp = Math.min(stats.hp, this.hp + stats.hp * 0.05); }
    if (skill.effect === 'dash') {
      const startX = this.px;
      const startY = this.py;
      const dx = nearest ? nearest.x - this.px : this.move.x * 100;
      const dy = nearest ? nearest.y - this.py : this.move.y * 100;
      const len = Math.max(1, Math.hypot(dx, dy));
      this.px = Phaser.Math.Clamp(this.px + dx / len * 125, 22, this.scale.width - 22);
      this.py = Phaser.Math.Clamp(this.py + dy / len * 125, 55, this.scale.height - 22);
      this.invulnerableUntil = this.elapsedMs + 500;
      this.dashUntil = this.elapsedMs + 360;
      if (Math.abs(dx) > Math.abs(dy)) this.playerSprite?.setFlipX(dx < 0);
      const pathTargets = this.foes.slice().filter((foe) => {
        const px = foe.x - startX;
        const py = foe.y - startY;
        const projection = Phaser.Math.Clamp((px * dx + py * dy) / (len * len), 0, 1);
        return Math.hypot(foe.x - (startX + dx * projection), foe.y - (startY + dy * projection)) < 42;
      });
      pathTargets.forEach((foe) => this.damageFoe(foe, damage));
      this.effects.push({ x: this.px, y: this.py, radius: 64, color: skill.color, until: this.elapsedMs + 450, type: 'slash' });
    }
    if (skill.effect === 'chain' && nearest) {
      const sorted = this.foes.slice().sort((a, b) => this.distance(a) - this.distance(b)).slice(0, Math.min(5, 2 + rank));
      sorted.forEach((foe) => this.damageFoe(foe, damage * 0.82));
      this.effects.push({ x: nearest.x, y: nearest.y, radius: skill.radius, color: skill.color, until: this.elapsedMs + 500, type: 'chain' });
    } else if (skill.effect === 'beam' && nearest) {
      this.damageFoe(nearest, damage);
      this.effects.push({ x: nearest.x, y: nearest.y, radius: 24 + rank * 5, color: skill.color, until: this.elapsedMs + 320, type: 'beam' });
    } else if (skill.effect === 'burst' || skill.effect === 'nova') {
      this.foes.forEach((foe) => { if (this.distance(foe) <= skill.radius) this.damageFoe(foe, damage); });
      this.effects.push({ x: this.px, y: this.py, radius: skill.radius, color: skill.color, until: this.elapsedMs + 650, type: 'ring' });
    }
    if ((skill.effect === 'heal' || skill.effect === 'shield') && skill.damage > 0) {
      this.foes.slice().filter((foe) => this.distance(foe) <= skill.radius).forEach((foe) => this.damageFoe(foe, damage));
    }
    if (skill.effect === 'heal' || skill.effect === 'shield') {
      this.effects.push({ x: this.px, y: this.py, radius: skill.radius || 58, color: skill.color, until: this.elapsedMs + 850, type: 'ring' });
    }
    if (skill.effect === 'nova' && skill.id === 'gravity') this.foes.forEach((foe) => { foe.x -= (foe.x - this.px) * 0.08; foe.y -= (foe.y - this.py) * 0.08; });
    this.message(`${skill.name} • R${rank}`);
    recordQuestEvent('skills', 1);
    playTone(skill.path === 'flame' ? 330 : skill.path === 'storm' ? 520 : 410, 0.14);
    persist();
  }
  private distance(foe: Foe) { return Math.hypot(foe.x - this.px, foe.y - this.py); }
  private damageFoe(foe: Foe, amount: number) {
    const stats = this.stats();
    const crit = Math.random() < stats.crit / 100;
    const dealt = amount * (crit ? 1.65 : 1);
    foe.hp -= dealt;
    if (S.settings.damageNumbers) {
      const number = this.add.text(foe.x, foe.y - foe.size - 10, `${crit ? '✦ ' : ''}${Math.round(dealt)}`, { fontFamily: 'monospace', fontSize: crit ? '12px' : '10px', color: crit ? '#ffe49a' : '#f1eaff', stroke: '#21152f', strokeThickness: 3 });
      number.setDepth(20);
      this.tweens.add({ targets: number, y: number.y - 25, alpha: 0, duration: 520, onComplete: () => number.destroy() });
    }
    if (crit) { this.effects.push({ x: foe.x, y: foe.y, radius: 22, color: 0xffec9a, until: this.elapsedMs + 380, type: 'crit' }); playTone(720, 0.05); }
    if (foe.hp <= 0) this.defeatFoe(foe);
  }
  private defeatFoe(foe: Foe) {
    if (!this.foes.includes(foe)) return;
    this.foes = this.foes.filter((item) => item !== foe);
    S.kills += 1;
    recordQuestEvent('kills', 1, S.selectedWorld);
    const xp = foe.boss ? 700 + S.wave * 18 : foe.elite ? 95 + S.wave * 4 : 19 + S.wave * 2;
    const gained = gainXP(xp, (level, formName) => {
      this.hp = this.stats().hp;
      this.message(formName ? `NOVA FORMA • ${formName}` : `NÍVEL ${level} ALCANÇADO`);
      if (formName) this.triggerEvolution(formName);
    });
    const bossForReward = foe.boss ? (this.raidMode ? BOSSES.find((entry) => entry.id === this.raidBossId) : this.getBossForWave()) : undefined;
    if (foe.boss) recordQuestEvent('bosses', 1, S.selectedWorld, bossForReward?.id);
    addCoins(foe.boss ? (bossForReward?.rewardCoins ?? 260) + Math.floor(S.wave * 5) : foe.elite ? 55 : 8 + Math.floor(S.wave * 0.7));
    if (foe.boss) {
      this.bossReward(foe);
    } else if (foe.elite) {
      const drop = Math.random() < 0.3 ? 'B' : 'C';
      const pool = EQUIPMENT_DROPS[drop as Tier].filter((id) => !byId(id)?.bossOnly);
      addItem(pool[Phaser.Math.Between(0, pool.length - 1)]);
    } else if (Math.random() < 0.035) {
      const pool = EQUIPMENT_DROPS.C;
      addItem(pool[Phaser.Math.Between(0, pool.length - 1)]);
    }
    if (S.guild.id) {
      S.guild.guildXp += foe.boss ? 30 : foe.elite ? 5 : 1;
      S.guild.contribution += foe.boss ? 10 : 1;
    }
    this.effects.push({ x: foe.x, y: foe.y, radius: foe.size * 2, color: foe.accent, until: this.elapsedMs + 420, type: 'ring' });
    if (foe.boss) playTone(180, 0.48);
    void gained;
    persist();
  }
  private triggerEvolution(formName: string) {
    this.evolutionStartedAt = this.elapsedMs;
    this.evolutionUntil = this.elapsedMs + 4200;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, this.elapsedMs + 900);
    this.cameras.main.flash(720, 145, 185, 255);
    this.cameras.main.shake(360, 0.006);
    const form = currentForm();
    [42, 68, 94, 120].forEach((radius, index) => {
      this.effects.push({ x: this.px, y: this.py, radius, color: index % 2 ? form.accent : form.aura, until: this.elapsedMs + 850 + index * 160, type: 'ring' });
    });
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18;
      const distance = 40 + (i % 3) * 16;
      this.effects.push({ x: this.px + Math.cos(angle) * distance, y: this.py + Math.sin(angle) * distance, radius: 8 + (i % 4) * 2, color: i % 2 ? form.accent : form.aura, until: this.elapsedMs + 750 + (i % 4) * 100, type: 'crit' });
    }
    this.message(`ASCENSÃO • ${formName}`);
    playTone(260, 0.22);
    window.setTimeout(() => playTone(390, 0.24), 180);
    window.setTimeout(() => playTone(520, 0.3), 360);
  }
  private bossReward(foe: Foe) {
    const boss = this.raidMode ? BOSSES.find((entry) => entry.id === this.raidBossId) ?? this.getBossForWave() : this.getBossForWave();
    addItem(boss.weaponId);
    addItem(boss.relicId);
    const armorPool = EQUIPMENT_DROPS.S.filter((id) => byId(id)?.slot !== 'weapon' && id !== boss.relicId);
    const armor = armorPool[Phaser.Math.Between(0, armorPool.length - 1)];
    addHistory(`Chefe derrotado: ${boss.name}; recebeu ${boss.weaponId} e ${boss.relicId}.`);
    if (this.raidMode) {
      const candidates = [armor, 'anel-eternidade', 'amuleto-vazio'].filter((id, index, array) => array.indexOf(id) === index);
      
      recordQuestEvent('raids', 1, S.selectedWorld, boss.id);
      pendingRaid = { bossId: boss.id, options: candidates, relicId: boss.relicId };
      S.pendingRaid = pendingRaid;
      S.raidClears[boss.id] = (S.raidClears[boss.id] ?? 0) + 1;
      this.raidMode = false;
      this.message(`RAID CONCLUÍDA • ${boss.name}`);
      persist();
      window.setTimeout(() => openMenu('raid-result'), 350);
    } else {
      addItem(armor);
      this.message(`CHEFE DERROTADO • ${boss.name}`);
    }
    void foe;
  }
  private playerDamage(amount: number) {
    if (this.elapsedMs < this.invulnerableUntil) return;
    const stats = this.stats();
    const reduction = Math.min(0.72, stats.def / (stats.def + 125));
    const shield = this.elapsedMs < this.shieldUntil ? 0.5 : 1;
    this.hp -= amount * (1 - reduction) * shield;
    this.invulnerableUntil = this.elapsedMs + 320;
    if (this.hp <= 0) {
      this.hp = Math.max(1, stats.hp * 0.55);
      this.px = this.scale.width / 2;
      this.py = this.scale.height / 2;
      this.foes.forEach((foe) => { foe.x = this.scale.width * 0.75; foe.y = this.scale.height * 0.45; });
      addCoins(-Math.min(S.coins, 30 + S.wave * 2));
      this.message('Você foi derrubado. Recuou para o centro da arena.');
      this.cameras.main.shake(180, 0.006);
      persist();
    }
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 48) / 1000;
    this.elapsedMs += delta;
    if (activeMenu !== 'none') { this.drawArena(); return; }
    const keyboard = this.keys;
    let vx = this.move.x;
    let vy = this.move.y;
    if (keyboard) {
      vx += Number(keyboard.D.isDown || keyboard.RIGHT.isDown) - Number(keyboard.A.isDown || keyboard.LEFT.isDown);
      vy += Number(keyboard.S.isDown || keyboard.DOWN.isDown) - Number(keyboard.W.isDown || keyboard.UP.isDown);
    }
    const length = Math.hypot(vx, vy);
    if (length > 1) { vx /= length; vy /= length; }
    const speed = 205 + S.level * 0.06;
    this.px = Phaser.Math.Clamp(this.px + vx * speed * dt, 22, this.scale.width - 22);
    this.py = Phaser.Math.Clamp(this.py + vy * speed * dt, 60, this.scale.height - 22);
    this.updateHeroAnimation(vx, vy);

    const stats = this.stats();
    for (const foe of this.foes) {
      const dx = this.px - foe.x;
      const dy = this.py - foe.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const phase = foe.boss ? (foe.hp / foe.maxHp < 0.33 ? 2 : foe.hp / foe.maxHp < 0.66 ? 1 : 0) : 0;
      if (phase !== foe.phase) {
        foe.phase = phase;
        this.message(foe.boss ? ((BOSSES.find((entry) => entry.id === this.raidBossId) ?? this.getBossForWave()).phases[phase] ?? 'Fase final') : 'Criatura enfurecida');
        if (foe.boss) this.cameras.main.shake(220, 0.004 + phase * 0.002);
      }
      const foeSpeed = foe.boss ? 35 + phase * 13 : foe.elite ? 58 : 45 + Math.min(35, S.wave * 1.1);
      if (foe.telegraphUntil > this.elapsedMs) {
        // O chefe mantém seu padrão de ataque claramente sinalizado.
      } else if (distance > foe.size + 24) {
        foe.x += dx / distance * foeSpeed * dt;
        foe.y += dy / distance * foeSpeed * dt;
      }
      if (distance < foe.size + 20 && this.elapsedMs > foe.attackAt && !foe.boss) {
        this.playerDamage(foe.damage);
        foe.attackAt = this.elapsedMs + 1450;
      }
      if (foe.boss && this.elapsedMs > foe.attackAt && foe.telegraphUntil <= this.elapsedMs) {
        foe.targetX = this.px;
        foe.targetY = this.py;
        foe.telegraphUntil = this.elapsedMs + 900;
        foe.attackAt = this.elapsedMs + Math.max(2200, 3400 - foe.phase * 450);
      } else if (foe.boss && foe.telegraphUntil > 0 && this.elapsedMs >= foe.telegraphUntil) {
        const targetDistance = Math.hypot(this.px - foe.targetX, this.py - foe.targetY);
        let hit = false;
        if (foe.kind === 'crystal') {
          const dxTarget = Math.abs(this.px - foe.targetX);
          const dyTarget = Math.abs(this.py - foe.targetY);
          hit = (dxTarget < 34 && dyTarget < 180) || (dyTarget < 34 && dxTarget < 180);
        } else if (foe.kind === 'serpent') {
          hit = targetDistance > 54 && targetDistance < 148 + foe.phase * 18;
        } else if (foe.kind === 'queen') {
          const sx = foe.targetX - foe.x;
          const sy = foe.targetY - foe.y;
          const segmentLength = Math.max(1, Math.hypot(sx, sy));
          const px = this.px - foe.x;
          const py = this.py - foe.y;
          const projection = Phaser.Math.Clamp((px * sx + py * sy) / (segmentLength * segmentLength), 0, 1);
          hit = Math.hypot(this.px - (foe.x + sx * projection), this.py - (foe.y + sy * projection)) < 48 + foe.phase * 8;
        } else if (foe.kind === 'eclipse-lord') {
          hit = Math.hypot(this.px - foe.x, this.py - foe.y) < 190 + foe.phase * 24;
        } else {
          hit = targetDistance < 92 + foe.phase * 18;
        }
        if (hit) this.playerDamage(foe.damage * (1 + foe.phase * 0.24));
        foe.telegraphUntil = 0;
      }
    }

    const nearest = this.foes.slice().sort((a, b) => this.distance(a) - this.distance(b))[0];
    const weapon = byId(S.equipped.weapon ?? 'adaga') ?? WEAPONS[0];
    const weaponId = weapon.id;
    const isSpear = weaponId.includes('lanca') || weaponId.includes('arpoa');
    const isHeavy = weaponId.includes('martelo') || weaponId.includes('machado') || weaponId.includes('foice');
    const isStaff = weaponId.includes('cajado');
    const isTwin = weaponId.includes('laminas');
    const baseSpeed = Math.max(300, 790 - S.level * 0.7);
    const attackSpeed = baseSpeed * (isHeavy ? 1.42 : isTwin ? 0.7 : isStaff ? 1.12 : 1);
    const attackRange = isSpear ? 218 : isStaff ? 188 : isHeavy ? 112 : isTwin ? 91 : 116;
    if (nearest && this.distance(nearest) < attackRange && this.elapsedMs >= this.lastAttack) {
      this.lastAttack = this.elapsedMs + attackSpeed;
      this.attackAnimStartedAt = this.elapsedMs;
      this.attackAnimUntil = this.elapsedMs + (isHeavy ? 310 : isTwin ? 145 : 205);
      const baseDamage = stats.atk * (0.48 + tierOrder[weapon.tier] * 0.1);
      const attackDamage = baseDamage * (isHeavy ? 1.38 : isTwin ? 0.76 : isStaff ? 1.12 : 1);
      const angle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle);
      const attackTargets = this.foes.slice();

      if (isSpear) {
        // Lança: estocada longa e estreita que atravessa os inimigos alinhados.
        attackTargets.forEach((foe) => {
          const vx = foe.x - this.px;
          const vy = foe.y - this.py;
          const along = vx * dirX + vy * dirY;
          const across = Math.abs(vx * dirY - vy * dirX);
          if (along > 18 && along < attackRange + 24 && across < 24 + foe.size * 0.35) this.damageFoe(foe, attackDamage * (along > attackRange * 0.72 ? 0.82 : 1));
        });
        this.attackTrail = { x1: this.px, y1: this.py, x2: this.px + dirX * Math.min(attackRange, this.distance(nearest)), y2: this.py + dirY * Math.min(attackRange, this.distance(nearest)), color: weapon.color, until: this.elapsedMs + 240, width: 7, pattern: 'line' };
      } else if (isHeavy) {
        // Martelo, machado e foice: golpe lento, amplo e com impacto radial.
        attackTargets.forEach((foe) => { if (this.distance(foe) < 104 + foe.size && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(foe.y - this.py, foe.x - this.px) - angle)) < 1.75) this.damageFoe(foe, attackDamage); });
        this.attackTrail = { x1: this.px, y1: this.py, x2: nearest.x, y2: nearest.y, color: weapon.color, until: this.elapsedMs + 360, width: 12, pattern: 'slam' };
        this.effects.push({ x: nearest.x, y: nearest.y, radius: 98, color: weapon.color, until: this.elapsedMs + 430, type: 'ring' });
      } else if (isStaff) {
        // Cajado: projétil arcano de alcance maior e impacto concentrado.
        this.damageFoe(nearest, attackDamage * 1.18);
        this.attackTrail = { x1: this.px, y1: this.py, x2: nearest.x, y2: nearest.y, color: weapon.color, until: this.elapsedMs + 260, width: 6, pattern: 'bolt' };
        this.effects.push({ x: nearest.x, y: nearest.y, radius: 38, color: weapon.color, until: this.elapsedMs + 390, type: 'beam' });
      } else if (isTwin) {
        // Lâminas duplas: duas passadas rápidas, com alcance curto e boa cobertura lateral.
        attackTargets.forEach((foe) => {
          const offset = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(foe.y - this.py, foe.x - this.px) - angle));
          if (this.distance(foe) < 91 + foe.size && offset < 1.95) this.damageFoe(foe, attackDamage);
        });
        this.effects.push({ x: this.px + dirX * 28, y: this.py + dirY * 28, radius: 54, color: weapon.color, until: this.elapsedMs + 190, type: 'slash' });
        this.attackTrail = { x1: this.px, y1: this.py, x2: this.px + dirX * 55, y2: this.py + dirY * 55, color: weapon.color, until: this.elapsedMs + 190, width: 5, pattern: 'sweep' };
      } else {
        // Espadas e adagas: corte frontal equilibrado.
        attackTargets.forEach((foe) => {
          const distance = this.distance(foe);
          const offset = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(foe.y - this.py, foe.x - this.px) - angle));
          if (distance < 116 + foe.size && offset < 1.35) this.damageFoe(foe, attackDamage);
        });
        this.effects.push({ x: this.px + dirX * 35, y: this.py + dirY * 35, radius: 34, color: weapon.color, until: this.elapsedMs + 220, type: 'slash' });
      }
    }

    if (!this.foes.length && activeMenu === 'none' && !pendingRaid) {
      if (this.raidMode) {
        this.raidMode = false;
      } else {
        S.wave += 1;
        recordQuestEvent('waves', S.wave, S.selectedWorld);
        if (S.wave % 10 === 1) {
          addCoins(90 + S.wave * 4);
          gainXP(160 + S.wave * 8, (level, name) => this.message(name ? `NOVA FORMA • ${name}` : `NÍVEL ${level}`));
        }
        persist();
        this.spawnWave();
      }
    }
    this.drawArena();
    updateCombatHud(this, this.hp, stats.hp, this.foes);
  }

  private drawArena() {
    const g = this.graphics;
    this.playerOverlay?.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    const world = getWorld();
    g.clear();
    g.fillStyle(world.ground, 1).fillRect(0, 0, w, h);

    // Sombra, halo e aro de contraste deixam o herói identificável mesmo em cenários escuros.
    const ground = this.playerGround;
    if (ground) {
      const form = currentForm();
      const pulse = Math.sin(this.elapsedMs / 180) * 2;
      ground.clear();
      ground.fillStyle(0x080612, 0.72).fillEllipse(this.px, this.py + 22, 34, 12);
      ground.fillStyle(form.aura, 0.20).fillCircle(this.px, this.py + 2, 25 + pulse);
      ground.lineStyle(2, form.accent, 0.95).strokeCircle(this.px, this.py + 2, 20 + pulse * 0.45);
      ground.fillStyle(0xffe7a8, 0.95).fillRect(this.px - 2, this.py + 19, 4, 4);
    }
    g.fillStyle(world.tile, 0.34);
    for (let y = 26; y < h; y += 34) for (let x = 0; x < w; x += 34) {
      const v = ((x / 34 + y / 34 + S.selectedWorld) % 3);
      if (v === 0) g.fillRect(x + 2, y + 2, 3, 3);
      else if (v === 1) g.fillRect(x + 16, y + 14, 2, 2);
    }
    g.lineStyle(2, world.accent, 0.14).strokeCircle(w / 2, h / 2, Math.min(w, h) * 0.41);
    g.lineStyle(1, 0xffffff, 0.08).strokeCircle(w / 2, h / 2, Math.min(w, h) * 0.25);
    this.worldObjects.forEach((obj) => {
      const color = obj.type === 0 ? world.accent : obj.type === 1 ? 0x8d7b9c : obj.type === 2 ? 0x45675e : 0xb9a278;
      g.fillStyle(color, 0.32);
      if (obj.type === 0) { g.fillRect(obj.x, obj.y, 7, 13); g.fillRect(obj.x - 3, obj.y + 3, 13, 5); }
      else if (obj.type === 1) { g.fillRect(obj.x, obj.y, 10, 10); g.fillRect(obj.x + 2, obj.y - 4, 6, 4); }
      else { g.fillRect(obj.x, obj.y, 4, 4); }
    });

    this.foes.forEach((foe) => {
      if (foe.telegraphUntil > this.elapsedMs) {
        const pulse = 0.65 + Math.sin(this.elapsedMs / 90) * 0.15;
        const radius = 92 + foe.phase * 18;
        g.lineStyle(3, 0xff6b74, pulse);
        if (foe.kind === 'crystal') {
          g.strokeRect(foe.targetX - 34, foe.targetY - 180, 68, 360);
          g.strokeRect(foe.targetX - 180, foe.targetY - 34, 360, 68);
        } else if (foe.kind === 'serpent') {
          g.strokeCircle(foe.targetX, foe.targetY, 148 + foe.phase * 18);
          g.strokeCircle(foe.targetX, foe.targetY, 54);
        } else if (foe.kind === 'queen') {
          g.lineBetween(foe.x, foe.y, foe.targetX, foe.targetY);
          g.strokeCircle(foe.targetX, foe.targetY, 48 + foe.phase * 8);
        } else if (foe.kind === 'eclipse-lord') {
          g.strokeCircle(foe.x, foe.y, 190 + foe.phase * 24);
        } else {
          g.strokeCircle(foe.targetX, foe.targetY, radius);
          g.fillStyle(0xff394d, 0.12).fillCircle(foe.targetX, foe.targetY, radius);
        }
      }
      const r = foe.size;
      if (foe.boss) {
        g.fillStyle(foe.color, 0.25).fillCircle(foe.x, foe.y, r + 18);
        g.fillStyle(foe.color);
        if (foe.kind === 'serpent') {
          for (let segment = 4; segment >= 0; segment--) {
            g.fillRect(foe.x - r * 0.45 - segment * 10, foe.y + segment * 8 - r * 0.2, r * 0.78, r * 0.62);
          }
          g.fillRect(foe.x + r * 0.25, foe.y - r * 0.62, r * 0.95, r * 0.75);
        } else if (foe.kind === 'roots') {
          g.fillRect(foe.x - r * 0.55, foe.y - r * 0.55, r * 1.1, r * 1.25);
          g.fillRect(foe.x - r * 1.05, foe.y - r * 0.2, r * 0.55, r * 0.38);
          g.fillRect(foe.x + r * 0.5, foe.y - r * 0.2, r * 0.55, r * 0.38);
          g.fillTriangle(foe.x - r * 0.5, foe.y - r * 0.5, foe.x - r * 0.9, foe.y - r * 1.3, foe.x - r * 0.1, foe.y - r * 0.8);
          g.fillTriangle(foe.x + r * 0.5, foe.y - r * 0.5, foe.x + r * 0.9, foe.y - r * 1.3, foe.x + r * 0.1, foe.y - r * 0.8);
        } else if (foe.kind === 'crystal') {
          g.fillRect(foe.x - r * 0.62, foe.y - r * 0.75, r * 1.24, r * 1.5);
          g.fillRect(foe.x - r * 0.95, foe.y - r * 0.25, r * 0.42, r * 0.85);
          g.fillRect(foe.x + r * 0.53, foe.y - r * 0.25, r * 0.42, r * 0.85);
          g.fillTriangle(foe.x, foe.y - r * 1.35, foe.x - r * 0.3, foe.y - r * 0.55, foe.x + r * 0.3, foe.y - r * 0.55);
        } else if (foe.kind === 'queen') {
          g.fillRect(foe.x - r * 0.52, foe.y - r * 0.7, r * 1.04, r * 1.45);
          g.fillTriangle(foe.x - r * 0.6, foe.y - r * 0.65, foe.x - r * 0.8, foe.y - r * 1.25, foe.x - r * 0.2, foe.y - r * 0.85);
          g.fillTriangle(foe.x + r * 0.6, foe.y - r * 0.65, foe.x + r * 0.8, foe.y - r * 1.25, foe.x + r * 0.2, foe.y - r * 0.85);
          g.fillRect(foe.x - r * 0.9, foe.y + r * 0.62, r * 1.8, 7);
        } else {
          g.fillRect(foe.x - r * 0.65, foe.y - r * 0.7, r * 1.3, r * 1.5);
          g.fillTriangle(foe.x - r * 0.5, foe.y - r * 0.25, foe.x - r * 1.55, foe.y - r * 1.2, foe.x - r * 0.9, foe.y + r * 0.4);
          g.fillTriangle(foe.x + r * 0.5, foe.y - r * 0.25, foe.x + r * 1.55, foe.y - r * 1.2, foe.x + r * 0.9, foe.y + r * 0.4);
          g.fillRect(foe.x - r * 0.3, foe.y - r * 1.1, r * 0.6, r * 0.3);
        }
        g.fillStyle(foe.accent);
        g.fillRect(foe.x - r * 0.46, foe.y - r * 0.24, r * 0.25, r * 0.12);
        g.fillRect(foe.x + r * 0.2, foe.y - r * 0.24, r * 0.25, r * 0.12);
        g.fillStyle(foe.accent, 0.9).fillRect(foe.x - r * 0.9, foe.y + r * 0.68, r * 1.8, 5);
        g.lineStyle(3, foe.accent, 0.85).strokeCircle(foe.x, foe.y, r + 5 + Math.sin(this.elapsedMs / 170) * 2);
      } else {
        g.fillStyle(foe.color, 0.28).fillCircle(foe.x, foe.y, r + 6);
        g.fillStyle(foe.color);
        if (foe.kind.includes('crystal') || foe.kind === 'shardbeast') {
          g.fillTriangle(foe.x, foe.y - r * 1.2, foe.x - r * 0.95, foe.y + r * 0.5, foe.x + r * 0.95, foe.y + r * 0.5);
          g.fillTriangle(foe.x, foe.y + r * 0.95, foe.x - r * 0.48, foe.y - r * 0.1, foe.x + r * 0.48, foe.y - r * 0.1);
          g.fillStyle(0xe9fbff, 0.7).fillRect(foe.x - 2, foe.y - r * 0.45, 4, r * 0.9);
        } else if (foe.kind.includes('ember') || foe.kind.includes('fire') || foe.kind.includes('cinder')) {
          g.fillTriangle(foe.x, foe.y - r * 1.35, foe.x - r, foe.y + r * 0.65, foe.x + r, foe.y + r * 0.65);
          g.fillTriangle(foe.x, foe.y - r * 0.5, foe.x - r * 0.43, foe.y + r * 0.55, foe.x + r * 0.43, foe.y + r * 0.55);
          g.fillStyle(0xffe7a2, 0.9).fillRect(foe.x - r * 0.16, foe.y - r * 0.28, r * 0.32, r * 0.72);
        } else if (foe.kind.includes('void') || foe.kind.includes('eclipse') || foe.kind.includes('rift') || foe.kind.includes('star')) {
          g.fillRect(foe.x - r * 0.65, foe.y - r * 0.75, r * 1.3, r * 1.5);
          g.fillTriangle(foe.x - r * 0.65, foe.y - r * 0.55, foe.x - r * 1.25, foe.y - r * 1.15, foe.x - r * 0.15, foe.y - r * 0.9);
          g.fillTriangle(foe.x + r * 0.65, foe.y - r * 0.55, foe.x + r * 1.25, foe.y - r * 1.15, foe.x + r * 0.15, foe.y - r * 0.9);
          g.lineStyle(2, foe.accent, 0.85).strokeRect(foe.x - r * 0.75, foe.y - r * 0.85, r * 1.5, r * 1.7);
        } else if (foe.kind.includes('wisp')) {
          g.fillRect(foe.x - r * 0.45, foe.y - r * 0.7, r * 0.9, r * 1.4);
          g.fillTriangle(foe.x, foe.y - r * 1.15, foe.x - r * 0.5, foe.y - r * 0.2, foe.x + r * 0.5, foe.y - r * 0.2);
        } else if (foe.kind.includes('crawler')) {
          g.fillRect(foe.x - r, foe.y - r * 0.35, r * 2, r * 0.8);
          for (let leg = -1; leg <= 1; leg++) { g.fillRect(foe.x + leg * r * 0.55 - 2, foe.y + r * 0.3, 4, 7); }
        } else if (foe.kind.includes('shade')) {
          g.fillRect(foe.x - r * 0.45, foe.y - r * 0.8, r * 0.9, r * 1.5);
          g.fillTriangle(foe.x - r * 0.45, foe.y + r * 0.5, foe.x, foe.y + r * 1.1, foe.x + r * 0.45, foe.y + r * 0.5);
        } else {
          g.fillRect(foe.x - r * 0.75, foe.y - r * 0.65, r * 1.5, r * 1.35);
          g.fillRect(foe.x - r * 0.45, foe.y - r * 1.05, r * 0.45, r * 0.48);
          g.fillRect(foe.x + r * 0.05, foe.y - r * 1.05, r * 0.45, r * 0.48);
        }
        g.fillStyle(foe.accent).fillRect(foe.x - r * 0.45, foe.y - r * 0.25, 4, 4);
        g.fillRect(foe.x + r * 0.15, foe.y - r * 0.25, 4, 4);
        if (foe.elite) {
          g.lineStyle(2, 0xffdfa0, 0.9).strokeRect(foe.x - r - 4, foe.y - r - 4, r * 2 + 8, r * 2 + 8);
        }
      }
      const barW = foe.boss ? 82 : foe.elite ? 46 : 29;
      g.fillStyle(0x1a1022, 0.9).fillRect(foe.x - barW / 2, foe.y - r - 15, barW, 5);
      g.fillStyle(foe.boss ? 0xff6578 : 0xa8dfbd).fillRect(foe.x - barW / 2, foe.y - r - 15, barW * Math.max(0, foe.hp / foe.maxHp), 5);
    });

    const form = currentForm();
    const formIndex = FORMS.indexOf(form);
    const aura = 17 + Math.sin(this.elapsedMs / 150) * 2 + formIndex * 3;
    const weapon = byId(S.equipped.weapon ?? 'adaga') ?? WEAPONS[0];
    if (this.elapsedMs < this.shieldUntil) g.lineStyle(3, 0x9eeaff, 0.7).strokeCircle(this.px, this.py, 34 + Math.sin(this.elapsedMs / 80) * 3);
    if (formIndex > 0) {
      g.fillStyle(form.aura, 0.16 + formIndex * 0.025).fillCircle(this.px, this.py, aura + 17);
      g.lineStyle(2 + formIndex * 0.25, form.accent, 0.5).strokeCircle(this.px, this.py, aura + 8);
      if (formIndex >= 2) {
        g.fillStyle(form.aura, 0.78);
        g.fillTriangle(this.px - 8, this.py - 5, this.px - 35 - formIndex * 4, this.py - 23, this.px - 24, this.py + 15);
        g.fillTriangle(this.px + 8, this.py - 5, this.px + 35 + formIndex * 4, this.py - 23, this.px + 24, this.py + 15);
      }
      if (formIndex >= 3) {
        g.fillStyle(form.accent, 0.85).fillRect(this.px - 16, this.py - 22, 5, 11);
        g.fillRect(this.px + 11, this.py - 22, 5, 11);
        g.fillRect(this.px - 3, this.py - 27, 6, 9);
      }
      if (formIndex >= 4) {
        g.lineStyle(2, form.accent, 0.8).strokeCircle(this.px, this.py - 22, 15 + formIndex);
        g.fillStyle(form.aura, 0.72).fillRect(this.px - 25, this.py + 3, 8, 16);
        g.fillRect(this.px + 17, this.py + 3, 8, 16);
      }
      if (formIndex >= 5) {
        g.fillStyle(form.accent, 0.65).fillTriangle(this.px, this.py - 48, this.px - 25, this.py - 19, this.px + 25, this.py - 19);
        g.lineStyle(2, 0xfff4cf, 0.85).strokeCircle(this.px, this.py, 43 + Math.sin(this.elapsedMs / 110) * 3);
      }
    }
    const bob = Math.round(Math.sin(this.elapsedMs / 115) * (Math.hypot(this.move.x, this.move.y) > 0.08 ? 2 : 1));
    const swingProgress = Math.max(0, Math.min(1, (this.elapsedMs - this.attackAnimStartedAt) / Math.max(1, this.attackAnimUntil - this.attackAnimStartedAt)));
    const swing = this.elapsedMs < this.attackAnimUntil ? Math.sin(swingProgress * Math.PI) * 9 : 0;
    if (!this.playerSprite) {
      // Fallback procedural preservado para navegadores em que o asset não carregar.
      g.fillStyle(form.color).fillRect(this.px - 9 - formIndex, this.py - 12 + bob, 18 + formIndex * 2, 22 + formIndex * 2);
      g.fillStyle(form.accent).fillRect(this.px - 6, this.py - 17 - formIndex + bob, 12, 7);
      g.fillStyle(0x25203d).fillRect(this.px - 5, this.py - 7 + bob, 3, 3);
      g.fillRect(this.px + 2, this.py - 7 + bob, 3, 3);
      g.fillStyle(form.aura, 0.95).fillRect(this.px - 14, this.py + 8 + bob, 6, 6);
      g.fillRect(this.px + 8, this.py + 8 + bob, 6, 6);
    }
    // A arma fica numa camada superior ao sprite do herói.
    const pg = this.playerOverlay ?? g;
    pg.fillStyle(weapon.color, 1);
    if (weapon.id.includes('lanca') || weapon.id.includes('arpoa')) {
      pg.fillRect(this.px + 11 + swing, this.py - 23 + bob, 3, 43);
      pg.fillTriangle(this.px + 12 + swing, this.py - 31 + bob, this.px + 5 + swing, this.py - 19 + bob, this.px + 19 + swing, this.py - 19 + bob);
    } else if (weapon.id.includes('foice')) {
      pg.fillRect(this.px + 10 + swing, this.py - 18 + bob, 3, 38);
      pg.fillTriangle(this.px + 12 + swing, this.py - 18 + bob, this.px + 29 + swing, this.py - 29 + bob, this.px + 24 + swing, this.py - 9 + bob);
    } else if (weapon.id.includes('cajado')) {
      pg.fillRect(this.px + 12 + swing, this.py - 20 + bob, 3, 40);
      pg.fillRect(this.px + 9 + swing, this.py - 24 + bob, 9, 7);
    } else if (weapon.id.includes('laminas')) {
      pg.fillRect(this.px - 17 - swing, this.py - 16 + bob, 3, 23);
      pg.fillRect(this.px + 14 + swing, this.py - 16 + bob, 3, 23);
    } else {
      pg.fillRect(this.px + 11 + swing, this.py - 12 + bob, 4, 25);
      pg.fillRect(this.px + 7 + swing, this.py - 2 + bob, 12, 3);
    }

    this.effects = this.effects.filter((effect) => effect.until > this.elapsedMs);
    if (S.settings.effects) this.effects.forEach((effect) => {
      const progress = 1 - (effect.until - this.elapsedMs) / 700;
      if (effect.type === 'slash') {
        g.lineStyle(4, effect.color, Math.max(0, 1 - progress)).strokeCircle(effect.x, effect.y, effect.radius * progress + 8);
      } else if (effect.type === 'beam' || effect.type === 'chain') {
        g.lineStyle(effect.type === 'chain' ? 3 : 6, effect.color, Math.max(0, 1 - progress)).strokeCircle(effect.x, effect.y, effect.radius * (0.5 + progress));
      } else if (effect.type === 'crit') {
        g.fillStyle(effect.color, Math.max(0, 1 - progress)).fillRect(effect.x - 3, effect.y - 12, 6, 20);
      } else {
        g.lineStyle(4, effect.color, Math.max(0, 0.8 - progress)).strokeCircle(effect.x, effect.y, 15 + effect.radius * progress);
      }
    });

    if (this.attackTrail && this.attackTrail.until > this.elapsedMs) {
      const remaining = (this.attackTrail.until - this.elapsedMs) / (this.attackTrail.pattern === 'slam' ? 360 : this.attackTrail.pattern === 'sweep' ? 190 : 260);
      const alpha = Math.max(0, Math.min(1, remaining));
      if (this.attackTrail.pattern === 'slam') {
        g.lineStyle(this.attackTrail.width * alpha, this.attackTrail.color, alpha * 0.78).strokeCircle(this.attackTrail.x2, this.attackTrail.y2, 26 + (1 - alpha) * 76);
        g.fillStyle(this.attackTrail.color, alpha * 0.13).fillCircle(this.attackTrail.x2, this.attackTrail.y2, 20 + (1 - alpha) * 50);
      } else {
        g.lineStyle(this.attackTrail.width * alpha, this.attackTrail.color, alpha * 0.88).lineBetween(this.attackTrail.x1, this.attackTrail.y1, this.attackTrail.x2, this.attackTrail.y2);
        if (this.attackTrail.pattern === 'bolt') g.lineStyle(2, 0xffffff, alpha * 0.9).lineBetween(this.attackTrail.x1, this.attackTrail.y1, this.attackTrail.x2, this.attackTrail.y2);
        if (this.attackTrail.pattern === 'sweep') g.lineStyle(2, 0xffffff, alpha * 0.75).strokeCircle(this.attackTrail.x1, this.attackTrail.y1, 32 + (1 - alpha) * 32);
      }
    } else {
      this.attackTrail = null;
    }

    if (this.evolutionUntil > this.elapsedMs && S.settings.effects) {
      const duration = 4200;
      const progress = Math.max(0, Math.min(1, (this.elapsedMs - this.evolutionStartedAt) / duration));
      const pulse = Math.sin(progress * Math.PI);
      const formNow = currentForm();
      const radius = 32 + progress * 154;
      g.fillStyle(formNow.aura, pulse * 0.18).fillCircle(this.px, this.py, 24 + progress * 96);
      [0, 1, 2].forEach((ring) => {
        const ringProgress = Math.max(0, (progress * 1.35 + ring * 0.22) % 1);
        g.lineStyle(3 - ring * 0.55, ring % 2 ? formNow.accent : formNow.aura, pulse * 0.8).strokeCircle(this.px, this.py, 25 + ringProgress * radius);
      });
      for (let shard = 0; shard < 12; shard++) {
        const angle = (Math.PI * 2 * shard) / 12 + progress * Math.PI * 2;
        const distance = 30 + progress * 118;
        const sx = this.px + Math.cos(angle) * distance;
        const sy = this.py + Math.sin(angle) * distance;
        g.fillStyle(shard % 2 ? formNow.accent : 0xffffff, pulse * 0.95).fillRect(sx - 2, sy - 2, 4, 4);
      }
    }

    if (this.joystick) {
      g.lineStyle(2, 0xe6e0ff, 0.32).strokeCircle(this.joystick.x, this.joystick.y, 42);
      g.fillStyle(0xe6e0ff, 0.45).fillCircle(this.joystick.x + this.move.x * 27, this.joystick.y + this.move.y * 27, 14);
    }
    if (this.flashUntil > this.elapsedMs) {
      g.fillStyle(0x17132b, 0.58).fillRoundedRect(w * 0.18, 72, w * 0.64, 34, 8);
      g.lineStyle(1, 0xe7ca83, 0.7).strokeRoundedRect(w * 0.18, 72, w * 0.64, 34, 8);
      g.fillStyle(0xffe4a5, 1).fillRect(w * 0.2, 87, 3, 3);
      // Canvas text is intentionally omitted; the accessible DOM message is below.
    }
  }

  getMessage() { return this.flashUntil > this.elapsedMs ? this.flashMessage : ''; }
  getSkillCooldown(skillId: string) { return Math.max(0, (this.skillReady[skillId] ?? 0) - this.elapsedMs); }
  getWaveBoss() { return this.foes.find((foe) => foe.boss); }
}

type Foe = {
  x: number; y: number; hp: number; maxHp: number; size: number; boss: boolean; elite: boolean;
  kind: string; color: number; accent: number; name: string; damage: number; attackAt: number;
  telegraphUntil: number; targetX: number; targetY: number; phase: number;
};
type Fx = { x: number; y: number; radius: number; color: number; until: number; type: 'ring' | 'slash' | 'beam' | 'chain' | 'crit' };

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#17132b',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%', autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { pixelArt: true, antialias: false, roundPixels: true },
  scene: [VeilScene],
});
// O SceneManager do Phaser finaliza a inicialização de forma assíncrona.
// A referência segura é preenchida dentro de VeilScene.create().

function updateMetaHud() {
  const form = currentForm();
  const stats = totalStats();
  $('#meta-level').textContent = `NV. ${S.level}`;
  $('#meta-form').textContent = form.name;
  $('#meta-xp').textContent = S.level >= MAX_LEVEL ? 'NÍVEL MÁXIMO' : `${formatNumber(S.xp)} / ${formatNumber(xpNeed())} XP`;
  $('#meta-xp-fill').style.width = `${S.level >= MAX_LEVEL ? 100 : Math.min(100, S.xp / xpNeed() * 100)}%`;
  $('#meta-coins').textContent = formatNumber(S.coins);
  $('#meta-wave').textContent = `ONDA ${S.wave}`;
  $('#meta-world').textContent = getWorld().name;
  $('#meta-attack').textContent = formatNumber(stats.atk);
  $('#meta-hp-stat').textContent = formatNumber(stats.hp);
  $('#meta-friends').textContent = `+${Math.round(xpBonus() * 100)}% XP`;
  const slots = S.skillSlots.map((id) => SKILLS.find((skill) => skill.id === id)).filter((skill): skill is Skill => !!skill);
  document.querySelectorAll<HTMLButtonElement>('[data-skill-button]').forEach((button, index) => {
    const skill = slots[index];
    button.textContent = skill ? `${skill.name} · ${S.skills[skill.id] ?? 0}` : 'Vazio';
    button.dataset.skillId = skill?.id ?? '';
    button.disabled = !skill || (S.skills[skill.id] ?? 0) <= 0;
    button.style.setProperty('--skill-color', skill ? `#${skill.color.toString(16).padStart(6, '0')}` : '#5c5673');
  });
}
function updateCombatHud(scene: VeilScene, hp: number, maxHp: number, foes: Foe[]) {
  $('#combat-hp').textContent = `${Math.ceil(hp)} / ${formatNumber(maxHp)} HP`;
  $('#combat-hp-fill').style.width = `${Math.max(0, Math.min(100, hp / maxHp * 100))}%`;
  const boss = foes.find((foe) => foe.boss);
  const bossBar = $('#boss-bar');
  bossBar.hidden = !boss;
  if (boss) {
    $('#boss-name').textContent = boss.name;
    $('#boss-hp-fill').style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
    $('#boss-phase').textContent = `FASE ${boss.phase + 1}`;
  }
  const message = scene.getMessage();
  $('#combat-message').textContent = message;
  $('#combat-message').hidden = !message;
  document.querySelectorAll<HTMLButtonElement>('[data-skill-button]').forEach((button) => {
    const id = button.dataset.skillId;
    if (!id) return;
    const cooldown = scene.getSkillCooldown(id);
    const label = SKILLS.find((skill) => skill.id === id)?.name ?? '';
    button.title = cooldown > 0 ? `${label} • ${Math.ceil(cooldown / 1000)}s` : label;
    button.classList.toggle('cooldown', cooldown > 0);
  });
}

function closeMenu() {
  activeMenu = 'none';
  activeMenuView = 'none';
  $('#modal').hidden = true;
  $('#modal-content').innerHTML = '';
  document.body.classList.remove('menu-open');
}
function showMenu(title: string, subtitle: string, content: string, back = 'none') {
  activeMenu = back === 'none' ? 'menu' : back;
  $('#modal-title').textContent = title;
  $('#modal-subtitle').textContent = subtitle;
  $('#modal-content').innerHTML = content;
  $('#modal').hidden = false;
  document.body.classList.add('menu-open');
  $('#modal-content').scrollTop = 0;
}
function card(title: string, subtitle: string, body: string, actions = '') {
  return `<article class="game-card"><div class="card-head"><div><h3>${title}</h3><p>${subtitle}</p></div>${actions}</div>${body}</article>`;
}
function itemCard(item: Item) {
  const count = S.inventory[item.id] ?? 0;
  const equipped = Object.values(S.equipped).includes(item.id);
  const slotLabel = GEAR_SLOTS.find((entry) => entry.id === item.slot)?.label ?? item.slot;
  const rank = S.itemLevels[item.id] ?? 0;
  const stats = [item.atk ? `ATQ +${Math.round(item.atk * (1 + rank * 0.06))}` : '', item.def ? `DEF +${Math.round(item.def * (1 + rank * 0.06))}` : '', item.hp ? `HP +${Math.round(item.hp * (1 + rank * 0.06))}` : '', item.crit ? `CRIT +${item.crit}%` : ''].filter(Boolean).join(' · ');
  return `<div class="item-row"><div class="item-icon ${tierClass(item.tier)}" style="--item-color:#${item.color.toString(16).padStart(6, '0')}">${item.slot === 'weapon' ? '⚔' : item.relic ? '✦' : '◇'}</div><div class="item-info"><div class="item-title"><b>${item.name}</b><span class="tier ${tierClass(item.tier)}">${item.tier}</span></div><small>${slotLabel} · ${stats || item.description}</small><small>${item.description}</small></div><div class="item-actions"><b>×${count}</b><button class="mini-button" data-action="equip" data-id="${item.id}">${equipped ? 'Desequipar' : 'Equipar'}</button><button class="mini-button" data-action="upgrade-item" data-id="${item.id}" ${rank >= 10 ? 'disabled' : ''}>Melhorar R${rank} · ${formatNumber(110 * (rank + 1) * (tierOrder[item.tier] + 1))}</button><button class="mini-button ghost" data-action="sell" data-id="${item.id}" ${equipped && count <= 1 ? 'disabled' : ''}>Vender</button></div></div>`;
}
function renderInventory() {
  const owned = ITEMS.filter((item) => (S.inventory[item.id] ?? 0) > 0).sort((a, b) => tierOrder[b.tier] - tierOrder[a.tier]);
  const filtered = activeFilter === 'all' ? owned : owned.filter((item) => item.slot === activeFilter);
  const filters = `<div class="filter-row"><button data-action="filter" data-filter="all" class="${activeFilter === 'all' ? 'selected' : ''}">Todos</button>${GEAR_SLOTS.map((slot) => `<button data-action="filter" data-filter="${slot.id}" class="${activeFilter === slot.id ? 'selected' : ''}">${slot.label}</button>`).join('')}</div>`;
  const slots = `<div class="equipment-grid">${GEAR_SLOTS.map((slot) => {
    const item = byId(S.equipped[slot.id] ?? '');
    return `<div class="equip-slot"><small>${slot.label}</small><b>${item?.name ?? 'Vazio'}</b><span class="tier ${item ? tierClass(item.tier) : ''}">${item ? `Tier ${item.tier}` : 'Sem item'}</span></div>`;
  }).join('')}</div>`;
  const summary = card('Equipamento atual', 'Configure os oito espaços de equipamento.', slots);
  const list = card(`Inventário (${filtered.length})`, 'Itens encontrados durante ondas, chefes, raids e recrutamento.', `${filters}${filtered.length ? filtered.map(itemCard).join('') : '<div class="empty-state">Nenhum item nesta categoria ainda. Continue explorando para encontrar equipamentos.</div>'}`);
  showMenu('Inventário', 'Armas, armaduras e relíquias coletadas', summary + list);
}

function renderSkills() {
  const paths = [
    { id: 'flame', name: 'Chama', copy: 'Dano concentrado e explosões em área', color: '#ff9a61' },
    { id: 'storm', name: 'Tempestade', copy: 'Mobilidade, velocidade e descargas', color: '#80dfff' },
    { id: 'astral', name: 'Astral', copy: 'Defesa, controle e restauração', color: '#b99aff' },
  ] as const;
  const pathContent = paths.map((path) => card(path.name, path.copy, SKILLS.filter((skill) => skill.path === path.id).map((skill) => {
    const rank = S.skills[skill.id] ?? 0;
    const unlocked = S.level >= skill.unlock;
    return `<div class="skill-row"><div class="skill-orb" style="--orb:${path.color}">${skill.path === 'flame' ? '✹' : skill.path === 'storm' ? 'ϟ' : '✧'}</div><div class="item-info"><div class="item-title"><b>${skill.name}</b><span class="tier ${rank ? 'tier-a' : unlocked ? 'tier-b' : 'tier-c'}">${rank ? `R${rank}/${skill.maxRank}` : unlocked ? 'Disponível' : `Nv. ${skill.unlock}`}</span></div><small>${skill.description}</small><small>Dano base ${skill.damage.toFixed(1)}× · Recarga ${Math.round(skill.cooldown / 1000)}s</small></div><div class="item-actions"><button class="mini-button" data-action="skill-up" data-id="${skill.id}" ${!unlocked || rank >= skill.maxRank || S.skillPoints <= 0 ? 'disabled' : ''}>${rank ? 'Melhorar' : 'Desbloquear'} · 1 pt</button><button class="mini-button ghost" data-action="skill-slot" data-id="${skill.id}" ${rank === 0 ? 'disabled' : ''}>${S.skillSlots.includes(skill.id) ? 'Na barra' : 'Equipar'}</button></div></div>`;
  }).join(''))).join('');
  showMenu('Árvore de habilidades', `${S.skillPoints} ponto(s) disponíveis · 15 técnicas em 3 caminhos`, `<div class="notice"><b>Como funciona</b><span>Ganhe 1 ponto por nível. Desbloqueie e evolua habilidades. Equipe até quatro técnicas na barra de combate.</span></div>${pathContent}`);
}

function rewardTier(pity: number): Tier {
  if (pity >= 30) return 'S';
  const roll = Math.random() * 100;
  if (roll < RATES.S) return 'S';
  if (roll < RATES.S + RATES.A) return 'A';
  if (roll < RATES.S + RATES.A + RATES.B) return 'B';
  return 'C';
}
function recruit(kind: 'companions' | 'weapons') {
  const cost = kind === 'companions' ? 900 : 700;
  if (S.coins < cost) return { error: `Você precisa de ${cost} moedas para esta invocação.` };
  S.coins -= cost;
  const pity = S.pity[kind] + 1;
  const tier = rewardTier(pity);
  S.pity[kind] = tier === 'S' ? 0 : pity;
  if (kind === 'companions') {
    const pool = COMPANIONS.filter((companion) => companion.tier === tier);
    const companion = pool[Phaser.Math.Between(0, Math.max(0, pool.length - 1))] ?? COMPANIONS[0];
    S.companions[companion.id] = (S.companions[companion.id] ?? 0) + 1;
    pendingRecruit = { name: companion.name, tier, color: companion.color, bonus: companion.bonus };
    addHistory(`Recrutamento: ${companion.name} (${tier}).`);
  } else {
    const pool = WEAPONS.filter((item) => item.tier === tier && !item.bossOnly);
    const weapon = pool[Phaser.Math.Between(0, Math.max(0, pool.length - 1))] ?? WEAPONS[0];
    addItem(weapon.id);
    pendingRecruit = { name: weapon.name, tier, color: weapon.color, bonus: `ATQ +${weapon.atk ?? 0}` };
    addHistory(`Arma obtida: ${weapon.name} (${tier}).`);
  }
  persist();
  return { result: pendingRecruit };
}
function renderRecruitment(note = '') {
  const companionPool = COMPANIONS.map((companion) => `<div class="roster-chip"><span class="avatar-dot" style="--avatar:#${companion.color.toString(16).padStart(6, '0')}"></span><span><b>${companion.name}</b><small>${companion.tier} · ${companion.bonus}</small></span><strong>×${S.companions[companion.id] ?? 0}</strong></div>`).join('');
  const ownedWeapons = WEAPONS.filter((item) => (S.inventory[item.id] ?? 0) > 0).map((item) => `<span class="tag ${tierClass(item.tier)}">${item.name}</span>`).join(' ');
  const content = `<div class="notice"><b>Recrutamento sem compras reais</b><span>Use apenas moedas conquistadas jogando. As taxas ficam visíveis e cada banner possui garantia de raridade S após 30 tentativas.</span></div><div class="rate-grid"><span><b>S</b><strong>3%</strong></span><span><b>A</b><strong>12%</strong></span><span><b>B</b><strong>30%</strong></span><span><b>C</b><strong>55%</strong></span></div>${pendingRecruit ? `<div class="reveal-card"><div class="reveal-glyph" style="--reveal:#${pendingRecruit.color.toString(16).padStart(6, '0')}">✦</div><div><span class="tier ${tierClass(pendingRecruit.tier)}">${pendingRecruit.tier}</span><h2>${pendingRecruit.name}</h2><p>${pendingRecruit.bonus}</p></div></div>` : ''}${note ? `<div class="notice result-notice">${note}</div>` : ''}<div class="two-columns">${card('Ecos do Éter', 'Recrute companheiros para sua coleção.', `<p>Garantia S: ${30 - S.pity.companions} tentativa(s).</p><button class="primary-button" data-action="recruit" data-kind="companions">Recrutar · 900 moedas</button>`)}${card('Arsenal ancestral', 'Encontre armas C, B, A ou S.', `<p>Garantia S: ${30 - S.pity.weapons} tentativa(s).</p><button class="primary-button" data-action="recruit" data-kind="weapons">Invocar arma · 700 moedas</button>`)}</div>${card('Companheiros colecionados', `${Object.values(S.companions).reduce((sum, n) => sum + n, 0)} recrutamento(s) concluído(s). Bônus passivo de atributos: +${Math.round(companionAura() * 100)}%.`, `<div class="roster-list">${companionPool}</div><p class="muted-copy">Cada companheiro único concede 1% (C), 1,5% (B), 2% (A) ou 3% (S) de atributos. Duplicatas aumentam a coleção, mas não acumulam esse bônus.</p>`)}${card('Armas encontradas', 'Armas especiais de chefes não aparecem neste banner.', `<div class="tag-list">${ownedWeapons || '<small>Nenhuma arma extra encontrada ainda.</small>'}</div>`)}`;
  showMenu('Salão de recrutamento', `Moedas disponíveis: ${formatNumber(S.coins)}`, content);
}

function renderFriends() {
  const active = new Set(S.friends);
  const list = FRIEND_SUGGESTIONS.map((friend) => `<div class="friend-row"><span class="avatar-dot" style="--avatar:#${friend.color.toString(16).padStart(6, '0')}"></span><div class="item-info"><b>${friend.name} <span class="npc-tag">NPC local</span></b><small>Nível ${friend.level} · ${friend.title}</small></div>${active.has(friend.id) ? `<button class="mini-button ghost" data-action="friend-remove" data-id="${friend.id}">Remover</button>` : `<button class="mini-button" data-action="friend-add" data-id="${friend.id}" ${S.friends.length >= 10 ? 'disabled' : ''}>Adicionar</button>`}</div>`).join('');
  const content = `<div class="social-bonus"><strong>+${Math.round(xpBonus() * 100)}%</strong><span>Bônus atual de experiência</span><small>${S.friends.length} / 10 amizades ativas · cada amizade concede +5% XP</small><div class="xp-bonus-track"><i style="width:${S.friends.length * 10}%"></i></div></div>${card('Lista de amizades', 'Personagens NPC locais para testar o sistema offline.', list)}<div class="notice"><b>Modo offline</b><span>Estas amizades são personagens controlados pelo jogo. Nenhum jogador real está conectado. O sistema poderá ser ligado a contas online futuramente.</span></div>`;
  showMenu('Amizades', 'Rede social local e bônus de experiência', content);
}

function guildResearchCard(id: 'wisdom' | 'bulwark' | 'arsenal', title: string, description: string, icon: string) {
  const rank = S.guild.research[id];
  const cost = 100 + rank * 90;
  const labels = { wisdom: 'XP +1,5% por nível', bulwark: 'Vida e defesa +2% por nível', arsenal: 'Ataque +1,5% por nível' };
  return `<div class="research-row"><span class="research-icon">${icon}</span><div class="item-info"><b>${title}</b><small>${description}</small><small>${labels[id]}</small><div class="research-pips">${Array.from({ length: 5 }, (_, i) => `<i class="${i < rank ? 'filled' : ''}"></i>`).join('')}</div></div><div class="item-actions"><b>R${rank}/5</b><button class="mini-button" data-action="guild-research" data-id="${id}" ${rank >= 5 || S.guild.contribution < cost ? 'disabled' : ''}>Melhorar · ${cost}</button></div></div>`;
}

function renderGuilds() {
  syncGuildDailyLimit();
  const guild = GUILD_LIST.find((entry) => entry.id === S.guild.id);
  const guildCards = GUILD_LIST.map((entry) => `<div class="guild-row"><div class="guild-emblem">✥</div><div class="item-info"><b>${entry.name}</b><small>Guilda Nv. ${entry.level} · ${entry.members} membros NPC</small><small>${entry.motto}</small></div>${guild?.id === entry.id ? '<span class="tier tier-a">Sua guilda</span>' : `<button class="mini-button" data-action="guild-join" data-id="${entry.id}" ${guild ? 'disabled' : ''}>Entrar</button>`}</div>`).join('');
  const status = guild ? `<div class="guild-banner"><div class="guild-emblem large">✥</div><div><span>ORDEM DE EXPLORAÇÃO</span><h2>${guild.name}</h2><p>${guild.motto}</p></div><div class="guild-level"><b>NV ${guildLevel()}</b><small>${S.guild.guildXp % 500}/500 XP</small></div></div><div class="stats-strip"><span><b>${formatNumber(S.guild.contribution)}</b><small>Prestígio</small></span><span><b>${S.guild.guildXp}</b><small>XP da ordem</small></span><span><b>${guild.members}</b><small>Membros NPC</small></span><span><b>${S.guild.hallLevel}/5</b><small>Salão</small></span></div><div class="guild-actions"><button class="primary-button" data-action="guild-contribute" ${S.guild.donationsToday >= 3 ? 'disabled' : ''}>Doar 150 moedas · ${S.guild.donationsToday}/3 hoje</button><button class="mini-button" data-action="menu" data-id="missions" data-tab="guild">Quadro de missões</button><button class="mini-button ghost" data-action="guild-hall">Aprimorar salão · ${150 * S.guild.hallLevel} prestígio</button></div>${card('Pesquisa da guilda', 'Invista prestígio em benefícios permanentes para sua conta.', guildResearchCard('wisdom', 'Biblioteca Astral', 'Estudiosos decifram os registros do Éter.', '✧') + guildResearchCard('bulwark', 'Muralha dos Guardiões', 'As defesas do salão fortalecem sua resistência.', '⬡') + guildResearchCard('arsenal', 'Oficina do Éter', 'Artesãos aprimoram seus atributos.', '⚒'))}${card('Conselho da ordem', 'Companheiros locais que representam os membros da guilda.', `<div class="roster-list">${FRIEND_SUGGESTIONS.slice(0, 4).map((member) => `<div class="roster-chip"><span class="avatar-dot" style="--avatar:#${member.color.toString(16).padStart(6, '0')}"></span><span><b>${member.name} <span class="npc-tag">NPC</span></b><small>${member.title}</small></span><strong>Ativo</strong></div>`).join('')}</div>`)}<button class="mini-button ghost" data-action="guild-leave">Sair da guilda</button>` : '<div class="empty-state">Você ainda não faz parte de uma guilda. Escolha uma ordem para abrir seu salão e acessar pesquisas, missões coletivas e projetos de contribuição.</div>';
  showMenu('Guildas e ordens', 'Salão, pesquisas, contribuições e objetivos compartilhados', `${card('Meu salão', 'Sua progressão coletiva no modo offline.', status)}${card('Encontrar uma ordem', 'Os membros exibidos são NPCs locais; nenhum jogador real está conectado.', guildCards)}<div class="notice"><b>Modo offline transparente</b><span>Guildas, conselho e projetos são simulados neste lançamento. O sistema está preparado para receber multiplayer real no futuro, mas não finge conexões online.</span></div>`);
}

function upgradeGuildResearch(id: string) {
  if (!S.guild.id || !['wisdom', 'bulwark', 'arsenal'].includes(id)) return;
  const key = id as 'wisdom' | 'bulwark' | 'arsenal';
  const rank = S.guild.research[key];
  const cost = 100 + rank * 90;
  if (rank >= 5 || S.guild.contribution < cost) return;
  S.guild.contribution -= cost;
  S.guild.research[key] += 1;
  S.guild.guildXp += 55;
  addHistory(`Pesquisa da guilda aprimorada: ${key} R${rank + 1}.`);
  persist();
  renderGuilds();
}

function upgradeGuildHall() {
  if (!S.guild.id) return;
  const cost = 150 * S.guild.hallLevel;
  if (S.guild.hallLevel >= 5 || S.guild.contribution < cost) return;
  S.guild.contribution -= cost;
  S.guild.hallLevel += 1;
  S.guild.guildXp += 120;
  addHistory(`Salão da guilda elevado para o nível ${S.guild.hallLevel}.`);
  persist();
  renderGuilds();
}

function donateToGuild() {
  if (!S.guild.id) return;
  syncGuildDailyLimit();
  if (S.guild.donationsToday >= 3 || S.coins < 150) { renderGuilds(); return; }
  addCoins(-150);
  S.guild.donationsToday += 1;
  S.guild.contribution += 100;
  S.guild.guildXp += 45;
  recordQuestEvent('donations', 1);
  addHistory('Doou 150 moedas ao salão da guilda e recebeu 100 de prestígio.');
  persist();
  renderGuilds();
}

function renderRaids() {
  const raids = BOSSES.map((boss, index) => `<div class="raid-row"><div class="boss-portrait" style="--boss:#${boss.color.toString(16).padStart(6, '0')}">◆</div><div class="item-info"><b>${boss.name}</b><small>${boss.title} · ${boss.phases.length} fases</small><small>Conclusões: ${S.raidClears[boss.id] ?? 0} · Recompensa: ${boss.weaponId}</small></div><button class="mini-button" data-action="raid-start" data-id="${boss.id}">${index > 2 ? 'Desafio avançado' : 'Iniciar raid'}</button></div>`).join('');
  showMenu('Raids solo', 'Chefes especiais com várias fases e recompensa garantida', `<div class="notice"><b>Desafio individual</b><span>As raids são totalmente jogáveis offline. Derrote o chefe para receber a arma e relíquia garantidas e escolher um item adicional.</span></div>${card('Masmorras de incursão', 'Escolha seu chefe e prepare seus equipamentos.', raids)}<p class="muted-copy">Dica: fortaleça seus equipamentos e melhore habilidades antes de enfrentar os chefes de maior nível.</p>`);
}

function renderRaidResult() {
  if (!pendingRaid) { renderRaids(); return; }
  const boss = BOSSES.find((entry) => entry.id === pendingRaid?.bossId) ?? BOSSES[0];
  const options = pendingRaid.options.map((id) => byId(id)).filter((item): item is Item => !!item);
  showMenu('Raid concluída!', `${boss.name} foi derrotado. Escolha uma recompensa adicional.`, `<div class="raid-victory"><span>✦</span><h2>VITÓRIA</h2><p>${boss.title}</p></div><div class="reward-grid">${options.map((item) => `<button class="reward-choice" data-action="raid-claim" data-id="${item.id}"><span class="item-icon ${tierClass(item.tier)}">✧</span><b>${item.name}</b><small class="tier ${tierClass(item.tier)}">Tier ${item.tier}</small><small>${item.description}</small><strong>Escolher</strong></button>`).join('')}</div><div class="notice"><b>Recompensas garantidas já recebidas</b><span>Você também recebeu a arma especial e a relíquia principal do chefe.</span></div>`);
}

function renderProfile() {
  const form = currentForm();
  const stats = totalStats();
  const nextForm = FORMS.find((entry) => entry.level > S.level);
  const milestones = FORMS.map((entry, index) => `<div class="milestone ${S.level >= entry.level ? 'reached' : ''}"><span>${index === 0 ? 'I' : index}</span><div><b>${entry.name}</b><small>Nível ${entry.level}${S.level >= entry.level ? ' · desbloqueado' : ''}</small></div></div>`).join('');
  showMenu('Personagem', 'Atributos, forma atual e evolução', `<div class="profile-hero"><div class="character-sigil" style="--sigil:#${form.color.toString(16).padStart(6, '0')}">✦</div><div><span>NÍVEL ${S.level} / ${MAX_LEVEL}</span><h2>${form.name}</h2><p>${form.subtitle}</p></div></div><div class="stats-strip"><span><b>${formatNumber(stats.atk)}</b><small>Ataque</small></span><span><b>${formatNumber(stats.def)}</b><small>Defesa</small></span><span><b>${formatNumber(stats.hp)}</b><small>Vida</small></span><span><b>${stats.crit}%</b><small>Crítico</small></span></div>${card('Caminho de ascensão', 'Cinco transformações visuais nos níveis 60, 120, 180, 240 e 300.', `<div class="milestone-list">${milestones}</div>`)}<div class="notice"><b>Próxima transformação</b><span>${nextForm ? `${nextForm.name} no nível ${nextForm.level}. Faltam ${nextForm.level - S.level} níveis.` : 'Você alcançou a Forma Transcendente.'}</span></div>`);
}

function renderSettings() {
  showMenu('Configurações', 'Ajustes locais e segurança do progresso', `${card('Preferências', 'Ajuste efeitos e feedback visual.', `<div class="setting-row"><span>Efeitos visuais</span><button class="mini-button" data-action="setting" data-key="effects">${S.settings.effects ? 'Ativado' : 'Desativado'}</button></div><div class="setting-row"><span>Números de dano</span><button class="mini-button" data-action="setting" data-key="damageNumbers">${S.settings.damageNumbers ? 'Ativado' : 'Desativado'}</button></div><div class="setting-row"><span>Som</span><button class="mini-button" data-action="setting" data-key="sound">${S.settings.sound ? 'Ativado' : 'Desativado'}</button></div>`)}${card('Salvar e transferir', 'O progresso é salvo automaticamente neste dispositivo.', `<button class="mini-button" data-action="save-export">Exportar progresso</button><textarea id="save-code" class="save-code" placeholder="Cole aqui um código exportado para importar"></textarea><button class="mini-button" data-action="save-import">Importar progresso</button><p id="save-feedback" class="muted-copy"></p>`)}${card('Manutenção', 'Apagar o progresso local não pode ser desfeito.', `<button class="danger-button" data-action="reset-save">Apagar progresso e reiniciar</button>`)}`);
}

function renderJournal() {
  const history = S.history.length ? S.history.map((line) => `<div class="history-row">${line}</div>`).join('') : '<div class="empty-state">Nenhum registro ainda. Derrote criaturas, vença chefes e encontre equipamentos.</div>';
  showMenu('Crônicas', 'Registro da jornada através do Véu', `${card('Histórico de descobertas', 'Recompensas e eventos recentes.', history)}${card('Conquistas da jornada', 'Metas registradas localmente.', `<div class="stats-strip"><span><b>${S.kills}</b><small>Criaturas derrotadas</small></span><span><b>${S.raidClears && Object.values(S.raidClears).reduce((a, b) => a + b, 0) || 0}</b><small>Raids concluídas</small></span><span><b>${S.relics.length}</b><small>Relíquias</small></span><span><b>${S.wave}</b><small>Onda atual</small></span></div>`)}`);
}

function renderMissionItem(mission: MissionDefinition) {
  const progress = missionProgress(S.missions, mission);
  const complete = progress >= mission.target;
  const claimed = S.missions.claimed.includes(mission.id);
  const percent = Math.min(100, progress / mission.target * 100);
  const reward = `${formatNumber(mission.rewardCoins)} moedas · ${formatNumber(mission.rewardXp)} XP`;
  const button = claimed ? '<span class="mission-state claimed">Resgatada</span>' : complete ? `<button class="mini-button claim-button" data-action="mission-claim" data-id="${mission.id}">Resgatar</button>` : `<span class="mission-state">${progress}/${mission.target}</span>`;
  return `<article class="mission-card ${complete ? 'is-complete' : ''}"><div class="mission-card-top"><div><span class="mission-kicker">${mission.category === 'guild' ? 'ORDEM' : mission.category === 'world' ? 'EXPLORAÇÃO' : mission.category === 'story' ? 'CRÔNICA' : mission.category === 'weekly' ? 'SEMANAL' : 'DIÁRIA'}</span><h3>${mission.title}</h3></div>${button}</div><p>${mission.description}</p><div class="mission-progress"><i style="width:${percent}%"></i></div><div class="mission-footer"><span>${progress}/${mission.target}</span><span>✦ ${reward}</span></div></article>`;
}

function renderStoryChapters() {
  return STORY_CHAPTERS.map((chapter, index) => {
    const unlocked = chapterIsUnlocked(S.missions, index, S.level);
    const completed = chapterIsComplete(S.missions, chapter);
    const claimed = S.missions.chaptersClaimed.includes(chapter.id);
    const chapterMissions = chapter.missionIds.map((id) => MISSION_BY_ID.get(id)).filter((mission): mission is MissionDefinition => !!mission);
    const objectiveMarkup = chapterMissions.map(renderMissionItem).join('');
    const allProgress = chapterMissions.reduce((sum, mission) => sum + missionProgress(S.missions, mission), 0);
    const allTargets = chapterMissions.reduce((sum, mission) => sum + mission.target, 0);
    const close = claimed ? `<div class="chapter-resolution"><b>Crônica registrada</b><p>${chapter.closing}</p></div>` : completed ? `<div class="chapter-reward"><p>${chapter.closing}</p><button class="primary-button" data-action="story-claim" data-id="${chapter.id}">Concluir capítulo · ${formatNumber(chapter.rewardCoins)} moedas + ${formatNumber(chapter.rewardXp)} XP</button></div>` : '';
    return `<section class="story-chapter ${unlocked ? '' : 'locked'}"><header class="story-chapter-head"><div><span>${chapter.subtitle}</span><h3>${chapter.title}</h3></div><b>${claimed ? 'CONCLUÍDO' : unlocked ? `${allProgress}/${allTargets}` : 'BLOQUEADO'}</b></header>${unlocked ? `<p class="story-narrative">${chapter.narrative}</p><div class="story-objectives">${objectiveMarkup}</div>${close}` : '<p class="muted-copy">Conclua e registre o capítulo anterior para revelar esta parte da crônica.</p>'}</section>`;
  }).join('');
}

function renderMissions(tab: MissionCategory = activeMissionTab) {
  activeMissionTab = tab;
  refreshMissionPeriods(S.missions);
  const tabs: { id: MissionCategory; name: string; icon: string }[] = [
    { id: 'daily', name: 'Diárias', icon: '☀' }, { id: 'weekly', name: 'Semanais', icon: '◷' },
    { id: 'guild', name: 'Guilda', icon: '✥' }, { id: 'world', name: 'Mundo', icon: '◈' }, { id: 'story', name: 'História', icon: '▤' },
  ];
  const tabMarkup = tabs.map((entry) => `<button class="mission-tab ${tab === entry.id ? 'selected' : ''}" data-action="mission-tab" data-id="${entry.id}"><span>${entry.icon}</span>${entry.name}</button>`).join('');
  let content = '';
  if (tab === 'daily') content = `<div class="mission-section-head"><div><span>ROTINA DE EXPLORAÇÃO</span><h2>Ordens de hoje</h2></div><small>Renova à meia-noite local.</small></div>${DAILY_MISSIONS.map(renderMissionItem).join('')}`;
  else if (tab === 'weekly') content = `<div class="mission-section-head"><div><span>DESAFIOS DE LONGO PRAZO</span><h2>Provas da semana</h2></div><small>Renova toda segunda-feira.</small></div>${WEEKLY_MISSIONS.map(renderMissionItem).join('')}`;
  else if (tab === 'guild') content = S.guild.id ? `<div class="mission-section-head"><div><span>OBJETIVOS COLETIVOS</span><h2>Ordens da guilda</h2></div><small>Recompensas pessoais e prestígio.</small></div>${GUILD_MISSIONS.map(renderMissionItem).join('')}` : '<div class="empty-state">Entre em uma guilda para receber ordens coletivas. Os personagens exibidos são NPCs locais.</div><button class="primary-button" data-action="menu" data-id="guild">Encontrar uma guilda</button>';
  else if (tab === 'world') {
    const world = WORLDS[S.selectedWorld] ?? WORLDS[0];
    content = `<div class="mission-section-head"><div><span>REGIÃO ATUAL</span><h2>${world.name}</h2></div><small>Objetivos permanentes desta região.</small></div><div class="world-switch-row">${WORLDS.map((entry, index) => `<button class="world-switch ${S.selectedWorld === index ? 'selected' : ''}" data-action="world" data-index="${index}">${entry.name}</button>`).join('')}</div>${WORLD_MISSIONS.filter((mission) => mission.worldIndex === S.selectedWorld).map(renderMissionItem).join('')}`;
  } else content = `<div class="lore-banner"><span>CRÔNICAS DO ÉTER</span><h2>O destino está se partindo.</h2><p>Quatro regiões, quatro selos e uma verdade esquecida. Cada capítulo revela uma parte da origem do Véu.</p></div>${renderStoryChapters()}`;
  const intro = `<div class="mission-overview"><div><span>PROGRESSO DA JORNADA</span><b>${S.missions.chaptersClaimed.length}/4 capítulos</b></div><div class="overview-track"><i style="width:${S.missions.chaptersClaimed.length * 25}%"></i></div><small>Conclua objetivos e resgate as recompensas para avançar na história.</small></div>`;
  showMenu('Quadro de expedições', 'Ordens diárias, semanais, coletivas e crônicas do mundo', `${intro}<nav class="mission-tabs">${tabMarkup}</nav><div class="mission-tab-content">${content}</div>`);
}

function claimMission(id: string) {
  refreshMissionPeriods(S.missions);
  const mission = MISSION_BY_ID.get(id);
  if (!mission || S.missions.claimed.includes(id) || missionProgress(S.missions, mission) < mission.target) return;
  if (mission.category === 'guild' && !S.guild.id) return;
  S.missions.claimed.push(id);
  addCoins(mission.rewardCoins);
  gainXP(mission.rewardXp);
  if (mission.rewardGuildXp && S.guild.id) S.guild.guildXp += mission.rewardGuildXp;
  addHistory(`Missão concluída: ${mission.title}.`);
  persist();
  renderMissions(activeMissionTab);
}

function claimStoryChapter(id: string) {
  const index = STORY_CHAPTERS.findIndex((chapter) => chapter.id === id);
  const chapter = STORY_CHAPTERS[index];
  if (!chapter || !chapterIsUnlocked(S.missions, index, S.level) || !chapterIsComplete(S.missions, chapter) || S.missions.chaptersClaimed.includes(id)) return;
  S.missions.chaptersClaimed.push(id);
  addCoins(chapter.rewardCoins);
  gainXP(chapter.rewardXp);
  addHistory(`Capítulo concluído: ${chapter.title}.`);
  persist();
  renderMissions('story');
}

function renderCompanions() {
  const owned = COMPANIONS.filter((entry) => (S.companions[entry.id] ?? 0) > 0);
  const list = COMPANIONS.map((entry) => {
    const count = S.companions[entry.id] ?? 0;
    return `<div class="friend-row"><span class="avatar-dot" style="--avatar:#${entry.color.toString(16).padStart(6, '0')}"></span><div class="item-info"><div class="item-title"><b>${entry.name}</b><span class="tier ${tierClass(entry.tier)}">${entry.tier}</span></div><small>${entry.description}</small><small>Especialidade: ${entry.bonus}</small></div><strong>${count > 0 ? `×${count}` : 'Não encontrado'}</strong></div>`;
  }).join('');
  const content = `<div class="social-bonus"><strong>${owned.length}/${COMPANIONS.length}</strong><span>Companheiros descobertos</span><small>Bônus passivo atual de atributos: +${Math.round(companionAura() * 100)}%</small></div>${card('Arquivo de companheiros', 'Conheça os aliados que podem ser encontrados ao longo da jornada.', list)}<div class="notice"><b>Coleção e progressão</b><span>Companheiros únicos concedem bônus passivos. Duplicatas aumentam a quantidade registrada, sem acumular o bônus do mesmo aliado.</span></div>`;
  showMenu('Companheiros do Éter', 'Coleção, raridades e especialidades', content);
}


function cloudSyncKey() {
  const user = getOnlineUser();
  return user ? `veu-cloud-sync-v1:${user.id}` : null;
}

function queueCloudSave() {
  if (!cloudSyncActive || !getOnlineUser() || !isOnlineConfigured) return;
  if (cloudSaveTimer !== undefined) window.clearTimeout(cloudSaveTimer);
  cloudSaveTimer = window.setTimeout(async () => {
    try {
      await uploadCloudSave(exportSave(S), {
        level: S.level,
        wave: S.wave,
        selectedWorld: S.selectedWorld,
      });
      cloudSaveAvailable = true;
      onlineMessage = 'Progresso salvo na nuvem.';
      if (activeMenuView === 'account') renderAccount();
    } catch (error) {
      onlineMessage = error instanceof Error ? error.message : 'Não foi possível sincronizar o progresso.';
      if (activeMenuView === 'account') renderAccount();
    }
  }, 1400);
}

async function syncOnlineSession() {
  const user = getOnlineUser();
  if (!user) {
    onlineProfile = null;
    cloudSyncActive = false;
    cloudSaveAvailable = false;
    if (activeMenuView === 'account') renderAccount();
    return;
  }
  try {
    onlineProfile = await fetchOwnProfile();
    const cloud = await fetchCloudSave();
    cloudSaveAvailable = Boolean(cloud);
    const key = cloudSyncKey();
    const optedIn = key ? localStorage.getItem(key) === '1' : false;
    if (!cloud) {
      cloudSyncActive = optedIn;
      if (cloudSyncActive) queueCloudSave();
    } else if (optedIn) {
      const cloudAt = Date.parse(cloud.updated_at);
      const localAt = getSaveLastUpdated();
      if (!localAt || (Number.isFinite(cloudAt) && cloudAt > localAt + 5000)) {
        cloudSyncActive = false;
        onlineMessage = 'Há um progresso mais recente na nuvem. Escolha restaurá-lo ou enviar este aparelho.';
      } else {
        cloudSyncActive = true;
        queueCloudSave();
      }
    } else {
      cloudSyncActive = false;
      onlineMessage = 'Escolha qual progresso deseja manter antes de ativar a sincronização.';
    }
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Falha ao consultar a conta.';
  }
  if (activeMenuView === 'account') renderAccount();
}

async function activateCloudUpload() {
  if (onlineBusy) return;
  onlineBusy = true;
  onlineMessage = 'Enviando o progresso deste aparelho...';
  renderAccount();
  try {
    await uploadCloudSave(exportSave(S), {
      level: S.level,
      wave: S.wave,
      selectedWorld: S.selectedWorld,
    });
    const key = cloudSyncKey();
    if (key) localStorage.setItem(key, '1');
    cloudSaveAvailable = true;
    cloudSyncActive = true;
    onlineMessage = 'Progresso deste aparelho enviado. Sincronização automática ativada.';
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível enviar o progresso.';
  } finally {
    onlineBusy = false;
    renderAccount();
  }
}

async function activateCloudDownload() {
  if (onlineBusy) return;
  onlineBusy = true;
  onlineMessage = 'Lendo o progresso salvo na nuvem...';
  renderAccount();
  try {
    const cloud = await fetchCloudSave();
    if (!cloud) throw new Error('Não existe um progresso salvo na nuvem para esta conta.');
    const imported = importSave(cloud.save_code);
    Object.assign(S, imported);
    saveGame(S);
    const key = cloudSyncKey();
    if (key) localStorage.setItem(key, '1');
    cloudSaveAvailable = true;
    cloudSyncActive = true;
    onlineMessage = 'Progresso da nuvem restaurado neste aparelho.';
    updateMetaHud();
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível restaurar o progresso.';
  } finally {
    onlineBusy = false;
    renderAccount();
  }
}

async function submitOnlineAccount() {
  if (onlineBusy) return;
  const email = $<HTMLInputElement>('#account-email').value.trim().toLowerCase();
  const password = $<HTMLInputElement>('#account-password').value;
  const displayName = document.querySelector<HTMLInputElement>('#account-display-name')?.value.trim() ?? '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    onlineMessage = 'Informe um e-mail válido.';
    renderAccount();
    return;
  }
  if (password.length < 12) {
    onlineMessage = 'Use uma senha com pelo menos 12 caracteres.';
    renderAccount();
    return;
  }
  if (accountMode === 'signup' && (displayName.length < 3 || displayName.length > 24)) {
    onlineMessage = 'O nome de jogador deve ter entre 3 e 24 caracteres.';
    renderAccount();
    return;
  }
  onlineBusy = true;
  onlineMessage = accountMode === 'signup' ? 'Criando a conta...' : 'Entrando...';
  renderAccount();
  try {
    if (accountMode === 'signup') {
      const result = await signUpWithEmail(email, password, displayName);
      if (result.confirmationRequired) {
        onlineMessage = 'Conta criada. Confirme o endereço de e-mail pelo link enviado e depois entre aqui.';
      } else {
        await syncOnlineSession();
        onlineMessage = 'Conta criada e sessão iniciada.';
      }
    } else {
      await signInWithEmail(email, password);
      await syncOnlineSession();
      onlineMessage = 'Login realizado.';
    }
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível concluir a autenticação.';
  } finally {
    onlineBusy = false;
    renderAccount();
  }
}

async function logoutOnline() {
  if (onlineBusy) return;
  onlineBusy = true;
  try {
    await signOutOnline();
    onlineProfile = null;
    cloudSyncActive = false;
    cloudSaveAvailable = false;
    onlineMessage = 'Você saiu da conta. O progresso local permanece neste aparelho.';
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível sair da conta.';
  } finally {
    onlineBusy = false;
    renderAccount();
  }
}

async function saveOnlineProfileFromForm() {
  if (onlineBusy) return;
  const displayName = $<HTMLInputElement>('#account-display-name').value.trim();
  const leaderboardVisible = $<HTMLInputElement>('#account-ranking-visible').checked;
  if (displayName.length < 3 || displayName.length > 24) {
    onlineMessage = 'O nome de jogador deve ter entre 3 e 24 caracteres.';
    renderAccount();
    return;
  }
  onlineBusy = true;
  try {
    onlineProfile = await saveOwnProfile({ display_name: displayName, leaderboard_visible: leaderboardVisible });
    onlineMessage = 'Perfil atualizado. O ranking continua opcional.';
  } catch (error) {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível salvar o perfil.';
  } finally {
    onlineBusy = false;
    renderAccount();
  }
}

async function toggleOnlineRanking() {
  await saveOnlineProfileFromForm();
}

function renderAccount() {
  const user = getOnlineUser();
  if (!isOnlineConfigured) {
    showMenu('Conta global', 'Cadastro e sincronização ficam disponíveis após conectar o backend', `
      <div class="account-hero"><span>✧ IDENTIDADE DO VIAJANTE</span><h2>Uma conta para seus mundos.</h2><p>O jogo permanece offline até a conexão segura ser configurada. Depois, você poderá criar conta, manter seu progresso em vários aparelhos e escolher aparecer no ranking.</p></div>
      <div class="notice"><b>Backend ainda não conectado</b><span>Adicione <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> às variáveis de ambiente de build, usando as credenciais públicas de um projeto Supabase dedicado. Nunca use uma secret key ou service_role no app.</span></div>
      <div class="account-status"><b>Seu progresso local continua funcionando.</b><span>Nenhuma conta foi criada e nenhum dado foi enviado pela internet.</span></div>
    `);
    return;
  }
  if (!user) {
    const signup = accountMode === 'signup';
    showMenu('Conta global', 'Use uma conta para levar seu progresso entre dispositivos', `
      <div class="account-hero"><span>✧ IDENTIDADE DO VIAJANTE</span><h2>Seu mundo, em qualquer lugar.</h2><p>Cadastre-se com e-mail e senha. A confirmação é enviada pelo serviço de autenticação.</p></div>
      <div class="account-mode-tabs">
        <button class="mission-tab ${signup ? 'selected' : ''}" data-action="online-mode" data-id="signup">Criar conta</button>
        <button class="mission-tab ${!signup ? 'selected' : ''}" data-action="online-mode" data-id="signin">Entrar</button>
      </div>
      <div class="account-field"><label for="account-email">E-mail</label><input id="account-email" type="email" autocomplete="email" maxlength="254" placeholder="voce@exemplo.com"></div>
      ${signup ? `<div class="account-field"><label for="account-display-name">Nome de jogador</label><input id="account-display-name" type="text" autocomplete="nickname" minlength="3" maxlength="24" placeholder="Seu nome no jogo"></div>` : ''}
      <div class="account-field"><label for="account-password">Senha</label><input id="account-password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" minlength="12" maxlength="128" placeholder="Mínimo de 12 caracteres"></div>
      <button class="primary-button" data-action="account-submit" ${onlineBusy ? 'disabled' : ''}>${onlineBusy ? 'Aguarde...' : signup ? 'Criar conta e enviar confirmação' : 'Entrar na conta'}</button>
      <p class="muted-copy">Seu e-mail é privado. O nome de jogador é exibido publicamente somente se você ativar o ranking.</p>
      ${onlineMessage ? `<div class="notice account-status"><span>${escapeHtml(onlineMessage)}</span></div>` : ''}
    `);
    return;
  }
  const defaultName = typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : '';
  const displayName = onlineProfile?.display_name ?? defaultName;
  const ranking = onlineProfile?.leaderboard_visible ?? false;
  const syncStatus = cloudSyncActive ? 'Sincronização automática ativa.' :
    cloudSaveAvailable ? 'Existe um save na nuvem; escolha qual progresso manter.' :
    'Ainda não existe um save na nuvem para esta conta.';
  showMenu('Conta global', 'Perfil, privacidade e progresso entre dispositivos', `
    <div class="account-profile">
      <span class="account-avatar">✧</span>
      <div><b>${escapeHtml(displayName || 'Viajante')}</b><small class="private-email">E-mail privado: ${escapeHtml(user.email ?? 'não disponível')}</small></div>
    </div>
    <div class="account-field"><label for="account-display-name">Nome de jogador</label><input id="account-display-name" type="text" minlength="3" maxlength="24" value="${escapeHtml(displayName)}"></div>
    <label class="account-check-row"><input id="account-ranking-visible" type="checkbox" ${ranking ? 'checked' : ''}> <span><b>Participar do ranking global</b><small>Desativado por padrão. O ranking mostra apenas seu nome de jogador, nível, onda e mundo; nunca seu e-mail.</small></span></label>
    <button class="primary-button" data-action="account-profile-save" ${onlineBusy ? 'disabled' : ''}>Salvar perfil e privacidade</button>
    <div class="account-status"><b>Progresso na nuvem</b><span>${syncStatus}</span>${onlineMessage ? `<small>${escapeHtml(onlineMessage)}</small>` : ''}</div>
    <div class="account-actions">
      <button class="mini-button" data-action="cloud-upload" ${onlineBusy ? 'disabled' : ''}>Enviar progresso deste aparelho</button>
      <button class="mini-button ghost" data-action="cloud-download" ${onlineBusy || !cloudSaveAvailable ? 'disabled' : ''}>Restaurar progresso da nuvem</button>
    </div>
    <p class="muted-copy">Se houver saves diferentes, escolha qual manter antes de ativar a sincronização. Ao sair, o save local permanece neste aparelho.</p>
    <button class="mini-button ghost" data-action="account-signout" ${onlineBusy ? 'disabled' : ''}>Sair da conta</button>
  `);
}

async function renderLeaderboard() {
  if (!isOnlineConfigured) {
    showMenu('Ranking global', 'Classificação casual e participação opcional', '<div class="empty-state">O ranking ainda não está conectado. A participação será opcional; nenhum perfil será listado antes da configuração.</div>');
    return;
  }
  showMenu('Ranking global', 'Os jogadores aparecem somente se ativarem a opção no próprio perfil', '<div class="empty-state">Carregando ranking...</div>');
  try {
    const rows = await fetchGlobalLeaderboard();
    const body = rows.length ? rows.map((row, index) => `
      <div class="leaderboard-row"><b>${index + 1}</b><span>${escapeHtml(row.display_name)}</span><strong>NV ${row.level}</strong><small>Onda ${row.wave}</small></div>
    `).join('') : '<div class="empty-state">Ainda não há jogadores no ranking público. A participação é opcional.</div>';
    if (activeMenuView === 'leaderboard') showMenu('Ranking global', 'Nomes e progressos de quem optou por participar', `<div class="leaderboard-table">${body}</div><p class="muted-copy">Classificação casual baseada no progresso reportado pelo cliente; não é um ranking competitivo com anti-cheat.</p><button class="mini-button ghost" data-action="leaderboard-refresh">Atualizar</button>`);
  } catch (error) {
    showMenu('Ranking global', 'Não foi possível carregar a classificação', `<div class="notice"><span>${escapeHtml(error instanceof Error ? error.message : 'Erro de conexão.')}</span></div><button class="mini-button" data-action="leaderboard-refresh">Tentar novamente</button>`);
  }
}

function renderMore() {
  const links = [
    { id: 'inv', icon: '⚒', name: 'Inventário', copy: 'Coleção e equipamentos' },
    { id: 'skill', icon: 'ϟ', name: 'Habilidades', copy: 'Trilhas Chama, Tempestade e Astral' },
    { id: 'companions', icon: '✧', name: 'Companheiros', copy: 'Coleção, raridades e especialidades' },
    { id: 'friends', icon: '♧', name: 'Amigos NPC', copy: 'Personagens locais e bônus de XP' },
    { id: 'raid', icon: '◆', name: 'Raids solo', copy: 'Chefes e desafios individuais' },
    { id: 'journal', icon: '▤', name: 'Crônicas', copy: 'Histórico e conquistas' },
    { id: 'account', icon: '◎', name: 'Conta global', copy: 'Cadastro, perfil e sincronização' },
    { id: 'leaderboard', icon: '♜', name: 'Ranking global', copy: 'Participação pública opcional' },
    { id: 'settings', icon: '⚙', name: 'Ajustes', copy: 'Preferências e salvamento' },
  ];
  showMenu('Mais sistemas', 'Acesse os demais recursos da jornada', `<div class="portal-grid">${links.map((entry) => `<button class="portal-link" data-action="menu" data-id="${entry.id}"><span>${entry.icon}</span><b>${entry.name}</b><small>${entry.copy}</small><strong>Abrir →</strong></button>`).join('')}</div>`);
}

function renderWorlds() {
  const options = WORLDS.map((world, index) => `<button class="world-card ${S.selectedWorld === index ? 'active' : ''}" data-action="world" data-index="${index}" style="--world:#${world.accent.toString(16).padStart(6, '0')}"><span>0${index + 1}</span><b>${world.name}</b><small>${world.subtitle}</small><strong>${S.selectedWorld === index ? 'Selecionado' : 'Explorar'}</strong></button>`).join('');
  showMenu('Mundos', 'Escolha a atmosfera da próxima arena', `<div class="world-grid">${options}</div><p class="muted-copy">A troca de mundo altera a paleta, a ambientação e a aparência dos encontros. A progressão de ondas continua.</p>`);
}

function openMenu(view: string) {
  activeMenuView = view;
  activeFilter = 'all';
  if (view === 'inv') renderInventory();
  else if (view === 'skill') renderSkills();
  else if (view === 'gacha') renderRecruitment();
  else if (view === 'friends') renderFriends();
  else if (view === 'companions') renderCompanions();
  else if (view === 'guild') renderGuilds();
  else if (view === 'missions') renderMissions(activeMissionTab);
  else if (view === 'more') renderMore();
  else if (view === 'account') renderAccount();
  else if (view === 'leaderboard') void renderLeaderboard();
  else if (view === 'raid') renderRaids();
  else if (view === 'raid-result') renderRaidResult();
  else if (view === 'profile') renderProfile();
  else if (view === 'settings') renderSettings();
  else if (view === 'journal') renderJournal();
  else if (view === 'worlds') renderWorlds();
}

function addFriend(id: string) {
  if (!FRIEND_SUGGESTIONS.some((friend) => friend.id === id)) return;
  if (S.friends.includes(id)) return;
  if (S.friends.length >= 10) return;
  S.friends.push(id);
  addHistory(`Amizade adicionada: ${FRIEND_SUGGESTIONS.find((friend) => friend.id === id)?.name ?? 'NPC'}.`);
  persist();
}
function equipItem(id: string) {
  const item = byId(id);
  if (!item || (S.inventory[id] ?? 0) <= 0) return;
  S.equipped[item.slot] = S.equipped[item.slot] === id ? null : id;
  persist();
}
function sellItem(id: string) {
  const item = byId(id);
  if (!item || (S.inventory[id] ?? 0) <= 0 || (Object.values(S.equipped).includes(id) && (S.inventory[id] ?? 0) <= 1)) return;
  S.inventory[id] -= 1;
  if (S.inventory[id] <= 0) delete S.inventory[id];
  addCoins(({ C: 25, B: 60, A: 145, S: 320 })[item.tier]);
  addHistory(`Vendeu ${item.name}.`);
  persist();
}
function upgradeSkill(id: string) {
  const skill = SKILLS.find((entry) => entry.id === id);
  if (!skill || S.level < skill.unlock || S.skillPoints <= 0) return;
  const rank = S.skills[id] ?? 0;
  if (rank >= skill.maxRank) return;
  S.skills[id] = rank + 1;
  S.skillPoints -= 1;
  addHistory(`${skill.name} evoluiu para o nível ${rank + 1}.`);
  persist();
}
function assignSkill(id: string) {
  if ((S.skills[id] ?? 0) <= 0) return;
  if (S.skillSlots.includes(id)) return;
  S.skillSlots[currentSkillSelection % 4] = id;
  currentSkillSelection = (currentSkillSelection + 1) % 4;
  persist();
}

// Delegação única de eventos: os controles continuam funcionando após renderizar os menus.
document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLButtonElement>('button');
  if (!button || button.disabled) return;
  const { action, id, kind, filter, index, key, tab } = button.dataset;
  if (button.dataset.skillButton !== undefined || button.hasAttribute('data-skill-button')) {
    const skillId = button.dataset.skillId;
    if (skillId) activeScene?.castSkill(skillId);
    return;
  }
  if (!action) return;
  if (action === 'menu-close') closeMenu();
  else if (action === 'menu') { if (tab) activeMissionTab = tab as MissionCategory; openMenu(id ?? 'profile'); }
  else if (action === 'online-mode' && id) { accountMode = id as 'signup' | 'signin'; onlineMessage = ''; renderAccount(); }
  else if (action === 'account-submit') { void submitOnlineAccount(); }
  else if (action === 'account-signout') { void logoutOnline(); }
  else if (action === 'account-profile-save') { void saveOnlineProfileFromForm(); }
  else if (action === 'cloud-upload') { void activateCloudUpload(); }
  else if (action === 'cloud-download') { void activateCloudDownload(); }
  else if (action === 'leaderboard-refresh') { void renderLeaderboard(); }
  else if (action === 'equip' && id) { equipItem(id); renderInventory(); }
  else if (action === 'upgrade-item' && id) {
    const item = byId(id);
    if (item) {
      const rank = S.itemLevels[id] ?? 0;
      const cost = 110 * (rank + 1) * (tierOrder[item.tier] + 1);
      if (rank < 10 && S.coins >= cost) { addCoins(-cost); S.itemLevels[id] = rank + 1; addHistory(`${item.name} melhorado para R${rank + 1}.`); persist(); }
      else if (S.coins < cost) { $('#modal-subtitle').textContent = `Moedas insuficientes. São necessárias ${formatNumber(cost)} moedas.`; }
    }
    renderInventory();
  }
  else if (action === 'sell' && id) { sellItem(id); renderInventory(); }
  else if (action === 'filter' && filter) { activeFilter = filter as 'all' | Slot; renderInventory(); }
  else if (action === 'skill-up' && id) { upgradeSkill(id); renderSkills(); }
  else if (action === 'skill-slot' && id) { assignSkill(id); renderSkills(); }
  else if (action === 'recruit' && kind) {
    const result = recruit(kind as 'companions' | 'weapons');
    renderRecruitment(result.error ?? `Novo item: ${result.result?.name ?? 'recompensa'}!`);
  }
  else if (action === 'friend-add' && id) { addFriend(id); renderFriends(); }
  else if (action === 'friend-remove' && id) { S.friends = S.friends.filter((friend) => friend !== id); persist(); renderFriends(); }
  else if (action === 'guild-join' && id && !S.guild.id) {
    S.guild.id = id; S.guild.guildXp += 12; addHistory(`Entrou para ${GUILD_LIST.find((guild) => guild.id === id)?.name ?? 'uma guilda'}.`); persist(); renderGuilds();
  }
  else if (action === 'guild-contribute') { donateToGuild(); }
  else if (action === 'guild-research' && id) { upgradeGuildResearch(id); }
  else if (action === 'guild-hall') { upgradeGuildHall(); }
  else if (action === 'guild-leave') {
    if (window.confirm('Sair desta guilda? Seu prestígio e suas pesquisas serão preservados.')) { S.guild.id = null; persist(); renderGuilds(); }
  }
  else if (action === 'mission-tab' && id) { renderMissions(id as MissionCategory); }
  else if (action === 'mission-claim' && id) { claimMission(id); }
  else if (action === 'story-claim' && id) { claimStoryChapter(id); }
  else if (action === 'prologue-start') { closeMenu(); renderMissions('story'); }
  else if (action === 'raid-start' && id) { activeScene?.startRaid(id); }
  else if (action === 'raid-claim' && id) { addItem(id); addHistory(`Recompensa adicional da raid: ${byId(id)?.name ?? id}.`); pendingRaid = null; S.pendingRaid = null; persist(); closeMenu(); }
  else if (action === 'setting' && key) { const setting = key as keyof SaveData['settings']; S.settings[setting] = !S.settings[setting]; persist(); renderSettings(); }
  else if (action === 'save-export') {
    $<HTMLTextAreaElement>('#save-code').value = exportSave(S);
    $('#save-feedback').textContent = 'Código de progresso gerado. Copie e guarde em local seguro.';
  }
  else if (action === 'save-import') {
    try {
      const imported = importSave($<HTMLTextAreaElement>('#save-code').value);
      Object.assign(S, imported);
      persist();
      $('#save-feedback').textContent = 'Progresso importado. Atualize a página para recarregar todos os dados.';
    } catch (error) {
      $('#save-feedback').textContent = error instanceof Error ? error.message : 'Não foi possível importar este progresso.';
    }
  }
  else if (action === 'reset-save') {
    if (window.confirm('Apagar permanentemente o progresso salvo neste dispositivo?')) {
      const fresh = createFreshSave();
      Object.assign(S, fresh);
      persist();
      closeMenu();
      window.location.reload();
    }
  }
  else if (action === 'world' && index !== undefined) {
    S.selectedWorld = Math.max(0, Math.min(WORLDS.length - 1, Number(index)));
    persist();
    renderWorlds();
  }
});

$('#modal-close').addEventListener('click', closeMenu);
$('#modal-backdrop').addEventListener('click', (event) => { if (event.target === $('#modal-backdrop')) closeMenu(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
window.addEventListener('beforeunload', persist);

// Primeira entrada, sem depender de rede ou conta externa.
if (isOnlineConfigured) {
  window.addEventListener('veu-online-auth-change', () => { void syncOnlineSession(); });
  void initializeOnline().then(() => syncOnlineSession()).catch((error) => {
    onlineMessage = error instanceof Error ? error.message : 'Não foi possível iniciar a sessão online.';
  });
}
refreshMissionPeriods(S.missions);
recordQuestEvent('waves', S.wave, S.selectedWorld);
updateMetaHud();
window.setTimeout(() => {
  const tutorialSeen = localStorage.getItem('veu-tutorial-v1');
  if (pendingRaid) {
    openMenu('raid-result');
  } else if (!tutorialSeen) {
    localStorage.setItem('veu-tutorial-v1', '1');
    showMenu('Prólogo: O Chamado do Véu', 'Crônicas do Éter · Capítulo I', `<div class="intro-panel"><div class="intro-symbol">✦</div><span class="story-kicker">UMA CRÔNICA ORIGINAL</span><h2>Quando as estrelas silenciaram</h2><p>Há muito tempo, quatro selos mantinham o mundo unido. Quando o primeiro se partiu, uma luz atravessou a Floresta das Almas e despertou criaturas que dormiam sob as raízes.</p><p>Você é um viajante marcado por uma centelha do Éter. Lira, exploradora da floresta, acredita que essa centelha é a única capaz de seguir os rastros dos antigos Vigias e descobrir por que o mundo está se desfazendo.</p><div class="tutorial-steps"><span><b>Explore</b> Cada região guarda fragmentos de uma história maior.</span><span><b>Progrida</b> Ondas e missões desbloqueiam novas etapas.</span><span><b>Reúna-se</b> Guildas e NPCs oferecem objetivos coletivos no modo offline.</span><span><b>Ascenda</b> Sua jornada evolui até o nível 300.</span></div><button class="primary-button" data-action="prologue-start">Iniciar Capítulo I · Ver missões</button></div>`);
  }
}, 450);
