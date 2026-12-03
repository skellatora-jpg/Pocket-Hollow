// Aetherfall: Shattered Meridian — shared types (single source of truth)
export type FactionId = 'vanguard' | 'shrine' | 'syndicate'
export type BiomeId = 'sakura' | 'wastes' | 'ruins' | 'caldera'
export type Difficulty = 'easy' | 'normal' | 'hard'
export type GameMode = 'campaign' | 'skirmish' | 'survival'
export type TechTier = 1 | 2 | 3

export interface Cost { aetherium: number; timber: number }
export const FREE: Cost = { aetherium: 0, timber: 0 }
export function cost(a: number, t: number): Cost { return { aetherium: a, timber: t } }

export interface UnitDef {
  id: string; name: string; kind: 'worker' | 'infantry' | 'ranged' | 'cavalry' | 'siege' | 'support' | 'hero';
  cost: Cost; buildTime: number; hp: number; damage: number; range: number; speed: number;
  sight: number; supply: number; desc: string; tier: TechTier; hotkey: string;
}
export interface BuildingDef {
  id: string; name: string; kind: 'hq' | 'supply' | 'barracks' | 'factory' | 'turret' | 'upgrade' | 'special';
  cost: Cost; buildTime: number; hp: number; footprint: number; desc: string; tier: TechTier; hotkey: string;
  supplyProvided?: number; trains?: string[];
}
export interface ResearchDef { id: string; name: string; cost: Cost; desc: string; tier: TechTier; effect: string }
export interface HeroAbility { id: string; name: string; key: string; cooldown: number; manaCost: number; desc: string; radius: number }
export interface HeroDef { id: string; name: string; title: string; abilities: HeroAbility[]; color: string; voice: string[] }
export interface FactionDef {
  id: FactionId; name: string; subtitle: string; color: number; colorCss: string; accent: string;
  playstyle: string; hero: HeroDef; units: UnitDef[]; buildings: BuildingDef[]; researches: ResearchDef[];
}
export interface Vec2 { x: number; z: number }
export interface Resources { aetherium: number; timber: number; supplyUsed: number; supplyMax: number }
export interface Objective { id: string; text: string; target: number; progress: number; done: boolean; hidden?: boolean }
export interface MissionDef {
  id: number; name: string; faction: FactionId; biome: BiomeId; briefing: string;
  dialogue: { speaker: string; color: string; text: string }[];
  objectives: { id: string; text: string; target: number }[];
  duration?: number; // seconds, for timed missions
  stormCount?: number; sanctums?: number;
}
export interface SkirmishConfig {
  faction: FactionId; enemyFaction: FactionId; biome: BiomeId; difficulty: Difficulty;
  teams: '1v1' | '2v2' | 'ffa'; startRes: 'standard' | 'high' | 'deathmatch'; sandbox: boolean;
}
export interface Augment { id: string; name: string; desc: string; apply: string }
export interface MatchStats {
  trained: number; killed: number; lost: number; razed: number;
  harvested: number; peakArmy: number; startTime: number;
}
export interface GameConfig {
  mode: GameMode; faction: FactionId; biome: BiomeId; difficulty: Difficulty;
  mission?: MissionDef; skirmish?: SkirmishConfig; seed?: number;
}
export type EntityKind = 'unit' | 'building' | 'node' | 'sanctum'
export interface Entity {
  id: number; kind: EntityKind; defId: string; faction: FactionId | 'neutral';
  x: number; z: number; hp: number; maxHp: number; tier: TechTier;
  // unit state
  state?: 'idle' | 'move' | 'gather' | 'return' | 'attack' | 'build' | 'cast' | 'dead';
  targetX?: number; targetZ?: number; targetId?: number; gatherNode?: number;
  carry?: number; carryType?: 'aetherium' | 'timber'; path?: Vec2[]; pathIdx?: number;
  cooldown?: number; level?: number; xp?: number; mana?: number; maxMana?: number;
  heroId?: string; attackCd?: number; buildProgress?: number; buildTotal?: number;
  queue?: string[]; queueTime?: number; rallyX?: number; rallyZ?: number;
  gatherTimer?: number; facing?: number; walkPhase?: number; flash?: number;
  isHero?: boolean; name?: string; kills?: number; selected?: boolean;
  nodeType?: 'crystal' | 'tree' | 'wreck'; amount?: number; relic?: boolean;
  stormBoost?: boolean;
}
