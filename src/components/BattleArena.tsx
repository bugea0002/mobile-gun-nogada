import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Flame, RotateCcw, X } from 'lucide-react';
import { formatGold } from '../game/data';
import { TurretGameEngine } from '../game/engine';
import { BattleSnapshot, SaveState, WeaponData } from '../game/types';

interface BattleArenaProps {
  engineRef: React.MutableRefObject<TurretGameEngine | null>;
  saveState: SaveState;
  equippedWeapon: WeaponData;
  weaponLevel: number;
  snapshot: BattleSnapshot;
  showRetreatBanner: boolean;
  onDismissRetreatBanner: () => void;
  onRetreatToSafeMap: () => void;
  onTriggerFever: (viaAd: boolean) => void;
  onRecoverLoot: () => void;
  onViewportReady: (container: HTMLDivElement, overlayCanvas: HTMLCanvasElement) => void;
}

export function BattleArena({
  engineRef,
  saveState,
  equippedWeapon,
  weaponLevel,
  snapshot,
  showRetreatBanner,
  onDismissRetreatBanner,
  onRetreatToSafeMap,
  onTriggerFever,
  onRecoverLoot,
  onViewportReady,
}: BattleArenaProps) {
  const webglMountRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasTapped, setHasTapped] = useState(false);

  useEffect(() => {
    const mountEl = webglMountRef.current;
    const overlayEl = overlayCanvasRef.current;
    if (!mountEl || !overlayEl) return;
    onViewportReady(mountEl, overlayEl);
  }, [onViewportReady]);

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasTapped) setHasTapped(true);
    engineRef.current?.handleManualTap(e.clientX, e.clientY);
  };

  const isFeverActive = snapshot.feverTimeLeft > 0;
  const isFeverReady = snapshot.feverGauge >= 100;
  const autoUnlocked = saveState.stats.autoFire > 0;

  return (
    <section
      aria-label="3D 전투 영역"
      className="relative flex-[50_1_0%] min-h-0 lg:h-full lg:flex-1 w-full overflow-hidden bg-[#F8FAFC] select-none"
    >
      {/* Dedicated WebGL Mount Container (isolated from React HUD siblings) */}
      <div
        ref={webglMountRef}
        onPointerDown={handleArenaPointerDown}
        className="w-full h-full cursor-crosshair touch-none"
      />

      {/* Transparent 2D Overlay for projected damage numbers, enemy HP bars & lock-on reticle */}
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
      />

      {/* Top-left clean unboxed status readout */}
      <div className="pointer-events-none absolute top-3 left-3 sm:left-4 flex flex-col gap-0.5">
        <div className="text-[13px] font-semibold text-[#0F172A] tabular-nums">
          {equippedWeapon.name} Lv.{weaponLevel} · 체력 {snapshot.hp}/{snapshot.maxHp}
          {snapshot.shockwaveCooldown > 0 && (
            <span className="text-[#DC2626]">
              {' '}
              · 충격파 {Math.ceil(snapshot.shockwaveCooldown)}초
            </span>
          )}
        </div>
        <div className="text-[13px] text-[#475569] tabular-nums">
          {autoUnlocked ? '자동 사격 가동 중 · 탭 시 추가 발사' : '화면을 탭해 수동 발사하세요'}
        </div>
      </div>

      {/* Subtle tap prompt before first click */}
      {!hasTapped && !autoUnlocked && (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center">
          <span className="text-[13px] font-semibold text-[#B45309] bg-[#FFFFFF]/95 px-3.5 py-1.5 rounded-lg border border-[#D97706]/35 shadow-sm">
            전투 화면을 탭하여 발사
          </span>
        </div>
      )}

      {/* Consecutive Loot Warning Toast Banner (solid light surface, zero backdrop-blur) */}
      {showRetreatBanner && saveState.currentMapId > 1 && (
        <div
          role="alert"
          className="absolute top-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-20 bg-[#FFFFFF] border border-[#DC2626]/40 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-md max-w-md"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span className="text-[13px] font-semibold text-[#0F172A] truncate">
              연속 약탈 발생! 하위 안전 맵으로 이동할까요?
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRetreatToSafeMap}
              className="btn-snappy px-3 py-1.5 min-h-[36px] rounded-lg bg-[#DC2626] text-[#FFFFFF] text-[13px] font-semibold whitespace-nowrap hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-[#D97706]"
            >
              안전 이동
            </button>
            <button
              type="button"
              onClick={onDismissRetreatBanner}
              aria-label="경고 닫기"
              className="btn-snappy p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#0F172A]/6"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom-left Floating Button: Fever Time */}
      <div className="absolute bottom-3 left-3 sm:left-4 z-10">
        <button
          type="button"
          onClick={() => onTriggerFever(!isFeverReady)}
          disabled={isFeverActive}
          className={`btn-snappy min-h-[44px] px-3.5 py-2 rounded-xl border text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap tabular-nums shadow-sm focus-visible:outline-2 focus-visible:outline-[#D97706] ${
            isFeverActive
              ? 'bg-[#D97706] text-[#FFFFFF] border-[#B45309] cursor-default'
              : isFeverReady
                ? 'bg-[#D97706] text-[#FFFFFF] border-[#B45309] hover:bg-[#B45309]'
                : 'bg-[#FFFFFF] text-[#0F172A] border-[#0F172A]/15 hover:border-[#D97706]'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" />
          {isFeverActive ? (
            <span>피버 {snapshot.feverTimeLeft.toFixed(1)}초</span>
          ) : isFeverReady ? (
            <span>피버 발동</span>
          ) : (
            <span>
              피버 {snapshot.feverGauge}% · {saveState.adFree ? '즉시' : '광고'}
            </span>
          )}
        </button>
      </div>

      {/* Bottom-right Conditional Floating Button: Stolen Gold Recovery */}
      {snapshot.recentStolenGold > 0 && (
        <div className="absolute bottom-3 right-3 sm:right-4 z-10">
          <button
            type="button"
            onClick={onRecoverLoot}
            className="btn-snappy min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#DC2626]/45 text-[#0F172A] hover:bg-[#FEF2F2] text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap tabular-nums shadow-sm focus-visible:outline-2 focus-visible:outline-[#D97706]"
          >
            <RotateCcw className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>
              {formatGold(snapshot.recentStolenGold)} 복구 ({saveState.adFree ? '무료' : '광고'})
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
