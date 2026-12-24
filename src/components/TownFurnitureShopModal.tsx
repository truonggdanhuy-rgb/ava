import { useState } from 'react';
import { Armchair, Coins, Gem, ShoppingBag, Trees, X } from 'lucide-react';
import {
  FurnitureKind,
  MYSIMS_FURNITURE_CATALOG,
} from '../types/mysimsHouse';
import {
  YARD_CATALOG,
  YardFarmState,
  YardItemKind,
} from '../types/mysimsYardFarm';
import { ItemThumbnail3D } from './ItemThumbnail3D';

interface TownFurnitureShopModalProps {
  open: boolean;
  coins: number;
  gems: number;
  ownedFurniture: Partial<Record<FurnitureKind, number>>;
  yardFarm: YardFarmState;
  onClose: () => void;
  onBuyHouseFurniture: (kind: FurnitureKind) => boolean;
  onBuyYardDecor: (kind: YardItemKind) => void;
}

export function TownFurnitureShopModal({
  open,
  coins,
  gems,
  ownedFurniture,
  yardFarm,
  onClose,
  onBuyHouseFurniture,
  onBuyYardDecor,
}: TownFurnitureShopModalProps) {
  const [section, setSection] = useState<'house' | 'yard'>('house');
  const [houseFilter, setHouseFilter] = useState<'all' | 'furniture' | 'wall' | 'decor'>('all');

  if (!open) return null;

  // Read live from the single source-of-truth catalogs so every future decor update appears automatically!
  const houseItems = MYSIMS_FURNITURE_CATALOG.filter(
    (item) =>
      item.category !== 'paint' &&
      (houseFilter === 'all' || item.category === houseFilter)
  );
  const yardDecorItems = YARD_CATALOG.filter(
    (item) => item.inYardShopDecor && item.shopPrice !== null
  );

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col bg-[#FAF3E4] text-[#43311F]">
      {/* Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2D3B5] bg-[#F2E7D2] px-3 py-1.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5A7B52] text-white shadow-sm">
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-sm font-extrabold leading-tight sm:text-base">
              Tiệm Trang Trí Nội Thất
            </h1>
            <p className="hidden truncate text-[10px] font-semibold text-[#7A5E42] sm:inline">
              Nội thất nhà &amp; trang trí sân vườn
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2.5 rounded-lg border border-[#DFCFAF] bg-white px-2.5 py-1 shadow-sm">
            <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#43311F]">
              <Coins className="h-3.5 w-3.5 text-[#E39B1D]" />
              <span className="tabular-nums">{coins.toLocaleString('vi-VN')}</span>
            </span>
            <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#236D94]">
              <Gem className="h-3.5 w-3.5 text-[#37B2EC]" />
              <span className="tabular-nums">{gems.toLocaleString('vi-VN')}</span>
            </span>
          </div>

          <button
            type="button"
            aria-label="Đóng Tiệm Trang Trí Nội Thất"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#43311F] shadow-sm hover:bg-[#EFE1C4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 2 Primary Store Panels: Nội thất nhà | Nội thất sân */}
      <div className="shrink-0 border-b border-[#E5D7BE] bg-[#F7EFE0] px-3 py-2 sm:px-5">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-1.5 rounded-xl bg-[#E8DCC4] p-1">
          <button
            type="button"
            onClick={() => setSection('house')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
              section === 'house'
                ? 'bg-[#EC6D92] text-white shadow-sm'
                : 'text-[#5E4730] hover:bg-white/75'
            }`}
          >
            <Armchair className="h-3.5 w-3.5 shrink-0" />
            <span>Nội thất nhà</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('yard')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
              section === 'yard'
                ? 'bg-[#3E9E52] text-white shadow-sm'
                : 'text-[#5E4730] hover:bg-white/75'
            }`}
          >
            <Trees className="h-3.5 w-3.5 shrink-0" />
            <span>Nội thất sân</span>
          </button>
        </div>

        {/* Sub-filter tabs when browsing House furniture */}
        {section === 'house' && (
          <div className="mx-auto mt-1.5 grid max-w-md grid-cols-4 gap-1 rounded-xl bg-[#EAE0C8] p-0.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'furniture', label: 'Sàn' },
                { id: 'wall', label: 'Tường' },
                { id: 'decor', label: 'Lặt vặt' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHouseFilter(tab.id)}
                className={`rounded-lg py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                  houseFilter === tab.id
                    ? 'bg-white text-[#C2456B] shadow-sm'
                    : 'text-[#5E4730] hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Synced Item Grid (6 items/row) */}
      <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
        {section === 'house' ? (
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-3 gap-1.5 min-[560px]:grid-cols-6 sm:gap-2">
            {houseItems.map((item) => {
              const canAfford = coins >= item.price;
              const ownedCount = ownedFurniture[item.kind] ?? 0;
              return (
                <div
                  key={item.kind}
                  className="flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-[#DFCFAF] bg-white p-1.5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="aspect-square w-full overflow-hidden rounded-md bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-0.5">
                      <ItemThumbnail3D
                        spec={{
                          kind: 'furniture',
                          furnitureKind: item.kind,
                          color: item.defaultColor,
                          category: item.category,
                          isRug: item.isRug,
                        }}
                        alt={item.name}
                        className="h-full w-full"
                        fallback={
                          <span
                            className="h-6 w-6 rounded-full border border-[#8E7655]"
                            style={{ backgroundColor: item.defaultColor }}
                          />
                        }
                      />
                    </div>
                    <div className="flex items-start justify-between gap-1">
                      <span className="line-clamp-2 text-[10px] font-extrabold leading-tight text-[#43311F]">
                        {item.name}
                      </span>
                      <span
                        className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-[#8E7655]"
                        style={{ backgroundColor: item.defaultColor }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-0.5 text-[8px] font-bold">
                      <span className="rounded bg-[#F3E9D6] px-1 py-0.5 text-[#6B5038]">
                        {item.category === 'wall'
                          ? 'Tường'
                          : item.category === 'decor'
                          ? 'Lặt vặt'
                          : 'Sàn'}
                      </span>
                      {item.sittable && (
                        <span className="rounded bg-[#E3F5E7] px-1 py-0.5 text-[#246E36]">
                          Ngồi
                        </span>
                      )}
                      {ownedCount > 0 && (
                        <span className="rounded bg-[#E8F5FD] px-1 py-0.5 text-[#1E6E99]">
                          x{ownedCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyHouseFurniture(item.kind)}
                    className={`flex items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-extrabold tabular-nums transition-colors ${
                      canAfford
                        ? 'bg-[#EC6D92] text-white hover:bg-[#D9597F] active:scale-95'
                        : 'cursor-not-allowed bg-[#EAE2D3] text-[#9A8B77]'
                    }`}
                  >
                    <Coins className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{item.price.toLocaleString('vi-VN')}</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-[1440px] grid-cols-3 gap-1.5 min-[540px]:grid-cols-6 sm:gap-2">
            {yardDecorItems.map((item) => {
              const price = item.shopPrice ?? 0;
              const ok = coins >= price;
              const owned = yardFarm.bag[item.kind] ?? 0;
              return (
                <button
                  key={item.kind}
                  type="button"
                  disabled={!ok}
                  title={item.name}
                  aria-label={`Mua ${item.name} giá ${price} xu`}
                  onClick={() => onBuyYardDecor(item.kind)}
                  className={`group flex flex-col gap-1.5 rounded-xl border bg-white p-1.5 shadow-sm transition-transform ${
                    ok
                      ? 'cursor-pointer border-[#DFCEB2] hover:-translate-y-0.5 hover:border-[#EA8B43] active:scale-95'
                      : 'cursor-not-allowed border-[#E6DAC4] opacity-65'
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                    <ItemThumbnail3D
                      spec={{ kind: 'yardItem', yardKind: item.kind }}
                      alt={item.name}
                      className="h-full w-full"
                    />
                    {owned > 0 && (
                      <span className="absolute top-1 right-1 rounded bg-[#4B3723]/85 px-1 py-0.5 text-[9px] font-black leading-none text-white tabular-nums">
                        x{owned}
                      </span>
                    )}
                  </div>
                  <div
                    className={`flex w-full items-center justify-center gap-1 rounded-lg py-1 text-[10.5px] font-extrabold tabular-nums transition-colors ${
                      ok
                        ? 'bg-[#EA8B43] text-white group-hover:bg-[#D57731]'
                        : 'bg-[#E6DAC4] text-[#8E785D]'
                    }`}
                  >
                    <Coins className="h-3 w-3 shrink-0" />
                    <span>{price.toLocaleString('vi-VN')} xu</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
