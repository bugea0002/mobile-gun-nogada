import { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import {
  BASE_CRIT_CHANCE,
  ENEMY_VARIANTS,
  MAPS,
  MAX_MAP_LEVEL,
  MAX_WEAPON_LEVEL,
  MILESTONE_QUESTS,
  STATS,
  WEAPONS,
  calculateBulkUpgrade,
  formatCompactNumber,
  formatGold,
  getClaimableQuestCount,
  getCritChanceBonus,
  getEffectiveSpawnInterval,
  getLootResist,
  getMapSpawnMultiplier,
  getMapUpgradeCost,
  getMasteryTotals,
  getOfflineReloadCount,
  getQuestProgress,
  getStatUpgradeCost,
  getTurnSpeedDeg,
  getWeaponAtk,
  getWeaponUpgradeCost,
} from '../game/data';
import { BottomTabId, BuyMultiplier, SaveState, StatId } from '../game/types';

interface BottomPanelProps {
  saveState: SaveState;
  activeTab: BottomTabId;
  buyMultiplier: BuyMultiplier;
  isFeverActive: boolean;
  onSelectTab: (tab: BottomTabId) => void;
  onSelectMultiplier: (mult: BuyMultiplier) => void;
  onUpgradeStat: (statId: StatId) => void;
  onUnlockWeapon: (weaponId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onUpgradeWeapon: (weaponId: string) => void;
  onUnlockMap: (mapId: number) => void;
  onSelectMap: (mapId: number) => void;
  onUpgradeMap: (mapId: number) => void;
  onClaimMilestone: (questId: string) => void;
  onClaimSupplyBox: () => void;
  onTriggerFeverAd: () => void;
  onToggleAdFree: () => void;
  onSimulateOffline: (seconds: number) => void;
}

type CodexSubTab = 'weapons' | 'quests' | 'monsters';

const TABS: { id: BottomTabId; label: string }[] = [
  { id: 'stats', label: '스탯' },
  { id: 'weapons', label: '무기' },
  { id: 'maps', label: '맵' },
  { id: 'codex', label: '도감' },
  { id: 'shop', label: '상점' },
];

const MULTIPLIERS: BuyMultiplier[] = [1, 10, 100, 'MAX'];

export function BottomPanel({
  saveState,
  activeTab,
  buyMultiplier,
  isFeverActive,
  onSelectTab,
  onSelectMultiplier,
  onUpgradeStat,
  onUnlockWeapon,
  onEquipWeapon,
  onUpgradeWeapon,
  onUnlockMap,
  onSelectMap,
  onUpgradeMap,
  onClaimMilestone,
  onClaimSupplyBox,
  onTriggerFeverAd,
  onToggleAdFree,
  onSimulateOffline,
}: BottomPanelProps) {
  const [codexSubTab, setCodexSubTab] = useState<CodexSubTab>('weapons');

  const showBulkToggle =
    activeTab === 'stats' || activeTab === 'weapons' || activeTab === 'maps';
  const currentMap = MAPS.find((m) => m.id === saveState.currentMapId) ?? MAPS[0];
  const supplyReward = Math.max(150, currentMap.killGold * 18);
  const mastery = getMasteryTotals(saveState);
  const claimableCount = getClaimableQuestCount(saveState);

  const sortedQuests = [...MILESTONE_QUESTS].sort((a, b) => {
    const aClaimed = saveState.claimedMilestones.includes(a.id);
    const bClaimed = saveState.claimedMilestones.includes(b.id);
    const aReady = !aClaimed && getQuestProgress(saveState, a) >= a.target;
    const bReady = !bClaimed && getQuestProgress(saveState, b) >= b.target;
    if (aReady !== bReady) return aReady ? -1 : 1;
    if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
    return 0;
  });

  const discoveredMonsters = ENEMY_VARIANTS.filter(
    (v) => (saveState.variantKills[v.id] ?? 0) > 0
  ).length;

  return (
    <aside
      aria-label="성장 및 관리 패널"
      className="flex-[38_1_0%] min-h-0 lg:flex-none lg:h-full lg:w-[440px] xl:w-[480px] shrink-0 bg-[#FFFFFF] border-t lg:border-t-0 lg:border-l border-[#0F172A]/10 flex flex-col overflow-hidden"
    >
      {/* 5-Tab Navigation Row */}
      <div className="shrink-0 px-3 sm:px-4 pt-2 pb-2 border-b border-[#0F172A]/10 flex flex-col gap-2">
        <nav aria-label="하단 메뉴" className="grid grid-cols-5 gap-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const showQuestCount = tab.id === 'codex' && claimableCount > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`btn-snappy min-h-[40px] px-1.5 rounded-lg text-[15px] font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]'
                }`}
              >
                {tab.label}
                {showQuestCount && (
                  <span className={active ? 'text-[#F59E0B] ml-1' : 'text-[#B45309] ml-1'}>
                    {claimableCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {showBulkToggle && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-[#475569] whitespace-nowrap">일괄 강화</span>
            <div
              role="group"
              aria-label="일괄 구매 배수"
              className="grid grid-cols-4 gap-1 bg-[#F1F5F9] rounded-lg p-0.5 border border-[#0F172A]/10"
            >
              {MULTIPLIERS.map((m) => {
                const selected = buyMultiplier === m;
                return (
                  <button
                    key={String(m)}
                    type="button"
                    onClick={() => onSelectMultiplier(m)}
                    className={`btn-snappy min-h-[32px] min-w-[48px] px-2 rounded-md text-[13px] font-semibold tabular-nums whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                      selected
                        ? 'bg-[#FFFFFF] text-[#B45309] shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {m === 'MAX' ? 'MAX' : `x${m}`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'codex' && (
          <div
            role="tablist"
            aria-label="도감 세부 분류"
            className="grid grid-cols-3 gap-1 bg-[#F1F5F9] rounded-lg p-0.5 border border-[#0F172A]/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={codexSubTab === 'weapons'}
              onClick={() => setCodexSubTab('weapons')}
              className={`btn-snappy min-h-[34px] px-2 rounded-md text-[13px] font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                codexSubTab === 'weapons'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              총기 도감 {saveState.unlockedWeapons.length}/{WEAPONS.length}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codexSubTab === 'quests'}
              onClick={() => setCodexSubTab('quests')}
              className={`btn-snappy min-h-[34px] px-2 rounded-md text-[13px] font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                codexSubTab === 'quests'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              도전과제
              {claimableCount > 0 && (
                <span className="text-[#B45309] ml-1">{claimableCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codexSubTab === 'monsters'}
              onClick={() => setCodexSubTab('monsters')}
              className={`btn-snappy min-h-[34px] px-2 rounded-md text-[13px] font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                codexSubTab === 'monsters'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              몬스터 {discoveredMonsters}/{ENEMY_VARIANTS.length}
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Content List */}
      <div className="flex-1 overflow-y-auto panel-scroll divide-y divide-[#0F172A]/8 px-3 sm:px-4">
        {activeTab === 'stats' &&
          STATS.map((stat) => {
            const level = saveState.stats[stat.id];
            const bulk = calculateBulkUpgrade(
              level,
              stat.maxLevel,
              saveState.gold,
              buyMultiplier,
              (lv) => getStatUpgradeCost(stat, lv)
            );
            const isAutoUnlock = stat.id === 'autoFire' && level === 0;

            let currentDisplay = stat.formatValue(level);
            if (stat.id === 'turnSpeed' && mastery.turnSpeedMult > 0) {
              currentDisplay = `${getTurnSpeedDeg(level, mastery.turnSpeedMult)}°/초`;
            } else if (stat.id === 'critChance' && mastery.critChance > 0) {
              const totalCrit = Math.min(
                100,
                Math.round(
                  (BASE_CRIT_CHANCE + getCritChanceBonus(level) + mastery.critChance) * 100
                )
              );
              currentDisplay = `${totalCrit}%`;
            } else if (stat.id === 'lootResist' && mastery.lootResist > 0) {
              currentDisplay = `${Math.round(getLootResist(level, mastery.lootResist) * 100)}%`;
            } else if (stat.id === 'offlineMags' && mastery.offlineMags > 0) {
              currentDisplay = `${getOfflineReloadCount(level, mastery.offlineMags)}회 보급`;
            }

            return (
              <div key={stat.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-[15px] font-semibold text-[#0F172A] truncate">
                      {stat.name}
                    </h3>
                    <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
                      Lv.{level} / {stat.maxLevel}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569] mt-0.5 tabular-nums truncate">
                    {currentDisplay}
                    {!bulk.isMaxed && (
                      <span className="text-[#B45309] font-medium">
                        {' '}
                        · 다음 {stat.formatNextDelta(level)}
                      </span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onUpgradeStat(stat.id)}
                  disabled={bulk.isMaxed || !bulk.canAfford}
                  className={`btn-snappy min-h-[44px] min-w-[104px] px-3.5 py-2 rounded-lg text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 flex flex-col items-center justify-center leading-tight focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                    bulk.isMaxed
                      ? 'bg-[#F1F5F9] text-[#475569] cursor-default'
                      : bulk.canAfford
                        ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                        : 'bg-[#F1F5F9] text-[#64748B] border border-[#0F172A]/10 cursor-not-allowed'
                  }`}
                >
                  {bulk.isMaxed ? (
                    <span>최대</span>
                  ) : (
                    <>
                      <span>{isAutoUnlock ? '해금' : `+${bulk.count} 강화`}</span>
                      <span className="opacity-95">{formatGold(bulk.totalCost)}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}

        {activeTab === 'weapons' &&
          WEAPONS.map((weapon) => {
            const isUnlocked = saveState.unlockedWeapons.includes(weapon.id);
            const isEquipped = saveState.equippedWeaponId === weapon.id;
            const level = saveState.weaponLevels[weapon.id] ?? 1;
            const atk = getWeaponAtk(weapon, level, mastery.atkMult);
            const nextMilestone = level < 25 ? 25 : level < 50 ? 50 : level < 100 ? 100 : null;

            const bulk = calculateBulkUpgrade(
              level,
              MAX_WEAPON_LEVEL,
              saveState.gold,
              buyMultiplier,
              (lv) => getWeaponUpgradeCost(weapon, lv)
            );
            const canUnlock = saveState.gold >= weapon.unlockCost;

            return (
              <div
                key={weapon.id}
                className={`py-3 flex items-center justify-between gap-3 ${
                  isEquipped ? 'bg-[#F8FAFC] -mx-3 sm:-mx-4 px-3 sm:px-4' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-[15px] font-semibold text-[#0F172A] truncate">
                      T{weapon.tier}. {weapon.name}
                    </h3>
                    <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
                      {isUnlocked ? `Lv.${level}` : `시대 ${weapon.era}`}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569] mt-0.5 tabular-nums truncate">
                    피해 {formatCompactNumber(atk)}
                    {weapon.burstCount ? `x${weapon.burstCount}` : ''} · {weapon.traitLabel}
                  </p>
                  <p className="text-[13px] text-[#B45309] font-medium mt-0.5 truncate">
                    {isUnlocked
                      ? nextMilestone
                        ? `Lv.${nextMilestone} 돌파 시 공격력 1.5배`
                        : `마스터리 활성 · ${weapon.mastery.label}`
                      : `Lv.100 마스터리 · ${weapon.mastery.label}`}
                  </p>
                </div>

                {!isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onUnlockWeapon(weapon.id)}
                    disabled={!canUnlock}
                    className={`btn-snappy min-h-[44px] min-w-[104px] px-3.5 py-2 rounded-lg text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 flex flex-col items-center justify-center leading-tight focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                      canUnlock
                        ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                        : 'bg-[#F1F5F9] text-[#64748B] border border-[#0F172A]/10 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> 해금
                    </span>
                    <span>{formatGold(weapon.unlockCost)}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEquipWeapon(weapon.id)}
                      disabled={isEquipped}
                      className={`btn-snappy min-h-[44px] px-3 rounded-lg text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                        isEquipped
                          ? 'bg-[#ECFDF5] text-[#059669] border border-[#059669]/35 cursor-default flex items-center gap-1'
                          : 'bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/15 hover:border-[#0F172A]/40'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> 장착
                        </>
                      ) : (
                        '장착'
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpgradeWeapon(weapon.id)}
                      disabled={bulk.isMaxed || !bulk.canAfford}
                      className={`btn-snappy min-h-[44px] min-w-[92px] px-3 py-1.5 rounded-lg text-[13px] font-semibold tabular-nums whitespace-nowrap flex flex-col items-center justify-center leading-tight focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                        bulk.isMaxed
                          ? 'bg-[#F1F5F9] text-[#475569] cursor-default'
                          : bulk.canAfford
                            ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                            : 'bg-[#F1F5F9] text-[#64748B] border border-[#0F172A]/10 cursor-not-allowed'
                      }`}
                    >
                      {bulk.isMaxed ? (
                        <span>Lv.100</span>
                      ) : (
                        <>
                          <span>+{bulk.count} 강화</span>
                          <span className="opacity-95">{formatGold(bulk.totalCost)}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}

        {activeTab === 'maps' &&
          MAPS.map((map) => {
            const isUnlocked = saveState.unlockedMaps.includes(map.id);
            const isCurrent = saveState.currentMapId === map.id;
            const canUnlock = saveState.gold >= map.unlockCost;
            const mapLv = saveState.mapLevels[map.id] ?? 1;
            const spawnMult = getMapSpawnMultiplier(mapLv);
            const effectiveSpawn = getEffectiveSpawnInterval(map, mapLv);
            const bulkMap = calculateBulkUpgrade(
              mapLv,
              MAX_MAP_LEVEL,
              saveState.gold,
              buyMultiplier,
              (lv) => getMapUpgradeCost(map, lv)
            );

            return (
              <div
                key={map.id}
                className={`py-3 flex items-center justify-between gap-3 ${
                  isCurrent ? 'bg-[#F8FAFC] -mx-3 sm:-mx-4 px-3 sm:px-4' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-[15px] font-semibold text-[#0F172A] truncate">
                      맵 {map.id}. {map.name}
                    </h3>
                    <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
                      {isUnlocked ? `Lv.${mapLv} / ${MAX_MAP_LEVEL}` : map.recommendedTier}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569] mt-0.5 truncate">
                    {map.conceptSubtitle}
                  </p>
                  <p className="text-[13px] text-[#475569] mt-0.5 tabular-nums truncate">
                    처치 {formatGold(map.killGold)} · 스폰 {effectiveSpawn.toFixed(2)}초
                    <span className="text-[#B45309] font-medium"> (x{spawnMult.toFixed(2)})</span>
                    {' · '}
                    <span className="text-[#DC2626] font-medium">
                      약탈 {Math.round(map.lootRate * 100)}%
                    </span>
                  </p>
                </div>

                {!isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onUnlockMap(map.id)}
                    disabled={!canUnlock}
                    className={`btn-snappy min-h-[44px] min-w-[104px] px-3 py-2 rounded-lg text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 flex flex-col items-center justify-center leading-tight focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                      canUnlock
                        ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                        : 'bg-[#F1F5F9] text-[#64748B] border border-[#0F172A]/10 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> 구역 해금
                    </span>
                    <span>{formatGold(map.unlockCost)}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectMap(map.id)}
                      disabled={isCurrent}
                      className={`btn-snappy min-h-[44px] px-3 rounded-lg text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                        isCurrent
                          ? 'bg-[#ECFDF5] text-[#059669] border border-[#059669]/35 cursor-default'
                          : 'bg-[#0F172A] text-[#FFFFFF] hover:bg-[#1E293B]'
                      }`}
                    >
                      {isCurrent ? '진행 중' : '이동'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpgradeMap(map.id)}
                      disabled={bulkMap.isMaxed || !bulkMap.canAfford}
                      className={`btn-snappy min-h-[44px] min-w-[96px] px-2.5 py-1.5 rounded-lg text-[13px] font-semibold tabular-nums whitespace-nowrap flex flex-col items-center justify-center leading-tight focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                        bulkMap.isMaxed
                          ? 'bg-[#F1F5F9] text-[#475569] cursor-default'
                          : bulkMap.canAfford
                            ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                            : 'bg-[#F1F5F9] text-[#64748B] border border-[#0F172A]/10 cursor-not-allowed'
                      }`}
                    >
                      {bulkMap.isMaxed ? (
                        <span>스폰 최대</span>
                      ) : (
                        <>
                          <span>+{bulkMap.count} 스폰</span>
                          <span className="opacity-95">{formatGold(bulkMap.totalCost)}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}

        {activeTab === 'codex' && codexSubTab === 'weapons' && (
          <div className="divide-y divide-[#0F172A]/8">
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-bold text-[#0F172A]">총기 도감 및 역주행 마스터리</h3>
              <span className="text-[13px] text-[#B45309] font-semibold tabular-nums whitespace-nowrap">
                수집 {saveState.unlockedWeapons.length}/{WEAPONS.length} · 마스터{' '}
                {mastery.unlockedCount}/{WEAPONS.length}
              </span>
            </div>

            {WEAPONS.map((w) => {
              const unlocked = saveState.unlockedWeapons.includes(w.id);
              const equipped = saveState.equippedWeaponId === w.id;
              const lv = saveState.weaponLevels[w.id] ?? 1;
              const mastered = unlocked && lv >= MAX_WEAPON_LEVEL;
              const atk = getWeaponAtk(w, lv, mastery.atkMult);
              const evolutionStage = Math.min(3, Math.floor(lv / 25));
              const pct = unlocked ? Math.min(100, Math.round((lv / MAX_WEAPON_LEVEL) * 100)) : 0;

              if (!unlocked) {
                return (
                  <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[15px] font-semibold text-[#64748B]">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>T{w.tier}. ???</span>
                        <span className="text-[13px] font-normal">· 시대 {w.era}</span>
                      </div>
                      <p className="text-[13px] text-[#64748B] mt-0.5 tabular-nums">
                        무기 탭에서 {formatGold(w.unlockCost)} 해금 시 도감에 등록됩니다
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold text-[#64748B] whitespace-nowrap shrink-0">
                      미발견
                    </span>
                  </div>
                );
              }

              return (
                <div key={w.id} className="py-3 flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <h4 className="text-[15px] font-semibold text-[#0F172A] truncate">
                          T{w.tier}. {w.name}
                        </h4>
                        <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
                          Lv.{lv} · 진화 {evolutionStage}단계
                        </span>
                      </div>
                      <p className="text-[13px] text-[#475569] mt-0.5">{w.codexNote}</p>
                      <p className="text-[13px] text-[#0F172A] font-medium mt-0.5 tabular-nums">
                        공격력 {formatCompactNumber(atk)}
                        {w.burstCount ? `x${w.burstCount}` : ''} · {w.traitLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEquipWeapon(w.id)}
                      disabled={equipped}
                      className={`btn-snappy min-h-[40px] px-3 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                        equipped
                          ? 'bg-[#ECFDF5] text-[#059669] border border-[#059669]/35 cursor-default'
                          : 'bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/15 hover:border-[#0F172A]/40'
                      }`}
                    >
                      {equipped ? '장착 중' : '장착'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#B45309] font-medium truncate">
                      Lv.100 마스터리 · {w.mastery.label}
                    </span>
                    <span
                      className={`font-semibold tabular-nums whitespace-nowrap ${
                        mastered ? 'text-[#059669]' : 'text-[#475569]'
                      }`}
                    >
                      {mastered ? '활성 완료' : `${pct}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        mastered ? 'bg-[#059669]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'codex' && codexSubTab === 'quests' && (
          <div className="divide-y divide-[#0F172A]/8">
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-bold text-[#0F172A]">도전과제 보상</h3>
              <span className="text-[13px] text-[#475569] tabular-nums">
                완료 {saveState.claimedMilestones.length} / {MILESTONE_QUESTS.length}
              </span>
            </div>

            {sortedQuests.map((quest) => {
              const claimed = saveState.claimedMilestones.includes(quest.id);
              const current = Math.min(quest.target, getQuestProgress(saveState, quest));
              const ready = !claimed && current >= quest.target;

              return (
                <div
                  key={quest.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium text-[#0F172A] truncate">
                      {quest.title}
                    </div>
                    <div className="text-[13px] text-[#475569] tabular-nums mt-0.5">
                      진행 {formatCompactNumber(current)} / {formatCompactNumber(quest.target)} ·{' '}
                      <span className="text-[#B45309] font-medium">
                        {formatGold(quest.rewardGold)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClaimMilestone(quest.id)}
                    disabled={!ready}
                    className={`btn-snappy min-h-[44px] min-w-[96px] px-3 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                      claimed
                        ? 'bg-[#ECFDF5] text-[#059669] cursor-default'
                        : ready
                          ? 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                          : 'bg-[#F1F5F9] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {claimed ? '수령 완료' : ready ? '보상 받기' : '진행 중'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'codex' && codexSubTab === 'monsters' && (
          <div className="divide-y divide-[#0F172A]/8">
            <div className="py-2.5 flex items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-bold text-[#0F172A]">몬스터 도감</h3>
              <span className="text-[13px] text-[#475569] tabular-nums">
                누적 {formatCompactNumber(saveState.totalKills)}마리 처치
              </span>
            </div>

            {ENEMY_VARIANTS.map((v) => {
              const kills = saveState.variantKills[v.id] ?? 0;
              const seen = kills > 0;
              return (
                <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold text-[#0F172A]">
                      {seen ? v.name : '??? (미발견)'}
                    </div>
                    <div className="text-[13px] text-[#475569] mt-0.5">
                      {seen ? v.description : '전투 중 해당 몬스터를 처치하면 정보가 기록됩니다'}
                    </div>
                  </div>
                  <span className="text-[13px] font-semibold text-[#0F172A] tabular-nums whitespace-nowrap shrink-0">
                    {formatCompactNumber(kills)} 처치
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'shop' && (
          <>
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">피버타임 즉시 가동</h3>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  15초간 자동 연사, 회전 속도, 처치 골드 2배 가속
                </p>
              </div>
              <button
                type="button"
                onClick={onTriggerFeverAd}
                disabled={isFeverActive}
                className={`btn-snappy min-h-[44px] min-w-[104px] px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                  isFeverActive
                    ? 'bg-[#F1F5F9] text-[#475569] cursor-default'
                    : 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                }`}
              >
                {isFeverActive ? '적용 중' : saveState.adFree ? '즉시 발동' : '광고 시청'}
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">긴급 보급 골드</h3>
                <p className="text-[13px] text-[#475569] mt-0.5 tabular-nums">
                  현재 맵 기준 {formatGold(supplyReward)} 즉시 지급
                </p>
              </div>
              <button
                type="button"
                onClick={onClaimSupplyBox}
                className="btn-snappy min-h-[44px] min-w-[104px] px-3.5 rounded-lg bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309] text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706]"
              >
                {saveState.adFree ? '즉시 수령' : '광고 보급'}
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">
                  광고 제거 패키지 (MVP 체험)
                </h3>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  모든 보상형 혜택을 대기 없이 즉시 수령합니다
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleAdFree}
                className={`btn-snappy min-h-[44px] min-w-[104px] px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                  saveState.adFree
                    ? 'bg-[#ECFDF5] text-[#059669] border border-[#059669]/35'
                    : 'bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/15 hover:border-[#0F172A]/40'
                }`}
              >
                {saveState.adFree ? '적용됨' : '체험 켜기'}
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">
                  오프라인 보급 정산 테스트
                </h3>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  1시간 방치 복귀 시 정산 팝업과 공식을 즉시 확인합니다
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSimulateOffline(3600)}
                className="btn-snappy min-h-[44px] min-w-[104px] px-3.5 rounded-lg bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/15 hover:border-[#0F172A]/40 text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706]"
              >
                1시간 테스트
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
