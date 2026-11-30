export type ProjectilePrefabType = 'Projectile' | 'Spread' | 'Beam' | 'Field' | 'Orbit';

export type BuyMultiplier = 1 | 10 | 100 | 'MAX';

export type BottomTabId = 'stats' | 'weapons' | 'maps' | 'codex' | 'shop';

export type StatId =
  | 'autoFire'
  | 'turnSpeed'
  | 'critChance'
  | 'maxHp'
  | 'lootResist'
  | 'offlineMags';

export type EnemyVariant = 'normal' | 'scout' | 'heavy' | 'golden' | 'thief';

export type MasteryBonusType =
  | 'critChance'
  | 'knockbackMult'
  | 'critDamage'
  | 'atkMult'
  | 'lootResist'
  | 'goldMult'
  | 'turnSpeedMult'
  | 'offlineMags';

export interface MasteryBonus {
  type: MasteryBonusType;
  value: number;
  label: string;
}

export interface MasteryTotals {
  critChance: number;
  knockbackMult: number;
  critDamage: number;
  atkMult: number;
  lootResist: number;
  goldMult: number;
  turnSpeedMult: number;
  offlineMags: number;
  unlockedCount: number;
}

export interface WeaponData {
  id: string;
  tier: number;
  era: 1 | 2;
  name: string;
  codexNote: string;
  traitLabel: string;
  unlockCost: number;
  upgradeBaseCost: number;
  baseAtk: number;
  offlineBatchShots: number; // Base shots per offline supply cycle
  projectileType: ProjectilePrefabType;
  projectileSpeed: number; // px/sec
  projectileRadius: number;
  burstCount?: number;
  knockback?: number; // px pushback
  critChanceBonus?: number;
  critMultiplier?: number;
  guaranteedCritEvery?: number; // e.g., every 6th shot guaranteed crit
  turnSpeedMult?: number;
  autoFireMult?: number;
  dualBarrel?: boolean;
  soundProfile: 'slingshot' | 'bow' | 'crossbow' | 'musket' | 'revolver' | 'pistol';
  mastery: MasteryBonus;
}

export interface MapTheme {
  bg: string;
  fog: string;
  grid: string;
  ring: string;
  accent: string;
  enemyBody: string;
  enemyOutline: string;
}

export interface MapData {
  id: number;
  name: string;
  conceptSubtitle: string;
  recommendedTier: string;
  unlockCost: number;
  upgradeBaseCost: number;
  mobHp: number;
  spawnInterval: number; // base seconds at Lv.1
  killGold: number;
  lootRate: number;
  lootCap: number;
  mobSpeed: number;
  mobDamage: number;
  theme: MapTheme;
}

export interface StatDefinition {
  id: StatId;
  name: string;
  benefitText: string;
  baseCost: number;
  growthRate: number;
  maxLevel: number;
  formatValue: (level: number) => string;
  formatNextDelta: (level: number) => string;
}

export interface MilestoneQuest {
  id: string;
  title: string;
  target: number;
  rewardGold: number;
  metric:
    | 'totalKills'
    | 'goldenKills'
    | 'thiefKills'
    | 'unlockedWeapons'
    | 'maxWeaponLevel'
    | 'totalMapUpgrades';
}

export interface SaveState {
  version: number;
  gold: number;
  totalEarnedGold: number;
  totalKills: number;
  variantKills: Record<EnemyVariant, number>;
  currentMapId: number;
  unlockedMaps: number[];
  mapLevels: Record<number, number>;
  equippedWeaponId: string;
  unlockedWeapons: string[];
  weaponLevels: Record<string, number>;
  claimedMilestones: string[];
  stats: Record<StatId, number>;
  adFree: boolean;
  soundEnabled: boolean;
  feverGauge: number; // 0 to 100
  recentStolenGold: number;
  lastSavedAt: number;
}

export interface OfflineReport {
  elapsedSeconds: number;
  mapName: string;
  weaponName: string;
  totalShots: number;
  kills: number;
  baseReward: number;
  adReward: number;
}

export interface BattleSnapshot {
  hp: number;
  maxHp: number;
  feverGauge: number; // 0 to 100
  feverTimeLeft: number; // seconds, 0 if inactive
  shockwaveCooldown: number; // seconds, 0 if ready
  estimatedGoldPerMin: number;
  enemyCount: number;
  recentStolenGold: number;
  consecutiveLootHits: number;
}
