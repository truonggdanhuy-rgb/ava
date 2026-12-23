import { Bike, Check, Snowflake, Sparkles, X } from 'lucide-react';
import { MOUNT_CATALOG, MountId } from '../types/mounts';

interface MountBagModalProps {
  open: boolean;
  ownedMounts: MountId[];
  activeMount: MountId | null;
  isRidingMount: boolean;
  onClose: () => void;
  onSelectRide: (id: MountId) => void;
  onDismount: () => void;
}

export function MountBagModal({
  open,
  ownedMounts,
  activeMount,
  isRidingMount,
  onClose,
  onSelectRide,
  onDismount,
}: MountBagModalProps) {
  if (!open) return null;

  const ownedList = MOUNT_CATALOG.filter((m) => ownedMounts.includes(m.id));

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/35 p-3">
      <div className="w-full max-w-[540px] rounded-2xl border-2 border-[#E2D3B5] bg-[#FAF4E8] p-3 shadow-2xl">
        {/* Minimal Header */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2B231E] text-[#F5C451]">
              <Bike className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold text-[#3B2B1C]">Tọa kỵ</span>
          </div>

          <div className="flex items-center gap-1.5">
            {isRidingMount && (
              <button
                type="button"
                onClick={onDismount}
                className="rounded-lg bg-[#E45B5B] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#CC4747] active:scale-95"
              >
                Tháo thú cưỡi
              </button>
            )}
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#43311F] hover:bg-[#EFE1C4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Simple visual 5-per-row grid — NO preview stage, minimal copy */}
        {ownedList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6C29D] bg-white/75 py-8 text-center text-xs font-bold text-[#8A7053]">
            Chưa có tọa kỵ
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {ownedList.map((item) => {
              const ridingThis = isRidingMount && activeMount === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectRide(item.id)}
                  className={`relative flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 transition-all active:scale-95 ${
                    ridingThis
                      ? 'border-[#36A652] bg-[#EAF7ED] shadow-sm'
                      : 'border-[#E2D3B5] bg-white hover:border-[#C8942E]'
                  }`}
                >
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-white shadow-sm ring-1 ring-[#D7C4A2]"
                    style={{ background: item.swatchGradient ?? item.swatchHex }}
                  >
                    {item.kind === 'carpet' ? (
                      <Sparkles className="h-5 w-5 text-[#FDE68A]" />
                    ) : item.kind === 'stag' ? (
                      <Snowflake className="h-5 w-5 text-[#EAF7FF]" />
                    ) : (
                      <Bike className="h-5 w-5 text-white" />
                    )}
                  </div>
                  <span className="line-clamp-1 w-full text-center text-[10px] font-extrabold text-[#3B2B1C]">
                    {item.shortName}
                  </span>
                  <span
                    className={`absolute top-1 left-1 rounded px-1 text-[8.5px] font-extrabold text-white ${
                      item.tier === 'S' ? 'bg-[#8C152B]' : 'bg-[#2B231E]'
                    }`}
                  >
                    {item.tier}
                  </span>
                  {ridingThis && (
                    <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#36A652] text-white shadow-sm">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
