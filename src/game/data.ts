import {
  BuyMultiplier,
  EnemyVariant,
  MapData,
  MasteryTotals,
  MilestoneQuest,
  OfflineReport,
  SaveState,
  StatDefinition,
  StatId,
  WeaponData,
} from './types';

export const SAVE_STORAGE_KEY = 'rotary_turret_mvp_save_v1';
export const MAX_WEAPON_LEVEL = 100;
export const MAX_MAP_LEVEL = 20;
export const FEVER_DURATION_SEC = 15;
export const SHOCKWAVE_COOLDOWN_SEC = 15;
export const BASE_CRIT_CHANCE = 0.05;
export const BASE_CRIT_MULTIPLIER = 2.0;

/**
 * Era 1~2 Weapons (MVP 8 Weapons) with Infinite Ammo + Codex Lore + Lv.100 Mastery
 */
export const WEAPONS: WeaponData[] = [
  {
    id: 'w1_slingshot',
    tier: 1,
    era: 1,
    name: '나무 새총',
    codexNote: '단단한 호두나무 가지를 깎아 만든 기본 투척 무기입니다.',
    traitLabel: '단발 · 무한 연타',
    unlockCost: 0,
    upgradeBaseCost: 15,
    baseAtk: 10,
    offlineBatchShots: 6,
    projectileType: 'Projectile',
    projectileSpeed: 540,
    projectileRadius: 4.5,
    soundProfile: 'slingshot',
    mastery: { type: 'critChance', value: 0.05, label: '전체 치명타 확률 +5%' },
  },
  {
    id: 'w2_rubber_slingshot',
    tier: 2,
    era: 1,
    name: '강화 고무 새총',
    codexNote: '강철 프레임과 고탄성 밴드를 결합해 쇠구슬로 적을 밀어냅니다.',
    traitLabel: '소폭 넉백',
    unlockCost: 150,
    upgradeBaseCost: 30,
    baseAtk: 25,
    offlineBatchShots: 8,
    projectileType: 'Projectile',
    projectileSpeed: 600,
    projectileRadius: 5,
    knockback: 22,
    soundProfile: 'slingshot',
    mastery: { type: 'knockbackMult', value: 0.15, label: '전체 넉백 거리 +15%' },
  },
  {
    id: 'w3_hunting_bow',
    tier: 3,
    era: 1,
    name: '사냥용 단궁',
    codexNote: '짧고 탄성이 높은 곡궁으로 정밀한 급소 사격에 특화되어 있습니다.',
    traitLabel: '치명타 +20%',
    unlockCost: 1_200,
    upgradeBaseCost: 180,
    baseAtk: 70,
    offlineBatchShots: 10,
    projectileType: 'Projectile',
    projectileSpeed: 740,
    projectileRadius: 4,
    critChanceBonus: 0.2,
    critMultiplier: 2.2,
    soundProfile: 'bow',
    mastery: { type: 'critDamage', value: 0.3, label: '전체 치명타 배율 +0.3배' },
  },
  {
    id: 'w4_repeating_crossbow',
    tier: 4,
    era: 1,
    name: '연발 쇠뇌',
    codexNote: '상단 볼트 레일을 통해 한 번에 두 발의 강철 화살을 연속 발사합니다.',
    traitLabel: '2점사',
    unlockCost: 10_000,
    upgradeBaseCost: 1_400,
    baseAtk: 110,
    offlineBatchShots: 12,
    projectileType: 'Projectile',
    projectileSpeed: 780,
    projectileRadius: 4,
    burstCount: 2,
    soundProfile: 'crossbow',
    mastery: { type: 'atkMult', value: 0.15, label: '전체 무기 공격력 +15%' },
  },
  {
    id: 'w5_matchlock_musket',
    tier: 5,
    era: 2,
    name: '화승 머스킷',
    codexNote: '긴 팔각 강철 총열에서 묵직한 납탄을 쏘아 적을 강하게 밀쳐냅니다.',
    traitLabel: '강한 단발 · 강력 넉백',
    unlockCost: 90_000,
    upgradeBaseCost: 12_000,
    baseAtk: 850,
    offlineBatchShots: 8,
    projectileType: 'Projectile',
    projectileSpeed: 880,
    projectileRadius: 6,
    knockback: 54,
    soundProfile: 'musket',
    mastery: { type: 'lootResist', value: 0.08, label: '약탈 저항 +8%' },
  },
  {
    id: 'w6_sheriff_revolver',
    tier: 6,
    era: 2,
    name: '보안관 리볼버',
    codexNote: '황동 6연발 실린더가 회전하며 6발마다 확정 치명타를 꽂아 넣습니다.',
    traitLabel: '6발마다 확정 치명타',
    unlockCost: 800_000,
    upgradeBaseCost: 95_000,
    baseAtk: 1_600,
    offlineBatchShots: 12,
    projectileType: 'Projectile',
    projectileSpeed: 960,
    projectileRadius: 5,
    guaranteedCritEvery: 6,
    critMultiplier: 2.4,
    soundProfile: 'revolver',
    mastery: { type: 'goldMult', value: 0.2, label: '처치 골드 획득 +20%' },
  },
  {
    id: 'w7_auto_pistol',
    tier: 7,
    era: 2,
    name: '자동 권총',
    codexNote: '경량 폴리머 프레임과 브러시드 스틸 슬라이드로 포탑 회전이 기민합니다.',
    traitLabel: '회전 속도 1.35배',
    unlockCost: 7_500_000,
    upgradeBaseCost: 850_000,
    baseAtk: 3_200,
    offlineBatchShots: 18,
    projectileType: 'Projectile',
    projectileSpeed: 1020,
    projectileRadius: 4.5,
    turnSpeedMult: 1.35,
    soundProfile: 'pistol',
    mastery: { type: 'turnSpeedMult', value: 0.2, label: '포탑 회전 속도 +20%' },
  },
  {
    id: 'w8_dual_pistols',
    tier: 8,
    era: 2,
    name: '쌍권총',
    codexNote: '좌우 서보 짐벌에 장착된 두 정의 권총이 교대로 초고속 탄막을 퍼붓습니다.',
    traitLabel: '자동 연사 1.5배',
    unlockCost: 70_000_000,
    upgradeBaseCost: 7_500_000,
    baseAtk: 6_500,
    offlineBatchShots: 24,
    projectileType: 'Projectile',
    projectileSpeed: 1060,
    projectileRadius: 4.5,
    autoFireMult: 1.5,
    dualBarrel: true,
    soundProfile: 'pistol',
    mastery: { type: 'offlineMags', value: 3, label: '오프라인 보급 한도 +3회' },
  },
];

/**
 * Fixed-Difficulty Maps (MVP 4 Maps) with Distinct Ground Concepts & Spawn-Rate Upgrades
 */
export const MAPS: MapData[] = [
  {
    id: 1,
    name: '뒷골목 공터',
    conceptSubtitle: '아스팔트 포장·벽돌 담장·가로등이 둘러싼 도심 공터',
    recommendedTier: 'T1~2 권장',
    unlockCost: 0,
    upgradeBaseCost: 120,
    mobHp: 30,
    spawnInterval: 1.8,
    killGold: 15,
    lootRate: 0.03,
    lootCap: 100,
    mobSpeed: 42,
    mobDamage: 14,
    theme: {
      bg: '#D9DFE6',
      fog: '#E7EDF3',
      grid: '#BCC6D1',
      ring: '#9AA8B8',
      accent: '#D97706',
      enemyBody: '#DC2626',
      enemyOutline: '#1E293B',
    },
  },
  {
    id: 2,
    name: '폐창고 외곽',
    conceptSubtitle: '콘크리트 하역장·화물 컨테이너·드럼통 물류 기지',
    recommendedTier: 'T3~4 권장',
    unlockCost: 1_000,
    upgradeBaseCost: 1_200,
    mobHp: 280,
    spawnInterval: 1.4,
    killGold: 180,
    lootRate: 0.04,
    lootCap: 1_500,
    mobSpeed: 48,
    mobDamage: 18,
    theme: {
      bg: '#CFCBC5',
      fog: '#E3DFDA',
      grid: '#B3ADA5',
      ring: '#948E85',
      accent: '#D97706',
      enemyBody: '#EA580C',
      enemyOutline: '#1E293B',
    },
  },
  {
    id: 3,
    name: '보안관 마을',
    conceptSubtitle: '모래 사막 지반·목재 울타리·선인장이 늘어선 서부 광장',
    recommendedTier: 'T5~6 권장',
    unlockCost: 50_000,
    upgradeBaseCost: 30_000,
    mobHp: 2_500,
    spawnInterval: 1.1,
    killGold: 2_400,
    lootRate: 0.05,
    lootCap: 25_000,
    mobSpeed: 54,
    mobDamage: 24,
    theme: {
      bg: '#E8D5B7',
      fog: '#F3E7D3',
      grid: '#D2B993',
      ring: '#B89B72',
      accent: '#B45309',
      enemyBody: '#B91C1C',
      enemyOutline: '#1C1917',
    },
  },
  {
    id: 4,
    name: '야간 부두',
    conceptSubtitle: '석조 선착장·나무 데크·항만 등대가 서 있는 부두',
    recommendedTier: 'T7~8 권장',
    unlockCost: 2_500_000,
    upgradeBaseCost: 1_200_000,
    mobHp: 22_000,
    spawnInterval: 0.9,
    killGold: 32_000,
    lootRate: 0.05,
    lootCap: 350_000,
    mobSpeed: 62,
    mobDamage: 30,
    theme: {
      bg: '#C5D5E4',
      fog: '#DCE7F2',
      grid: '#9EB6CC',
      ring: '#7F9BB6',
      accent: '#D97706',
      enemyBody: '#9F1239',
      enemyOutline: '#0F172A',
    },
  },
];

export const ENEMY_VARIANTS: {
  id: EnemyVariant;
  name: string;
  description: string;
  hpMult: number;
  speedMult: number;
  goldMult: number;
}[] = [
  {
    id: 'normal',
    name: '표준 습격기',
    description: '맵의 기본 체력과 속도로 접근하는 정규 유닛',
    hpMult: 1.0,
    speedMult: 1.0,
    goldMult: 1.0,
  },
  {
    id: 'scout',
    name: '고속 정찰기',
    description: '체력은 낮지만 1.45배 빠르게 돌진하는 경량 유닛',
    hpMult: 0.6,
    speedMult: 1.45,
    goldMult: 1.1,
  },
  {
    id: 'heavy',
    name: '중장갑 강습기',
    description: '속도는 느리지만 체력 2.2배, 보상 2.4배의 중장갑 유닛',
    hpMult: 2.2,
    speedMult: 0.68,
    goldMult: 2.4,
  },
  {
    id: 'golden',
    name: '황금 보급기',
    description: '황금 왕관을 쓴 희귀 표적 · 처치 시 8배 골드 지급',
    hpMult: 1.35,
    speedMult: 1.2,
    goldMult: 8.0,
  },
  {
    id: 'thief',
    name: '금화 도둑기',
    description: '빠르게 접근하는 도둑 표적 · 처치 시 최근 약탈금 1.5배 회수',
    hpMult: 0.95,
    speedMult: 1.5,
    goldMult: 4.0,
  },
];

export const MILESTONE_QUESTS: MilestoneQuest[] = [
  { id: 'q_kills_15', title: '적 15마리 처치', target: 15, rewardGold: 220, metric: 'totalKills' },
  { id: 'q_map_up_3', title: '맵 스폰 강화 3회 달성', target: 3, rewardGold: 600, metric: 'totalMapUpgrades' },
  { id: 'q_kills_60', title: '적 60마리 처치', target: 60, rewardGold: 1_200, metric: 'totalKills' },
  { id: 'q_weapons_3', title: '무기 3종 해금', target: 3, rewardGold: 3_500, metric: 'unlockedWeapons' },
  { id: 'q_golden_3', title: '황금 보급기 3마리 처치', target: 3, rewardGold: 12_000, metric: 'goldenKills' },
  { id: 'q_kills_250', title: '적 250마리 처치', target: 250, rewardGold: 45_000, metric: 'totalKills' },
  { id: 'q_thief_3', title: '금화 도둑기 3마리 처치', target: 3, rewardGold: 120_000, metric: 'thiefKills' },
  { id: 'q_lv_25', title: '아무 무기 Lv.25 돌파', target: 25, rewardGold: 250_000, metric: 'maxWeaponLevel' },
  { id: 'q_weapons_6', title: '무기 6종 해금', target: 6, rewardGold: 1_800_000, metric: 'unlockedWeapons' },
  { id: 'q_lv_100', title: '무기 Lv.100 마스터리 달성', target: 100, rewardGold: 15_000_000, metric: 'maxWeaponLevel' },
];

export function getMasteryTotals(save: SaveState): MasteryTotals {
  const totals: MasteryTotals = {
    critChance: 0,
    knockbackMult: 0,
    critDamage: 0,
    atkMult: 0,
    lootResist: 0,
    goldMult: 0,
    turnSpeedMult: 0,
    offlineMags: 0,
    unlockedCount: 0,
  };

  for (const w of WEAPONS) {
    if ((save.weaponLevels[w.id] ?? 1) >= MAX_WEAPON_LEVEL) {
      totals.unlockedCount += 1;
      totals[w.mastery.type] += w.mastery.value;
    }
  }
  return totals;
}

export function getQuestProgress(save: SaveState, quest: MilestoneQuest): number {
  switch (quest.metric) {
    case 'totalKills':
      return save.totalKills;
    case 'goldenKills':
      return save.variantKills.golden ?? 0;
    case 'thiefKills':
      return save.variantKills.thief ?? 0;
    case 'unlockedWeapons':
      return save.unlockedWeapons.length;
    case 'maxWeaponLevel':
      return Math.max(1, ...Object.values(save.weaponLevels));
    case 'totalMapUpgrades': {
      let sum = 0;
      for (const lv of Object.values(save.mapLevels)) {
        sum += Math.max(0, lv - 1);
      }
      return sum;
    }
  }
}

export function getClaimableQuestCount(save: SaveState): number {
  let count = 0;
  for (const q of MILESTONE_QUESTS) {
    if (!save.claimedMilestones.includes(q.id) && getQuestProgress(save, q) >= q.target) {
      count += 1;
    }
  }
  return count;
}

/**
 * Map Spawn Rate Upgrade Formulas
 * Each level adds +15% spawn frequency (capped at minimum 0.22s interval)
 */
export function getMapSpawnMultiplier(mapLevel: number): number {
  return Number((1 + Math.max(0, mapLevel - 1) * 0.15).toFixed(2));
}

export function getEffectiveSpawnInterval(map: MapData, mapLevel: number): number {
  const mult = getMapSpawnMultiplier(mapLevel);
  return Math.max(0.22, Number((map.spawnInterval / mult).toFixed(2)));
}

export function getMapUpgradeCost(map: MapData, currentLevel: number): number {
  return Math.floor(map.upgradeBaseCost * Math.pow(1.45, Math.max(0, currentLevel - 1)));
}

export function getAutoFireRate(level: number): number {
  if (level <= 0) return 0;
  return Number((0.8 + (level - 1) * 0.25).toFixed(2));
}

export function getTurnSpeedDeg(level: number, masteryTurnBonus = 0): number {
  return Math.round((145 + level * 18) * (1 + masteryTurnBonus));
}

export function getCritChanceBonus(level: number): number {
  // +2% per level, up to +60% (level 30)
  return Math.min(0.6, level * 0.02);
}

export function getMaxHp(level: number): number {
  return 100 + level * 25;
}

export function getLootResist(level: number, masteryLootBonus = 0): number {
  return Math.min(0.85, level * 0.03 + masteryLootBonus);
}

export function getOfflineReloadCount(level: number, masteryOfflineBonus = 0): number {
  return 1 + level + masteryOfflineBonus;
}

export const STATS: StatDefinition[] = [
  {
    id: 'autoFire',
    name: '자동 발사',
    benefitText: '초당 자동 사격 속도를 높입니다',
    baseCost: 300,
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
    id: 'critChance',
    name: '치명타 확률',
    benefitText: '모든 사격의 치명타 발생 확률을 높입니다',
    baseCost: 60,
    growthRate: 1.32,
    maxLevel: 30,
    formatValue: (lv) => `${Math.round((BASE_CRIT_CHANCE + getCritChanceBonus(lv)) * 100)}%`,
    formatNextDelta: () => '+2%',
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
    name: '오프라인 보급',
    benefitText: '방치 중 자동 사격 보급 한도를 늘립니다',
    baseCost: 200,
    growthRate: 1.42,
    maxLevel: 30,
    formatValue: (lv) => `${getOfflineReloadCount(lv)}회 보급`,
    formatNextDelta: () => '+1회',
  },
];

export function getWeaponById(id: string): WeaponData {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getMapById(id: number): MapData {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getWeaponAtk(weapon: WeaponData, level: number, masteryAtkBonus = 0): number {
  const safeLv = Math.max(1, Math.min(MAX_WEAPON_LEVEL, level));
  const milestoneTier = Math.floor(safeLv / 25);
  return (
    weapon.baseAtk *
    (1 + 0.12 * (safeLv - 1)) *
    Math.pow(1.5, milestoneTier) *
    (1 + masteryAtkBonus)
  );
}

export function getAverageShotDamage(
  weapon: WeaponData,
  level: number,
  statCritLevel = 0,
  mastery?: MasteryTotals
): number {
  const base = getWeaponAtk(weapon, level, mastery?.atkMult ?? 0);
  const burst = weapon.burstCount ?? 1;
  const critChance = Math.min(
    1,
    BASE_CRIT_CHANCE +
      getCritChanceBonus(statCritLevel) +
      (weapon.critChanceBonus ?? 0) +
      (mastery?.critChance ?? 0)
  );
  const critMult = (weapon.critMultiplier ?? BASE_CRIT_MULTIPLIER) + (mastery?.critDamage ?? 0);

  let expectedPerBullet = base * (1 - critChance + critChance * critMult);
  if (weapon.guaranteedCritEvery && weapon.guaranteedCritEvery > 1) {
    const n = weapon.guaranteedCritEvery;
    const guaranteedDmg = base * critMult;
    expectedPerBullet = (guaranteedDmg + (n - 1) * expectedPerBullet) / n;
  }
  return expectedPerBullet * burst;
}

export function getWeaponUpgradeCost(weapon: WeaponData, currentLevel: number): number {
  return Math.floor(weapon.upgradeBaseCost * Math.pow(1.15, Math.max(0, currentLevel - 1)));
}

export function getStatUpgradeCost(stat: StatDefinition, currentLevel: number): number {
  return Math.floor(stat.baseCost * Math.pow(stat.growthRate, Math.max(0, currentLevel)));
}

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

export function calculateStolenGold(
  gold: number,
  map: MapData,
  lootResistLevel: number,
  masteryLootBonus = 0,
  vulnerableMultiplier = 1
): number {
  if (gold <= 0) return 0;
  const resist = getLootResist(lootResistLevel, masteryLootBonus);
  const raw = Math.min(gold * map.lootRate * vulnerableMultiplier, map.lootCap);
  return Math.floor(raw * (1 - resist));
}

export function calculateOfflineSettlement(
  save: SaveState,
  elapsedSeconds: number
): OfflineReport {
  const weapon = getWeaponById(save.equippedWeaponId);
  const weaponLevel = save.weaponLevels[weapon.id] ?? 1;
  const map = getMapById(save.currentMapId);
  const mapLv = save.mapLevels[map.id] ?? 1;
  const mastery = getMasteryTotals(save);

  const offlineSupplyCount = getOfflineReloadCount(save.stats.offlineMags, mastery.offlineMags);
  const nShots = weapon.offlineBatchShots * (1 + offlineSupplyCount);
  const avgShotDamage = getAverageShotDamage(
    weapon,
    weaponLevel,
    save.stats.critChance,
    mastery
  );

  const spawnInterval = getEffectiveSpawnInterval(map, mapLv);
  const killsByAmmo = Math.floor((nShots * avgShotDamage) / map.mobHp);
  const killsByTime = Math.floor(elapsedSeconds / spawnInterval);
  const kills = Math.max(0, Math.min(killsByAmmo, killsByTime));

  const baseReward = Math.floor(kills * map.killGold * (1 + mastery.goldMult));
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

export function estimateGoldPerMinute(save: SaveState, isFever: boolean): number {
  const weapon = getWeaponById(save.equippedWeaponId);
  const lv = save.weaponLevels[weapon.id] ?? 1;
  const map = getMapById(save.currentMapId);
  const mapLv = save.mapLevels[map.id] ?? 1;
  const mastery = getMasteryTotals(save);

  const baseAutoRate = getAutoFireRate(save.stats.autoFire);
  // No reload downtime! Continuous fire rate (auto or modest manual baseline)
  const rawFireRate =
    baseAutoRate > 0 ? baseAutoRate * (weapon.autoFireMult ?? 1) : 2.2;
  const effectiveFireRate = isFever ? rawFireRate * 2 : rawFireRate;

  const dps =
    effectiveFireRate * getAverageShotDamage(weapon, lv, save.stats.critChance, mastery);
  const maxKillsPerSecByDps = dps / map.mobHp;
  const spawnRatePerSec = 1 / getEffectiveSpawnInterval(map, mapLv);
  const killsPerSec = Math.min(maxKillsPerSecByDps, spawnRatePerSec);
  const goldMult = (isFever ? 2 : 1) * (1 + mastery.goldMult);

  return Math.floor(killsPerSec * 60 * map.killGold * goldMult);
}

export function formatGold(value: number): string {
  const n = Math.max(0, Math.floor(value));
  if (n < 1_000) return `${n.toLocaleString('ko-KR')} G`;
  if (n < 1_000_000)
    return `${(n / 1_000)
      .toFixed(n >= 100_000 ? 1 : 2)
      .replace(/\.0+$/, '')
      .replace(/(\.\d*[1-9])0+$/, '$1')}K G`;
  if (n < 1_000_000_000)
    return `${(n / 1_000_000)
      .toFixed(n >= 100_000_000 ? 1 : 2)
      .replace(/\.0+$/, '')
      .replace(/(\.\d*[1-9])0+$/, '$1')}M G`;
  if (n < 1_000_000_000_000)
    return `${(n / 1_000_000_000)
      .toFixed(2)
      .replace(/\.0+$/, '')
      .replace(/(\.\d*[1-9])0+$/, '$1')}B G`;
  return `${(n / 1_000_000_000_000)
    .toFixed(2)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*[1-9])0+$/, '$1')}T G`;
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
  const mapLevels: Record<number, number> = {};
  for (const m of MAPS) {
    mapLevels[m.id] = 1;
  }
  return {
    version: 3,
    gold: 0,
    totalEarnedGold: 0,
    totalKills: 0,
    variantKills: {
      normal: 0,
      scout: 0,
      heavy: 0,
      golden: 0,
      thief: 0,
    },
    currentMapId: 1,
    unlockedMaps: [1],
    mapLevels,
    equippedWeaponId: WEAPONS[0].id,
    unlockedWeapons: [WEAPONS[0].id],
    weaponLevels,
    claimedMilestones: [],
    stats: {
      autoFire: 0,
      turnSpeed: 0,
      critChance: 0,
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
    const parsed = JSON.parse(raw) as Partial<SaveState> & {
      stats?: Record<string, number>;
    };
    const initial = createInitialSaveState();

    const parsedMaps =
      Array.isArray(parsed.unlockedMaps) && parsed.unlockedMaps.length > 0
        ? Array.from(new Set([1, ...parsed.unlockedMaps]))
        : [1];
    const safeCurrentMap = parsedMaps.includes(parsed.currentMapId ?? 1)
      ? (parsed.currentMapId ?? 1)
      : 1;

    // Migrate old reloadSpeed stat level gracefully into critChance
    const migratedCrit =
      parsed.stats?.critChance ?? parsed.stats?.reloadSpeed ?? 0;

    const merged: SaveState = {
      ...initial,
      ...parsed,
      currentMapId: safeCurrentMap,
      unlockedMaps: parsedMaps,
      mapLevels: { ...initial.mapLevels, ...(parsed.mapLevels ?? {}) },
      variantKills: { ...initial.variantKills, ...(parsed.variantKills ?? {}) },
      claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
      weaponLevels: { ...initial.weaponLevels, ...(parsed.weaponLevels ?? {}) },
      stats: {
        autoFire: parsed.stats?.autoFire ?? 0,
        turnSpeed: parsed.stats?.turnSpeed ?? 0,
        critChance: migratedCrit,
        maxHp: parsed.stats?.maxHp ?? 0,
        lootResist: parsed.stats?.lootResist ?? 0,
        offlineMags: parsed.stats?.offlineMags ?? 0,
      },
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
