import { ChevronLeft, ChevronRight, Settings, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { MAPS, formatGold } from '../game/data';
import { MapData } from '../game/types';

interface TopHudProps {
  gold: number;
  goldPerMin: number;
  currentMap: MapData;
  unlockedMaps: number[];
  adFree: boolean;
  soundEnabled: boolean;
  onChangeMap: (mapId: number) => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export function TopHud({
  gold,
  goldPerMin,
  currentMap,
  unlockedMaps,
  adFree,
  soundEnabled,
  onChangeMap,
  onToggleSound,
  onOpenSettings,
}: TopHudProps) {
  const prevMapId = currentMap.id - 1;
  const nextMapId = currentMap.id + 1;
  const canGoPrev = prevMapId >= 1 && unlockedMaps.includes(prevMapId);
  const canGoNext = nextMapId <= MAPS.length && unlockedMaps.includes(nextMapId);

  return (
    <header className="shrink-0 h-[12%] min-h-[76px] lg:h-[68px] lg:min-h-[68px] bg-[#FFFFFF] border-b border-[#0F172A]/10 px-3 sm:px-5 flex items-center justify-between gap-3">
      {/* Left: Gold & Gold/min */}
      <div className="min-w-0 flex flex-col justify-center">
        <div className="flex items-baseline gap-2">
          <span
            className="text-[18px] font-bold tracking-tight text-[#B45309] tabular-nums whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {formatGold(gold)}
          </span>
          {adFree && (
            <ShieldCheck
              className="w-4 h-4 text-[#059669] shrink-0 self-center"
              aria-label="광고 제거 적용됨"
            />
          )}
        </div>
        <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
          {formatGold(goldPerMin)} /분
        </span>
      </div>

      {/* Center: Unlocked Map Switcher */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => canGoPrev && onChangeMap(prevMapId)}
          disabled={!canGoPrev}
          aria-label="이전 안전 맵으로 이동"
          className="btn-snappy min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#0F172A] hover:bg-[#0F172A]/6 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#D97706]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center min-w-[96px] sm:min-w-[120px]">
          <span className="text-[15px] font-semibold text-[#0F172A] whitespace-nowrap leading-tight">
            {currentMap.name}
          </span>
          <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap leading-tight">
            맵 {currentMap.id} / {MAPS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => canGoNext && onChangeMap(nextMapId)}
          disabled={!canGoNext}
          aria-label="다음 해금된 맵으로 이동"
          className="btn-snappy min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#0F172A] hover:bg-[#0F172A]/6 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#D97706]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Right: Utility Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
          className="btn-snappy min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#0F172A]/6 focus-visible:outline-2 focus-visible:outline-[#D97706]"
        >
          {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="설정 열기"
          className="btn-snappy min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#0F172A]/6 focus-visible:outline-2 focus-visible:outline-[#D97706]"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
