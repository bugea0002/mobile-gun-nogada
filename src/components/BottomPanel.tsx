import { Check, Lock } from 'lucide-react';
import {
  MAPS,
  MAX_WEAPON_LEVEL,
  STATS,
  WEAPONS,
  calculateBulkUpgrade,
  formatCompactNumber,
  formatGold,
  getStatUpgradeCost,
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
  onSelectMap: (mapId: number) => void;
  onClaimSupplyBox: () => void;
  onTriggerFeverAd: () => void;
  onToggleAdFree: () => void;
  onSimulateOffline: (seconds: number) => void;
}

const TABS: { id: BottomTabId; label: string }[] = [
  { id: 'stats', label: '스탯' },
  { id: 'weapons', label: '무기' },
  { id: 'maps', label: '맵' },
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
  onSelectMap,
  onClaimSupplyBox,
  onTriggerFeverAd,
  onToggleAdFree,
  onSimulateOffline,
}: BottomPanelProps) {
  const showBulkToggle = activeTab === 'stats' || activeTab === 'weapons';
  const currentMap = MAPS.find((m) => m.id === saveState.currentMapId) ?? MAPS[0];
  const supplyReward = Math.max(150, currentMap.killGold * 18);

  return (
    <aside
      aria-label="성장 및 관리 패널"
      className="flex-[38_1_0%] min-h-0 lg:flex-none lg:h-full lg:w-[440px] xl:w-[480px] shrink-0 bg-[#FFFFFF] border-t lg:border-t-0 lg:border-l border-[#0F172A]/10 flex flex-col overflow-hidden"
    >
      {/* Tab Navigation Row */}
      <div className="shrink-0 px-3 sm:px-4 pt-2 pb-2 border-b border-[#0F172A]/10 flex flex-col gap-2">
        <nav aria-label="하단 메뉴" className="grid grid-cols-4 gap-1.5">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`btn-snappy min-h-[40px] px-2 rounded-lg text-[15px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]'
                }`}
              >
                {tab.label}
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
                    {stat.formatValue(level)}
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
            const atk = getWeaponAtk(weapon, level);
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
                    {weapon.burstCount ? `x${weapon.burstCount}` : ''} · 탄창 {weapon.magazine}발 ·{' '}
                    {weapon.reloadTime}초
                  </p>
                  <p className="text-[13px] text-[#B45309] font-medium mt-0.5 truncate">
                    {weapon.traitLabel}
                    {isUnlocked && nextMilestone && ` · Lv.${nextMilestone} 1.5배 돌파`}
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
            const isCurrent = saveState.currentMapId === map.id;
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
                    <span className="text-[13px] text-[#475569] whitespace-nowrap">
                      {map.recommendedTier}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569] mt-0.5 tabular-nums truncate">
                    체력 {formatCompactNumber(map.mobHp)} · 스폰 {map.spawnInterval}초 · 처치{' '}
                    {formatGold(map.killGold)}
                  </p>
                  <p className="text-[13px] text-[#DC2626] font-medium mt-0.5 tabular-nums truncate">
                    피격 약탈 {Math.round(map.lootRate * 100)}% (상한 {formatGold(map.lootCap)})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMap(map.id)}
                  disabled={isCurrent}
                  className={`btn-snappy min-h-[44px] min-w-[84px] px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D97706] ${
                    isCurrent
                      ? 'bg-[#ECFDF5] text-[#059669] border border-[#059669]/35 cursor-default'
                      : 'bg-[#0F172A] text-[#FFFFFF] hover:bg-[#1E293B]'
                  }`}
                >
                  {isCurrent ? '진행 중' : '이동'}
                </button>
              </div>
            );
          })}

        {activeTab === 'shop' && (
          <>
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">
                  피버타임 즉시 가동
                </h3>
                <p className="text-[13px] text-[#475569] mt-0.5">
                  15초간 무한 탄창 · 연사, 회전, 골드 2배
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
                  오프라인 탄창 정산 테스트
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
