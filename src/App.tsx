import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BattleArena } from './components/BattleArena';
import { BottomPanel } from './components/BottomPanel';
import { OfflineModal } from './components/OfflineModal';
import { SettingsModal } from './components/SettingsModal';
import { TopHud } from './components/TopHud';
import { gameAudio } from './game/audio';
import {
  MAPS,
  MAX_MAP_LEVEL,
  MAX_WEAPON_LEVEL,
  MILESTONE_QUESTS,
  STATS,
  calculateBulkUpgrade,
  calculateOfflineSettlement,
  createInitialSaveState,
  estimateGoldPerMinute,
  formatGold,
  getMapById,
  getMapSpawnMultiplier,
  getMapUpgradeCost,
  getMaxHp,
  getQuestProgress,
  getStatUpgradeCost,
  getWeaponById,
  getWeaponUpgradeCost,
  loadSaveState,
  persistSaveState,
} from './game/data';
import { TurretGameEngine } from './game/engine';
import {
  BattleSnapshot,
  BottomTabId,
  BuyMultiplier,
  EnemyVariant,
  OfflineReport,
  SaveState,
  StatId,
} from './game/types';

export default function App() {
  const initialLoad = useMemo(() => loadSaveState(), []);
  const [saveState, setSaveState] = useState<SaveState>(initialLoad.state);
  const saveRef = useRef<SaveState>(saveState);
  saveRef.current = saveState;

  const [activeTab, setActiveTab] = useState<BottomTabId>('stats');
  const [buyMultiplier, setBuyMultiplier] = useState<BuyMultiplier>(1);
  const [showSettings, setShowSettings] = useState(false);
  const [showRetreatBanner, setShowRetreatBanner] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(() => {
    if (initialLoad.isReturning && initialLoad.elapsedSeconds >= 15) {
      const report = calculateOfflineSettlement(initialLoad.state, initialLoad.elapsedSeconds);
      return report.baseReward > 0 ? report : null;
    }
    return null;
  });

  const [snapshot, setSnapshot] = useState<BattleSnapshot>(() => {
    const maxHp = getMaxHp(initialLoad.state.stats.maxHp);
    return {
      hp: maxHp,
      maxHp,
      feverGauge: initialLoad.state.feverGauge,
      feverTimeLeft: 0,
      shockwaveCooldown: 0,
      estimatedGoldPerMin: estimateGoldPerMinute(initialLoad.state, false),
      enemyCount: 0,
      recentStolenGold: initialLoad.state.recentStolenGold,
      consecutiveLootHits: 0,
    };
  });

  const engineRef = useRef<TurretGameEngine | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  useEffect(() => {
    gameAudio.setEnabled(saveState.soundEnabled);
  }, [saveState.soundEnabled]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      persistSaveState(saveRef.current);
    }, 4000);
    const handleUnload = () => persistSaveState(saveRef.current);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
      persistSaveState(saveRef.current);
    };
  }, []);

  const handleViewportReady = useCallback(
    (container: HTMLDivElement, overlayCanvas: HTMLCanvasElement) => {
      if (engineRef.current) return;

      const engine = new TurretGameEngine(container, overlayCanvas, saveRef.current, {
        onKill: (rewardGold: number, variant: EnemyVariant, clearStolenGold: boolean) => {
          setSaveState((prev) => {
            const nextState: SaveState = {
              ...prev,
              gold: prev.gold + rewardGold,
              totalEarnedGold: prev.totalEarnedGold + rewardGold,
              totalKills: prev.totalKills + 1,
              variantKills: {
                ...prev.variantKills,
                [variant]: (prev.variantKills[variant] ?? 0) + 1,
              },
              recentStolenGold: clearStolenGold ? 0 : prev.recentStolenGold,
            };
            saveRef.current = nextState;
            engine.syncState(nextState);
            return nextState;
          });
        },
        onLootTaken: (stolenAmount: number) => {
          setSaveState((prev) => {
            const nextState: SaveState = {
              ...prev,
              gold: Math.max(0, prev.gold - stolenAmount),
              recentStolenGold: prev.recentStolenGold + stolenAmount,
            };
            saveRef.current = nextState;
            engine.syncState(nextState);
            return nextState;
          });
        },
        onFeverGaugeChange: (gauge) => {
          setSaveState((prev) => {
            if (Math.round(prev.feverGauge) === Math.round(gauge)) return prev;
            const next = { ...prev, feverGauge: Math.round(gauge) };
            saveRef.current = next;
            return next;
          });
        },
        onConsecutiveLootWarning: () => {
          setShowRetreatBanner(true);
        },
        onSnapshot: (snap) => {
          setSnapshot(snap);
        },
      });

      engineRef.current = engine;
      engine.start();

      const ro = new ResizeObserver(() => {
        engine.resize();
      });
      ro.observe(container);
      resizeObserverRef.current = ro;
    },
    []
  );

  useEffect(() => {
    return () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const commitState = useCallback(
    (
      updater: (prev: SaveState) => SaveState,
      opts?: { mapChanged?: boolean; weaponChanged?: boolean }
    ) => {
      setSaveState((prev) => {
        const next = updater(prev);
        saveRef.current = next;
        persistSaveState(next);
        engineRef.current?.syncState(next, opts?.mapChanged, opts?.weaponChanged);
        return next;
      });
    },
    []
  );

  const handleChangeMap = useCallback(
    (mapId: number) => {
      const clamped = Math.max(1, Math.min(MAPS.length, mapId));
      if (!saveRef.current.unlockedMaps.includes(clamped)) return;
      if (clamped === saveRef.current.currentMapId) return;
      const target = getMapById(clamped);
      setShowRetreatBanner(false);
      commitState((prev) => ({ ...prev, currentMapId: clamped }), { mapChanged: true });
      showToast(`${target.name} 구역으로 이동했습니다`);
    },
    [commitState, showToast]
  );

  const handleUnlockMap = useCallback(
    (mapId: number) => {
      const target = getMapById(mapId);
      const prev = saveRef.current;
      if (prev.unlockedMaps.includes(mapId)) return;
      if (prev.gold < target.unlockCost) return;

      gameAudio.playUpgrade();
      setShowRetreatBanner(false);
      commitState(
        (s) => ({
          ...s,
          gold: Math.max(0, s.gold - target.unlockCost),
          unlockedMaps: [...s.unlockedMaps, mapId],
          currentMapId: mapId,
        }),
        { mapChanged: true }
      );
      showToast(`${target.name} 구역 해금 및 이동 완료`);
    },
    [commitState, showToast]
  );

  const handleUpgradeMap = useCallback(
    (mapId: number) => {
      const target = getMapById(mapId);
      const prev = saveRef.current;
      if (!prev.unlockedMaps.includes(mapId)) return;
      const currentLv = prev.mapLevels[mapId] ?? 1;
      const bulk = calculateBulkUpgrade(
        currentLv,
        MAX_MAP_LEVEL,
        prev.gold,
        buyMultiplier,
        (lv) => getMapUpgradeCost(target, lv)
      );
      if (!bulk.canAfford || bulk.isMaxed || bulk.count <= 0) return;

      const nextLv = currentLv + bulk.count;
      const mult = getMapSpawnMultiplier(nextLv);
      gameAudio.playUpgrade();
      commitState((s) => ({
        ...s,
        gold: Math.max(0, s.gold - bulk.totalCost),
        mapLevels: {
          ...s.mapLevels,
          [mapId]: nextLv,
        },
      }));
      showToast(`${target.name} Lv.${nextLv} · 스폰 속도 x${mult.toFixed(2)}`);
    },
    [buyMultiplier, commitState, showToast]
  );

  const handleClaimMilestone = useCallback(
    (questId: string) => {
      const quest = MILESTONE_QUESTS.find((q) => q.id === questId);
      if (!quest) return;
      const prev = saveRef.current;
      if (prev.claimedMilestones.includes(questId)) return;
      if (getQuestProgress(prev, quest) < quest.target) return;

      gameAudio.playSpecialKill();
      commitState((s) => ({
        ...s,
        gold: s.gold + quest.rewardGold,
        totalEarnedGold: s.totalEarnedGold + quest.rewardGold,
        claimedMilestones: [...s.claimedMilestones, questId],
      }));
      showToast(`마일스톤 보상 ${formatGold(quest.rewardGold)} 수령`);
    },
    [commitState, showToast]
  );

  const handleUpgradeStat = useCallback(
    (statId: StatId) => {
      const stat = STATS.find((s) => s.id === statId);
      if (!stat) return;
      const prev = saveRef.current;
      const currentLv = prev.stats[statId];
      const bulk = calculateBulkUpgrade(
        currentLv,
        stat.maxLevel,
        prev.gold,
        buyMultiplier,
        (lv) => getStatUpgradeCost(stat, lv)
      );
      if (!bulk.canAfford || bulk.isMaxed || bulk.count <= 0) return;

      gameAudio.playUpgrade();
      commitState((s) => ({
        ...s,
        gold: Math.max(0, s.gold - bulk.totalCost),
        stats: {
          ...s.stats,
          [statId]: currentLv + bulk.count,
        },
      }));
      if (statId === 'autoFire' && currentLv === 0) {
        showToast('자동 발사가 해금되었습니다');
      }
    },
    [buyMultiplier, commitState, showToast]
  );

  const handleUnlockWeapon = useCallback(
    (weaponId: string) => {
      const weapon = getWeaponById(weaponId);
      const prev = saveRef.current;
      if (prev.unlockedWeapons.includes(weaponId)) return;
      if (prev.gold < weapon.unlockCost) return;

      gameAudio.playUpgrade();
      commitState(
        (s) => ({
          ...s,
          gold: Math.max(0, s.gold - weapon.unlockCost),
          unlockedWeapons: [...s.unlockedWeapons, weaponId],
          equippedWeaponId: weaponId,
        }),
        { weaponChanged: true }
      );
      showToast(`${weapon.name} 해금 및 장착 완료`);
    },
    [commitState, showToast]
  );

  const handleEquipWeapon = useCallback(
    (weaponId: string) => {
      const prev = saveRef.current;
      if (!prev.unlockedWeapons.includes(weaponId)) return;
      if (prev.equippedWeaponId === weaponId) return;

      const weapon = getWeaponById(weaponId);
      gameAudio.playUpgrade();
      commitState((s) => ({ ...s, equippedWeaponId: weaponId }), { weaponChanged: true });
      showToast(`${weapon.name} 장착 완료`);
    },
    [commitState, showToast]
  );

  const handleUpgradeWeapon = useCallback(
    (weaponId: string) => {
      const weapon = getWeaponById(weaponId);
      const prev = saveRef.current;
      if (!prev.unlockedWeapons.includes(weaponId)) return;
      const currentLv = prev.weaponLevels[weaponId] ?? 1;
      const bulk = calculateBulkUpgrade(
        currentLv,
        MAX_WEAPON_LEVEL,
        prev.gold,
        buyMultiplier,
        (lv) => getWeaponUpgradeCost(weapon, lv)
      );
      if (!bulk.canAfford || bulk.isMaxed || bulk.count <= 0) return;

      const nextLv = currentLv + bulk.count;
      const crossedMilestone = Math.floor(nextLv / 25) > Math.floor(currentLv / 25);

      gameAudio.playUpgrade();
      commitState((s) => ({
        ...s,
        gold: Math.max(0, s.gold - bulk.totalCost),
        weaponLevels: {
          ...s.weaponLevels,
          [weaponId]: nextLv,
        },
      }));

      if (nextLv >= MAX_WEAPON_LEVEL && currentLv < MAX_WEAPON_LEVEL) {
        showToast(`${weapon.name} 마스터 달성! ${weapon.mastery.label}`);
      } else if (crossedMilestone) {
        const milestone = Math.floor(nextLv / 25) * 25;
        showToast(`${weapon.name} Lv.${milestone} 돌파! 공격력 1.5배 및 탄환 진화`);
      }
    },
    [buyMultiplier, commitState, showToast]
  );

  const handleTriggerFever = useCallback(
    (viaAd: boolean) => {
      if (snapshot.feverTimeLeft > 0) return;
      engineRef.current?.activateFever();
      if (viaAd) {
        showToast(
          saveRef.current.adFree
            ? '광고 제거 혜택으로 피버타임 즉시 발동'
            : '보상형 광고(MVP)로 피버타임 발동'
        );
      } else {
        showToast('피버타임 발동! 15초간 연사·회전·골드 2배');
      }
    },
    [snapshot.feverTimeLeft, showToast]
  );

  const handleRecoverLoot = useCallback(() => {
    const stolen = saveRef.current.recentStolenGold;
    if (stolen <= 0) return;
    gameAudio.playUpgrade();
    commitState((s) => ({
      ...s,
      gold: s.gold + stolen,
      recentStolenGold: 0,
    }));
    showToast(`약탈금 ${formatGold(stolen)} 전액 복구 완료`);
  }, [commitState, showToast]);

  const handleClaimSupplyBox = useCallback(() => {
    const map = getMapById(saveRef.current.currentMapId);
    const reward = Math.max(150, map.killGold * 18);
    gameAudio.playUpgrade();
    commitState((s) => ({
      ...s,
      gold: s.gold + reward,
      totalEarnedGold: s.totalEarnedGold + reward,
    }));
    showToast(`긴급 보급 ${formatGold(reward)} 수령 완료`);
  }, [commitState, showToast]);

  const handleToggleAdFree = useCallback(() => {
    commitState((s) => ({ ...s, adFree: !s.adFree }));
    showToast(
      !saveRef.current.adFree
        ? '광고 제거 혜택이 켜졌습니다'
        : '광고 제거 혜택이 해제되었습니다'
    );
  }, [commitState, showToast]);

  const handleToggleSound = useCallback(() => {
    commitState((s) => ({ ...s, soundEnabled: !s.soundEnabled }));
  }, [commitState]);

  const handleSimulateOffline = useCallback((seconds: number) => {
    const report = calculateOfflineSettlement(saveRef.current, seconds);
    setOfflineReport(report);
  }, []);

  const handleClaimOffline = useCallback(
    (withAdBonus: boolean) => {
      if (!offlineReport) return;
      const amount = withAdBonus ? offlineReport.adReward : offlineReport.baseReward;
      setOfflineReport(null);
      if (amount > 0) {
        gameAudio.playUpgrade();
        commitState((s) => ({
          ...s,
          gold: s.gold + amount,
          totalEarnedGold: s.totalEarnedGold + amount,
          totalKills: s.totalKills + offlineReport.kills,
        }));
        showToast(`오프라인 정산 ${formatGold(amount)} 수령 완료`);
      }
    },
    [commitState, offlineReport, showToast]
  );

  const handleResetSave = useCallback(() => {
    const fresh = createInitialSaveState();
    setShowRetreatBanner(false);
    commitState(() => fresh, { mapChanged: true, weaponChanged: true });
    showToast('저장 데이터가 초기화되었습니다');
  }, [commitState, showToast]);

  const currentMap = getMapById(saveState.currentMapId);
  const equippedWeapon = getWeaponById(saveState.equippedWeaponId);
  const equippedLevel = saveState.weaponLevels[equippedWeapon.id] ?? 1;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
      <TopHud
        gold={saveState.gold}
        goldPerMin={snapshot.estimatedGoldPerMin}
        currentMap={currentMap}
        unlockedMaps={saveState.unlockedMaps}
        adFree={saveState.adFree}
        soundEnabled={saveState.soundEnabled}
        onChangeMap={handleChangeMap}
        onToggleSound={handleToggleSound}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <BattleArena
          engineRef={engineRef}
          saveState={saveState}
          equippedWeapon={equippedWeapon}
          weaponLevel={equippedLevel}
          snapshot={snapshot}
          showRetreatBanner={showRetreatBanner}
          onDismissRetreatBanner={() => setShowRetreatBanner(false)}
          onRetreatToSafeMap={() => handleChangeMap(Math.max(1, saveState.currentMapId - 1))}
          onTriggerFever={handleTriggerFever}
          onRecoverLoot={handleRecoverLoot}
          onViewportReady={handleViewportReady}
        />

        <BottomPanel
          saveState={saveState}
          activeTab={activeTab}
          buyMultiplier={buyMultiplier}
          isFeverActive={snapshot.feverTimeLeft > 0}
          onSelectTab={setActiveTab}
          onSelectMultiplier={setBuyMultiplier}
          onUpgradeStat={handleUpgradeStat}
          onUnlockWeapon={handleUnlockWeapon}
          onEquipWeapon={handleEquipWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onUnlockMap={handleUnlockMap}
          onSelectMap={handleChangeMap}
          onUpgradeMap={handleUpgradeMap}
          onClaimMilestone={handleClaimMilestone}
          onClaimSupplyBox={handleClaimSupplyBox}
          onTriggerFeverAd={() => handleTriggerFever(true)}
          onToggleAdFree={handleToggleAdFree}
          onSimulateOffline={handleSimulateOffline}
        />
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-[14%] lg:top-20 left-1/2 -translate-x-1/2 z-40 bg-[#0F172A] text-[#FFFFFF] px-4 py-2 rounded-xl text-[13px] font-semibold shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}

      {offlineReport && (
        <OfflineModal
          report={offlineReport}
          adFree={saveState.adFree}
          onClaim={handleClaimOffline}
        />
      )}

      {showSettings && (
        <SettingsModal
          saveState={saveState}
          onClose={() => setShowSettings(false)}
          onToggleSound={handleToggleSound}
          onToggleAdFree={handleToggleAdFree}
          onSimulateOffline={handleSimulateOffline}
          onResetSave={handleResetSave}
        />
      )}
    </div>
  );
}
