export type ProjectilePrefabType = 'Projectile' | 'Spread' | 'Beam' | 'Field' | 'Orbit';

export type BuyMultiplier = 1 | 10 | 100 | 'MAX';

export type BottomTabId = 'stats' | 'weapons' | 'maps' | 'shop';

export type StatId =
  | 'autoFire'
  | 'turnSpeed'
  | 'reloadSpeed'
  | 'maxHp'
  | 'lootResist'
  | 'offlineMags';

export interface WeaponData {
  id: string;
  tier: number;
  era: 1 | 2;
  name: string;
  traitLabel: string;
  unlockCost: number;
  upgradeBaseCost: number;
  baseAtk: number;
  magazine: number;
  reloadTime: number; // seconds
  projectileType: ProjectilePrefabType;
  projectileSpeed: number; // px/sec
  projectileRadius: number;
  burstCount?: number;
  knockback?: number; // px pushback
  critChanceBonus?: number; // e.g. 0.20 = +20%
  critMultiplier?: number; // default 2.0
  firstShotCrit?: boolean;
  turnSpeedMult?: number;
  autoFireMult?: number;
  dualBarrel?: boolean;
  soundProfile: 'slingshot' | 'bow' | 'crossbow' | 'musket' | 'revolver' | 'pistol';
}

export interface MapTheme {
  bg: string;
  grid: string;
  ring: string;
  accent: string;
  enemyBody: string;
  enemyOutline: string;
}

export interface MapData {
  id: number;
  name: string;
  recommendedTier: string;
  mobHp: number;
  spawnInterval: number; // seconds
  killGold: number;
  lootRate: number; // e.g. 0.03
  lootCap: number; // max gold stolen before resist
  mobSpeed: number; // px/sec
  mobDamage: number; // HP lost on center contact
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

export interface SaveState {
  version: number;
  gold: number;
  totalEarnedGold: number;
  totalKills: number;
  currentMapId: number;
  equippedWeaponId: string;
  unlockedWeapons: string[];
  weaponLevels: Record<string, number>;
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
  ammo: number;
  maxAmmo: number;
  isReloading: boolean;
  reloadProgress: number; // 0 to 1
  feverGauge: number; // 0 to 100
  feverTimeLeft: number; // seconds, 0 if inactive
  estimatedGoldPerMin: number;
  enemyCount: number;
  recentStolenGold: number;
  consecutiveLootHits: number;
}
