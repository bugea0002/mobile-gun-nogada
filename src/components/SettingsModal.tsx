import { useState } from 'react';
import { X } from 'lucide-react';
import { formatCompactNumber, formatGold } from '../game/data';
import { SaveState } from '../game/types';

interface SettingsModalProps {
  saveState: SaveState;
  onClose: () => void;
  onToggleSound: () => void;
  onToggleAdFree: () => void;
  onSimulateOffline: (seconds: number) => void;
  onResetSave: () => void;
}

export function SettingsModal({
  saveState,
  onClose,
  onToggleSound,
  onToggleAdFree,
  onSimulateOffline,
  onResetSave,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/45 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#0F172A]/12 rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="settings-modal-title"
            className="text-[18px] font-bold text-[#0F172A] tracking-tight"
          >
            게임 설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="btn-snappy min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#0F172A]/6"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-[#0F172A]/8 border-y border-[#0F172A]/10">
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[#475569]">누적 처치 · 누적 골드</span>
            <span className="text-[13px] font-semibold text-[#0F172A] tabular-nums">
              {formatCompactNumber(saveState.totalKills)}마리 ·{' '}
              {formatGold(saveState.totalEarnedGold)}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[15px] font-medium text-[#0F172A]">효과음</span>
            <button
              type="button"
              onClick={onToggleSound}
              className={`btn-snappy min-h-[40px] px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap ${
                saveState.soundEnabled
                  ? 'bg-[#0F172A] text-[#FFFFFF]'
                  : 'bg-[#F1F5F9] text-[#475569] border border-[#0F172A]/12'
              }`}
            >
              {saveState.soundEnabled ? '켜짐' : '꺼짐'}
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[15px] font-medium text-[#0F172A]">광고 제거 체험</span>
            <button
              type="button"
              onClick={onToggleAdFree}
              className={`btn-snappy min-h-[40px] px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap ${
                saveState.adFree
                  ? 'bg-[#059669] text-[#FFFFFF]'
                  : 'bg-[#F1F5F9] text-[#475569] border border-[#0F172A]/12'
              }`}
            >
              {saveState.adFree ? '적용 중' : '미적용'}
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[15px] font-medium text-[#0F172A]">오프라인 정산 확인</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSimulateOffline(1800);
              }}
              className="btn-snappy min-h-[40px] px-3.5 rounded-lg bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/15 hover:border-[#0F172A]/40 text-[13px] font-semibold whitespace-nowrap"
            >
              30분 시뮬레이션
            </button>
          </div>
        </div>

        <div className="mt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-snappy w-full min-h-[44px] rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#DC2626]/30 hover:bg-[#FEE2E2] text-[15px] font-semibold"
            >
              저장 데이터 초기화
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="btn-snappy flex-1 min-h-[44px] rounded-xl bg-[#F1F5F9] text-[#0F172A] border border-[#0F172A]/12 text-[15px] font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSave();
                  onClose();
                }}
                className="btn-snappy flex-1 min-h-[44px] rounded-xl bg-[#DC2626] text-[#FFFFFF] text-[15px] font-semibold"
              >
                초기화 확정
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
