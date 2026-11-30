import {
  BuyMultiplier,
  MapData,
  OfflineReport,
  SaveState,
  StatDefinition,
  StatId,
  WeaponData,
} from './types';

export const SAVE_STORAGE_KEY = 'rotary_turret_mvp_save_v1';
export const MAX_WEAPON_LEVEL = 100;
export const FEVER_DURATION_SEC = 15;
export const BASE_CRIT_CHANCE = 0.05;
export const BASE_CRIT_MULTIPLIER = 2.0;

/**
 * Era 1~2 Weapons (MVP 8 Weapons)
 * Exact stats from specification:
 * T1~T4 (Era 1: 원시·투척), T5~T8 (Era 2: 초기 화약)
 */
export const WEAPONS: WeaponData[] = [
  {
    id: 'w1_slingshot',
    tier: 1,
    era: 1,
    name: '나무 새총',
    traitLabel: '단발',
    unlockCost: 0,
    upgradeBaseCost: 15,
    baseAtk: 10,
    magazine: 6,
    reloadTime: 0.6,
    projectileType: 'Projectile',
    projectileSpeed: 540,
    projectileRadius: 4.5,
    soundProfile: 'slingshot',
  },
  {
    id: 'w2_rubber_slingshot',
    tier: 2,
    era: 1,
    name: '강화 고무 새총',
    traitLabel: '소폭 넉백',
    unlockCost: 150,
    upgradeBaseCost: 30,
    baseAtk: 25,
    magazine: 8,
    reloadTime: 0.6,
    projectileType: 'Projectile',
    projectileSpeed: 600,
    projectileRadius: 5,
    knockback: 22,
    soundProfile: 'slingshot',
  },
  {
    id: 'w3_hunting_bow',
    tier: 3,
    era: 1,
    name: '사냥용 단궁',
    traitLabel: '치명타 +20%',
    unlockCost: 1_200,
    upgradeBaseCost: 180,
    baseAtk: 70,
    magazine: 10,
    reloadTime: 0.7,
    projectileType: 'Projectile',
    projectileSpeed: 740,
    projectileRadius: 4,
    critChanceBonus: 0.2,
    critMultiplier: 2.2,
    soundProfile: 'bow',
  },
  {
    id: 'w4_repeating_crossbow',
    tier: 4,
    era: 1,
    name: '연발 쇠뇌',
    traitLabel: '2점사',
    unlockCost: 10_000,
    upgradeBaseCost: 1_400,
    baseAtk: 110,
    magazine: 12,
    reloadTime: 0.9,
    projectileType: 'Projectile',
    projectileSpeed: 780,
    projectileRadius: 4,
    burstCount: 2,
    soundProfile: 'crossbow',
  },
  {
    id: 'w5_matchlock_musket',
    tier: 5,
    era: 2,
    name: '화승 머스킷',
    traitLabel: '강한 단발 · 넉백',
    unlockCost: 90_000,
    upgradeBaseCost: 12_000,
    baseAtk: 850,
    magazine: 4,
    reloadTime: 1.4,
    projectileType: 'Projectile',
    projectileSpeed: 880,
    projectileRadius: 6,
    knockback: 54,
    soundProfile: 'musket',
  },
  {
    id: 'w6_sheriff_revolver',
    tier: 6,
    era: 2,
    name: '보안관 리볼버',
    traitLabel: '장전 첫발 확정 치명타',
    unlockCost: 800_000,
    upgradeBaseCost: 95_000,
    baseAtk: 1_600,
    magazine: 6,
    reloadTime: 1.0,
    projectileType: 'Projectile',
    projectileSpeed: 960,
    projectileRadius: 5,
    firstShotCrit: true,
    critMultiplier: 2.4,
    soundProfile: 'revolver',
  },
  {
    id: 'w7_auto_pistol',
    tier: 7,
    era: 2,
    name: '자동 권총',
    traitLabel: '회전 속도 1.35배',
    unlockCost: 7_500_000,
    upgradeBaseCost: 850_000,
    baseAtk: 3_200,
    magazine: 15,
    reloadTime: 0.8,
    projectileType: 'Projectile',
    projectileSpeed: 1020,
    projectileRadius: 4.5,
    turnSpeedMult: 1.35,
    soundProfile: 'pistol',
  },
  {
    id: 'w8_dual_pistols',
    tier: 8,
    era: 2,
    name: '쌍권총',
    traitLabel: '자동 연사 1.5배',
    unlockCost: 70_000_000,
    upgradeBaseCost: 7_500_000,
    baseAtk: 6_500,
    magazine: 24,
    reloadTime: 1.1,
    projectileType: 'Projectile',
    projectileSpeed: 1060,
    projectileRadius: 4.5,
    autoFireMult: 1.5,
    dualBarrel: true,
    soundProfile: 'pistol',
  },
];

/**
 * Fixed-Difficulty Maps (MVP 4 Maps)
 * Exact stats from specification
 */
export const MAPS: MapData[] = [
  {
    id: 1,
    name: '뒷골목 공터',
    recommendedTier: 'T1~2 권장',
    mobHp: 30,
    spawnInterval: 1.8,
    killGold: 15,
    lootRate: 0.03,
    lootCap: 100,
    mobSpeed: 42,
    mobDamage: 14,
    theme: {
      bg: '#F8FAFC',
      grid: '#E2E8F0',
      ring: '#CBD5E1',
      accent: '#D97706',
      enemyBody: '#DC2626',
      enemyOutline: '#1E293B',
    },
  },
  {
    id: 2,
    name: '폐창고 외곽',
    recommendedTier: 'T3~4 권장',
    mobHp: 280,
    spawnInterval: 1.4,
    killGold: 180,
    lootRate: 0.04,
    lootCap: 1_500,
    mobSpeed: 48,
    mobDamage: 18,
    theme: {
      bg: '#F4F5F7',
      grid: '#E1E4E8',
      ring: '#C7CDD6',
      accent: '#D97706',
      enemyBody: '#EA580C',
      enemyOutline: '#1E293B',
    },
  },
  {
    id: 3,
    name: '보안관 마을',
    recommendedTier: 'T5~6 권장',
    mobHp: 2_500,
    spawnInterval: 1.1,
    killGold: 2_400,
    lootRate: 0.05,
    lootCap: 25_000,
    mobSpeed: 54,
    mobDamage: 24,
    theme: {
      bg: '#FAF8F5',
      grid: '#E8E3DC',
      ring: '#D4CCC0',
      accent: '#B45309',
      enemyBody: '#B91C1C',
      enemyOutline: '#1C1917',
    },
  },
  {
    id: 4,
    name: '야간 부두',
    recommendedTier: 'T7~8 권장',
    mobHp: 22_000,
    spawnInterval: 0.9,
    killGold: 32_000,
    lootRate: 0.05,
    lootCap: 350_000,
    mobSpeed: 62,
    mobDamage: 30,
    theme: {
      bg: '#F2F6FA',
      grid: '#DCE6F0',
      ring: '#BFCFE0',
      accent: '#D97706',
      enemyBody: '#9F1239',
      enemyOutline: '#0F172A',
    },
  },
];

export function getAutoFireRate(level: number): number {
  if (level <= 0) return 0;
  // Unlocks at 0.8 shots/sec, accelerates smoothly per level
  return Number((0.8 + (level - 1) * 0.25).toFixed(2));
}

export function getTurnSpeedDeg(level: number): number {
  // Base 145 deg/sec, +18 deg/sec per level
  return 145 + level * 18;
}

export function getReloadReduction(level: number): number {
  // Up to 60% reduction (level 30)
  return Math.min(0.6, level * 0.02);
}

export function getMaxHp(level: number): number {
  return 100 + level * 25;
}

export function getLootResist(level: number): number {
  // Up to 75% loot resistance (level 25)
  return Math.min(0.75, level * 0.03);
}

export function getOfflineReloadCount(level: number): number {
  // Starts at 1 offline auto-reload, +1 per level
  return 1 + level;
}

export const STATS: StatDefinition[] = [
  {
    id: 'autoFire',
    name: '자동 발사',
    benefitText: '초당 자동 사격 속도를 높입니다',
    baseCost: 300, // Exact spec: Auto-fire unlocks at 300 G
    growthRate: 1.38,
    maxLevel: 40,
    formatValue: (lv) => (lv === 0 ? '미해금' : `${getAutoFireRate(lv).toFixed(2)}발/초`),
    formatNextDelta: (lv) => (lv === 0 ? '0.80발/초 해금' : '+0.25발/초'),
  },
  {
    id: 'turnSpeed',
    name: '회전 속도',
    benefitText: '가장 가까운 적을 더 빠르게 조준합니다',
    baseCost: 40,
    growthRate: 1.26,
    maxLevel: 40,
    formatValue: (lv) => `${getTurnSpeedDeg(lv)}°/초`,
    formatNextDelta: () => '+18°/초',
  },
  {
    id: 'reloadSpeed',
    name: '장전 가속',
    benefitText: '탄창 재장전 대기 시간을 줄입니다',
    baseCost: 60,
    growthRate: 1.32,
    maxLevel: 30,
    formatValue: (lv) => `-${Math.round(getReloadReduction(lv) * 100)}%`,
    formatNextDelta: () => '-2%',
  },
  {
    id: 'maxHp',
    name: '포탑 내구도',
    benefitText: '최대 체력과 회복력을 높입니다',
    baseCost: 50,
    growthRate: 1.24,
    maxLevel: 50,
    formatValue: (lv) => `${getMaxHp(lv)} HP`,
    formatNextDelta: () => '+25 HP',
  },
  {
    id: 'lootResist',
    name: '약탈 저항',
    benefitText: '피격 시 빼앗기는 골드 비율을 줄입니다',
    baseCost: 120,
    growthRate: 1.35,
    maxLevel: 25,
    formatValue: (lv) => `${Math.round(getLootResist(lv) * 100)}%`,
    formatNextDelta: () => '+3%',
  },
  {
    id: 'offlineMags',
    name: '오프라인 탄창',
    benefitText: '방치 중 자동 재장전 탄창 수를 늘립니다',
    baseCost: 200,
    growthRate: 1.42,
    maxLevel: 30,
    formatValue: (lv) => `${getOfflineReloadCount(lv)}회 재장전`,
    formatNextDelta: () => '+1회',
  },
];

export function getWeaponById(id: string): WeaponData {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getMapById(id: number): MapData {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

/**
 * Exact Weapon ATK formula:
 * ATK(L) = BaseATK * (1 + 0.12 * (L - 1)) * 1.5^floor(L / 25)
 */
export function getWeaponAtk(weapon: WeaponData, level: number): number {
  const safeLv = Math.max(1, Math.min(MAX_WEAPON_LEVEL, level));
  const milestoneTier = Math.floor(safeLv / 25);
  return weapon.baseAtk * (1 + 0.12 * (safeLv - 1)) * Math.pow(1.5, milestoneTier);
}

/**
 * Average damage per single trigger pull (for offline settlement & DPS preview)
 */
export function getAverageShotDamage(weapon: WeaponData, level: number): number {
  const base = getWeaponAtk(weapon, level);
  const burst = weapon.burstCount ?? 1;
  const critChance = Math.min(1, BASE_CRIT_CHANCE + (weapon.critChanceBonus ?? 0));
  const critMult = weapon.critMultiplier ?? BASE_CRIT_MULTIPLIER;

  let expectedPerBullet = base * (1 - critChance + critChance * critMult);
  if (weapon.firstShotCrit) {
    // 1 of `magazine` shots is guaranteed crit
    const nonFirstAvg = expectedPerBullet;
    const firstShotDmg = base * critMult;
    expectedPerBullet = (firstShotDmg + (weapon.magazine - 1) * nonFirstAvg) / weapon.magazine;
  }
  return expectedPerBullet * burst;
}

/**
 * Exact Weapon Level-Up Cost formula:
 * Cost(L) = BaseCost * 1.15^(L - 1)
 */
export function getWeaponUpgradeCost(weapon: WeaponData, currentLevel: number): number {
  return Math.floor(weapon.upgradeBaseCost * Math.pow(1.15, Math.max(0, currentLevel - 1)));
}

export function getStatUpgradeCost(stat: StatDefinition, currentLevel: number): number {
  return Math.floor(stat.baseCost * Math.pow(stat.growthRate, Math.max(0, currentLevel)));
}

/**
 * Calculates how many levels can be purchased and their total cost for x1 / x10 / x100 / MAX
 */
export function calculateBulkUpgrade(
  currentLevel: number,
  maxLevel: number,
  gold: number,
  multiplier: BuyMultiplier,
  costFn: (level: number) => number
): { count: number; totalCost: number; canAfford: boolean; isMaxed: boolean } {
  if (currentLevel >= maxLevel) {
    return { count: 0, totalCost: 0, canAfford: false, isMaxed: true };
  }

  const remaining = maxLevel - currentLevel;

  if (multiplier === 'MAX') {
    let count = 0;
    let totalCost = 0;
    while (count < remaining) {
      const nextCost = costFn(currentLevel + count);
      if (totalCost + nextCost > gold) break;
      totalCost += nextCost;
      count++;
    }
    if (count === 0) {
      const singleCost = costFn(currentLevel);
      return { count: 1, totalCost: singleCost, canAfford: false, isMaxed: false };
    }
    return { count, totalCost, canAfford: true, isMaxed: false };
  }

  const targetCount = Math.min(multiplier, remaining);
  let totalCost = 0;
  for (let i = 0; i < targetCount; i++) {
    totalCost += costFn(currentLevel + i);
  }
  return {
    count: targetCount,
    totalCost,
    canAfford: gold >= totalCost,
    isMaxed: false,
  };
}

/**
 * Exact Loot Formula:
 * Stolen = min(보유 골드 * 맵 약탈률, 맵 상한액) * (1 - 약탈 저항률)
 */
export function calculateStolenGold(gold: number, map: MapData, lootResistLevel: number): number {
  if (gold <= 0) return 0;
  const resist = getLootResist(lootResistLevel);
  const raw = Math.min(gold * map.lootRate, map.lootCap);
  return Math.floor(raw * (1 - resist));
}

/**
 * Exact Offline Magazine Settlement Formula:
 * N_shots = 탄창 용량 * (1 + 오프라인 자동 재장전 횟수)
 * K_offline = min(floor(N_shots * 평균 단발 피해 / 맵 몹 체력), floor(방치 초 / 스폰 간격))
 * 보상 = K_offline * 맵 처치 골드 * (광고 시청 시 1.5)
 */
export function calculateOfflineSettlement(
  save: SaveState,
  elapsedSeconds: number
): OfflineReport {
  const weapon = getWeaponById(save.equippedWeaponId);
  const weaponLevel = save.weaponLevels[weapon.id] ?? 1;
  const map = getMapById(save.currentMapId);

  const offlineReloads = getOfflineReloadCount(save.stats.offlineMags);
  const nShots = weapon.magazine * (1 + offlineReloads);
  const avgShotDamage = getAverageShotDamage(weapon, weaponLevel);

  const killsByAmmo = Math.floor((nShots * avgShotDamage) / map.mobHp);
  const killsByTime = Math.floor(elapsedSeconds / map.spawnInterval);
  const kills = Math.max(0, Math.min(killsByAmmo, killsByTime));

  const baseReward = Math.floor(kills * map.killGold);
  const adReward = Math.floor(baseReward * 1.5);

  return {
    elapsedSeconds,
    mapName: map.name,
    weaponName: weapon.name,
    totalShots: nShots,
    kills,
    baseReward,
    adReward,
  };
}

/**
 * Estimate Gold/min based on current map spawn rate & player's auto/expected kill pace
 */
export function estimateGoldPerMinute(save: SaveState, isFever: boolean): number {
  const weapon = getWeaponById(save.equippedWeaponId);
  const lv = save.weaponLevels[weapon.id] ?? 1;
  const map = getMapById(save.currentMapId);

  const baseAutoRate = getAutoFireRate(save.stats.autoFire);
  // If auto-fire not unlocked yet, estimate at modest manual tap pace (1.5 taps/sec)
  const rawFireRate =
    baseAutoRate > 0 ? baseAutoRate * (weapon.autoFireMult ?? 1) : 1.5;
  const effectiveFireRate = isFever ? rawFireRate * 2 : rawFireRate;

  const reloadTime = weapon.reloadTime * (1 - getReloadReduction(save.stats.reloadSpeed));
  const cycleFireTime = weapon.magazine / Math.max(0.1, effectiveFireRate);
  const effectiveShotsPerSec = isFever
    ? effectiveFireRate
    : weapon.magazine / (cycleFireTime + reloadTime);

  const dps = effectiveShotsPerSec * getAverageShotDamage(weapon, lv);
  const maxKillsPerSecByDps = dps / map.mobHp;
  const spawnRatePerSec = 1 / map.spawnInterval;
  const killsPerSec = Math.min(maxKillsPerSecByDps, spawnRatePerSec);
  const goldMult = isFever ? 2 : 1;

  return Math.floor(killsPerSec * 60 * map.killGold * goldMult);
}

/**
 * K / M / B / T compact currency formatter
 */
export function formatGold(value: number): string {
  const n = Math.max(0, Math.floor(value));
  if (n < 1_000) return `${n.toLocaleString('ko-KR')} G`;
  if (n < 1_000_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}K G`;
  if (n < 1_000_000_000) return `${(n / 1_000_000).toFixed(n >= 100_000_000 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}M G`;
  if (n < 1_000_000_000_000) return `${(n / 1_000_000_000).toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}B G`;
  return `${(n / 1_000_000_000_000).toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}T G`;
}

export function formatCompactNumber(value: number): string {
  const n = Math.max(0, Math.round(value));
  if (n < 1_000) return n.toLocaleString('ko-KR');
  if (n < 1_000_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  if (n < 1_000_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
}

export function formatDurationKo(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hours > 0) return `${hours}시간 ${mins}분`;
  if (mins > 0) return `${mins}분 ${rem}초`;
  return `${rem}초`;
}

export function createInitialSaveState(): SaveState {
  const weaponLevels: Record<string, number> = {};
  for (const w of WEAPONS) {
    weaponLevels[w.id] = 1;
  }
  return {
    version: 1,
    gold: 0,
    totalEarnedGold: 0,
    totalKills: 0,
    currentMapId: 1,
    equippedWeaponId: WEAPONS[0].id,
    unlockedWeapons: [WEAPONS[0].id],
    weaponLevels,
    stats: {
      autoFire: 0,
      turnSpeed: 0,
      reloadSpeed: 0,
      maxHp: 0,
      lootResist: 0,
      offlineMags: 0,
    },
    adFree: false,
    soundEnabled: true,
    feverGauge: 0,
    recentStolenGold: 0,
    lastSavedAt: Date.now(),
  };
}

export function loadSaveState(): { state: SaveState; elapsedSeconds: number; isReturning: boolean } {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return { state: createInitialSaveState(), elapsedSeconds: 0, isReturning: false };
    }
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const initial = createInitialSaveState();
    const merged: SaveState = {
      ...initial,
      ...parsed,
      weaponLevels: { ...initial.weaponLevels, ...(parsed.weaponLevels ?? {}) },
      stats: { ...initial.stats, ...(parsed.stats ?? {}) },
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? parsed.unlockedWeapons
          : initial.unlockedWeapons,
    };
    const now = Date.now();
    const elapsedSeconds = Math.max(0, Math.floor((now - (merged.lastSavedAt || now)) / 1000));
    merged.lastSavedAt = now;
    return { state: merged, elapsedSeconds, isReturning: true };
  } catch {
    return { state: createInitialSaveState(), elapsedSeconds: 0, isReturning: false };
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    localStorage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        ...state,
        lastSavedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}
