import { formatCompactNumber, formatDurationKo, formatGold } from '../game/data';
import { OfflineReport } from '../game/types';

interface OfflineModalProps {
  report: OfflineReport;
  adFree: boolean;
  onClaim: (withAdBonus: boolean) => void;
}

export function OfflineModal({ report, adFree, onClaim }: OfflineModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-modal-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/45 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#0F172A]/12 rounded-2xl p-5 shadow-2xl">
        <h2
          id="offline-modal-title"
          className="text-[18px] font-bold text-[#0F172A] tracking-tight"
        >
          오프라인 방치 정산
        </h2>
        <p className="text-[13px] text-[#475569] mt-1 tabular-nums">
          {formatDurationKo(report.elapsedSeconds)} 동안 {report.mapName}에서 자동 방어했습니다.
        </p>

        <div className="mt-4 divide-y divide-[#0F172A]/8 border-y border-[#0F172A]/10 text-[15px]">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[#475569]">장착 무기</span>
            <span className="font-semibold text-[#0F172A]">{report.weaponName}</span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[#475569]">자동 사격 탄환 수</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatCompactNumber(report.totalShots)}발
            </span>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[#475569]">처치한 적</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatCompactNumber(report.kills)}마리
            </span>
          </div>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-[13px] text-[#475569]">기본 정산 골드</span>
            <span
              className="text-[18px] font-bold text-[#B45309] tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {formatGold(report.baseReward)}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onClaim(false)}
            className="btn-snappy min-h-[46px] px-4 rounded-xl bg-[#F1F5F9] text-[#0F172A] border border-[#0F172A]/12 hover:bg-[#E2E8F0] text-[15px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D97706]"
          >
            받기
          </button>
          <button
            type="button"
            onClick={() => onClaim(true)}
            className="btn-snappy min-h-[46px] px-4 rounded-xl bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309] text-[15px] font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 focus-visible:outline-[#D97706]"
          >
            {adFree ? `1.5배 ${formatGold(report.adReward)}` : `광고 1.5배`}
          </button>
        </div>
      </div>
    </div>
  );
}
