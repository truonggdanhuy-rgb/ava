import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Clock,
  Coins,
  Flame,
  Grid3X3,
  HeartPulse,
  Home,
  Move,
  Package,
  Plus,
  RefreshCw,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Sprout,
  Trash2,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import {
  ANIMAL_PRODUCT_SELL_PRICES,
  ANIMAL_SPECS,
  canFulfillDeliveryOrder,
  CoopItemKind,
  CROP_CATALOG,
  CropKind,
  DEFAULT_EXTERIOR_STYLE,
  DEFAULT_OWNED_EXTERIOR,
  DISH_BAG_STEP,
  DISH_CATALOG,
  DISH_CATALOG_MAP,
  DishKind,
  ExteriorCatalogEntry,
  FarmAnimal,
  FarmAnimalSpecies,
  FarmSupplyKind,
  FEED_DURATION_MS,
  FENCE_STYLE_CATALOG,
  FenceStyleId,
  formatCountdown,
  formatShortDuration,
  GATE_STYLE_CATALOG,
  GateStyleId,
  getAllDishesSellValue,
  getAllProductsSellValue,
  getCoopSpecies,
  getCropSpec,
  getCropStage,
  getNextDishBagUpgradePrice,
  getNextPotPrice,
  getProductCount,
  getProductLabel,
  getTotalDishCount,
  getTotalPotCount,
  getYardCatalogItem,
  hasIngredientsForDish,
  isCoopKind,
  MAX_DISH_BAG_CAPACITY,
  MAX_STOVE_SLOTS,
  MAX_TERRACOTTA_POTS,
  PlacedYardItem,
  SellableProductKind,
  SIGN_STYLE_CATALOG,
  SignStyleId,
  StoredYardCoop,
  StoredYardPot,
  SUPPLY_PRICES,
  YARD_CATALOG,
  YardFarmState,
  YardFarmSupplies,
  YardItemKind,
} from '../types/mysimsYardFarm';
import { ItemThumbnail3D } from './ItemThumbnail3D';

/* ============================================================================
 * 1. YARD FURNITURE & EDIT DRAWER (Top-left on yard screen)
 *    - Strictly 2 tabs: "Nội thất sân" & "Sửa sân"
 *    - NO Shop tab (Shop is the physical Trụ Shop Sân Vườn on the right sidewalk)
 * ============================================================================ */

interface YardFurnitureDrawerProps {
  open: boolean;
  yardFarm: YardFarmState;
  yardMode: 'play' | 'build';
  selectedItem: PlacedYardItem | null;
  gridSnap: boolean;
  onClose: () => void;
  onChangeYardMode: (mode: 'play' | 'build') => void;
  onStartPlaceFromBag: (kind: YardItemKind) => void;
  onStartPlaceStoredCoop: (coop: StoredYardCoop) => void;
  onStartPlaceStoredPot: (pot: StoredYardPot) => void;
  onStartMoveSelected: () => void;
  onRotateSelected: () => void;
  onStoreSelected: () => void;
  onToggleGridSnap: () => void;
}

export function YardFurnitureDrawer({
  open,
  yardFarm,
  yardMode,
  selectedItem,
  gridSnap,
  onClose,
  onChangeYardMode,
  onStartPlaceFromBag,
  onStartPlaceStoredCoop,
  onStartPlaceStoredPot,
  onStartMoveSelected,
  onRotateSelected,
  onStoreSelected,
  onToggleGridSnap,
}: YardFurnitureDrawerProps) {
  const [tab, setTab] = useState<'bag' | 'edit'>('bag');

  useEffect(() => {
    if (open && yardMode === 'build' && selectedItem) {
      setTab('edit');
    }
  }, [open, yardMode, selectedItem]);

  if (!open) return null;

  const bagEntries = YARD_CATALOG.filter(
    (c) => !c.isCoop && (yardFarm.bag[c.kind] ?? 0) > 0
  ).map((c) => ({ catalog: c, count: yardFarm.bag[c.kind] ?? 0 }));

  const hasAnyStored =
    bagEntries.length > 0 ||
    yardFarm.storedCoops.length > 0 ||
    yardFarm.storedPots.length > 0;
  const selectedCat = selectedItem ? getYardCatalogItem(selectedItem.kind) : null;
  const nowMs = Date.now();

  return (
    <div className="pointer-events-auto absolute left-3 top-[60px] z-20 flex h-[min(70vh,520px)] w-[min(95vw,660px)] flex-col overflow-hidden rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF3E4]/96 text-xs text-[#43311F] shadow-2xl sm:left-4">
      <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#E5D7BE] bg-[#F2E7D2] p-2">
        <div className="grid flex-1 grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setTab('bag')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-extrabold transition-colors ${
              tab === 'bag'
                ? 'bg-[#4B3723] text-white shadow-sm'
                : 'bg-white/75 text-[#5E4730] hover:bg-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Nội thất sân</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('edit');
              onChangeYardMode('build');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-extrabold transition-colors ${
              tab === 'edit'
                ? 'bg-[#2996CE] text-white shadow-sm'
                : 'bg-white/75 text-[#5E4730] hover:bg-white'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span>Sửa sân</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="Đóng bảng sân"
          onClick={onClose}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6D6B7] text-[#43311F] hover:bg-[#DAC59D]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'bag' ? (
          !hasAnyStored ? (
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-[#CDB892] bg-white/70 py-6 text-center">
              <Package className="h-6 w-6 text-[#9C8261]" />
              <div className="text-[11px] font-bold text-[#7A6043]">Trống</div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 min-[540px]:grid-cols-6 sm:gap-2">
              {yardFarm.storedCoops.map((coop) => {
                const cat = getYardCatalogItem(coop.kind);
                const sp = getCoopSpecies(coop.kind);
                const cap = ANIMAL_SPECS[sp].coopCapacity;
                return (
                  <button
                    key={coop.uid}
                    type="button"
                    title={cat.name}
                    onClick={() => {
                      onChangeYardMode('build');
                      onStartPlaceStoredCoop(coop);
                      onClose();
                    }}
                    className="flex flex-col items-center gap-1 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1 text-center shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'yardItem', yardKind: coop.kind }}
                        alt={cat.name}
                        className="h-full w-full"
                      />
                      <span className="absolute top-1 right-1 rounded bg-[#2E8F46] px-1 py-0.5 text-[8.5px] font-extrabold leading-none text-white shadow-sm">
                        {coop.animals.length}/{cap}
                      </span>
                    </div>
                    <span className="line-clamp-1 w-full px-0.5 text-[9.5px] font-bold leading-tight text-[#43311F]">
                      {cat.name}
                    </span>
                  </button>
                );
              })}

              {yardFarm.storedPots.map((pot) => {
                const spec = getCropSpec(pot.crop.kind);
                const ready = getCropStage(pot.crop, nowMs) === 'mature';
                return (
                  <button
                    key={pot.uid}
                    type="button"
                    title={`Chậu · ${spec.name}`}
                    onClick={() => {
                      onChangeYardMode('build');
                      onStartPlaceStoredPot(pot);
                      onClose();
                    }}
                    className="flex flex-col items-center gap-1 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1 text-center shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'crop', cropKind: pot.crop.kind }}
                        alt={`Chậu ${spec.name}`}
                        className="h-full w-full"
                      />
                      <span
                        className={`absolute top-1 right-1 rounded px-1 py-0.5 text-[8.5px] font-extrabold leading-none text-white shadow-sm ${
                          ready ? 'bg-[#EA8B43]' : 'bg-[#2E8F46]'
                        }`}
                      >
                        {ready ? 'Chín' : 'Lớn'}
                      </span>
                    </div>
                    <span className="line-clamp-1 w-full px-0.5 text-[9.5px] font-bold leading-tight text-[#43311F]">
                      {spec.name}
                    </span>
                  </button>
                );
              })}

              {bagEntries.map(({ catalog, count }) => (
                <button
                  key={catalog.kind}
                  type="button"
                  title={catalog.name}
                  onClick={() => {
                    onChangeYardMode('build');
                    onStartPlaceFromBag(catalog.kind);
                    onClose();
                  }}
                  className="flex flex-col items-center gap-1 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1 text-center shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                    <ItemThumbnail3D
                      spec={{ kind: 'yardItem', yardKind: catalog.kind }}
                      alt={catalog.name}
                      className="h-full w-full"
                    />
                    <span className="absolute top-1 right-1 rounded bg-[#2E8F46] px-1 py-0.5 text-[8.5px] font-extrabold leading-none text-white shadow-sm">
                      x{count}
                    </span>
                  </div>
                  <span className="line-clamp-1 w-full px-0.5 text-[9.5px] font-bold leading-tight text-[#43311F]">
                    {catalog.name}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2">

            {selectedItem && selectedCat ? (
              <div className="space-y-2 rounded-xl border border-[#C2DFF2] bg-white p-2.5 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F5EFE0] p-1">
                    <ItemThumbnail3D
                      spec={{ kind: 'yardItem', yardKind: selectedItem.kind }}
                      alt={selectedCat.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold text-[#43311F]">
                      {selectedCat.name}
                    </div>
                    {(isCoopKind(selectedItem.kind) ||
                      selectedItem.crop ||
                      selectedItem.kind !== 'terracotta-pot') && (
                      <div className="text-[10.5px] font-semibold text-[#7A6043]">
                        {isCoopKind(selectedItem.kind)
                          ? `Đang nuôi ${selectedItem.animals?.length ?? 0}/${ANIMAL_SPECS[getCoopSpecies(selectedItem.kind as CoopItemKind)].coopCapacity} con`
                          : selectedItem.crop
                          ? `Đang trồng: ${getCropSpec(selectedItem.crop.kind).name}`
                          : selectedCat.shortDesc}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onStartMoveSelected();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[#2996CE] py-2 text-[11px] font-extrabold text-white hover:bg-[#2284B6]"
                  >
                    <Move className="h-3.5 w-3.5" />
                    <span>Di chuyển</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRotateSelected}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[#EFE3C8] py-2 text-[11px] font-extrabold text-[#4B3723] hover:bg-[#E2D0AC]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Xoay 45°</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStoreSelected}
                    className="flex items-center justify-center gap-1 rounded-xl bg-[#F4D6D6] py-2 text-[11px] font-extrabold text-[#A53434] hover:bg-[#ECC0C0]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Cất túi</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#CDB892] bg-white/70 p-3 text-center text-[11px] font-semibold text-[#7A6043]">
                Chưa chọn món đồ nào trên sân.
              </div>
            )}

            <button
              type="button"
              onClick={onToggleGridSnap}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-[11px] font-extrabold transition-colors ${
                gridSnap
                  ? 'border-[#36A652] bg-[#EDF9F0] text-[#216E34]'
                  : 'border-[#D9C7A6] bg-white text-[#5E4730]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Grid3X3 className="h-3.5 w-3.5" />
                <span>Hút lưới khi đặt</span>
              </span>
              <span>{gridSnap ? 'Bật' : 'Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeYardMode('play');
                onClose();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#36A652] py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#2E8F46]"
            >
              <Check className="h-4 w-4" />
              <span>Xong sửa sân</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. SHOP SÂN VƯỜN MODAL (Opened from Trụ Shop Sân Vườn on right sidewalk)
 *    - Sells terracotta pots (max 24), Vật tư nông trại (Thức ăn gà, Thức ăn bò sữa, Thuốc thú y) & yard decor
 * ============================================================================ */

interface YardShopModalProps {
  open: boolean;
  coins: number;
  yardFarm: YardFarmState;
  onClose: () => void;
  onBuyPot: () => void;
  onBuySupply: (kind: FarmSupplyKind, qty: number) => void;
  onBuyDecor: (kind: YardItemKind) => void;
}

export function YardShopModal({
  open,
  coins,
  yardFarm,
  onClose,
  onBuyPot,
  onBuySupply,
  onBuyDecor,
}: YardShopModalProps) {
  const [shopTab, setShopTab] = useState<'supplies' | 'decor'>('supplies');

  if (!open) return null;

  const totalPots = getTotalPotCount(yardFarm);
  const nextPotPrice = getNextPotPrice(yardFarm);
  const decorItems = YARD_CATALOG.filter((c) => c.inYardShopDecor && c.shopPrice !== null);

  const supplyCards: Array<{
    kind: FarmSupplyKind;
    title: string;
    desc: string;
    unit: string;
    count: number;
    accent: string;
    btnClass: string;
    qtys: number[];
  }> = [
    {
      kind: 'chickenFeed',
      title: 'Thức ăn gà',
      desc: 'No 2g',
      unit: 'túi',
      count: yardFarm.supplies.chickenFeed,
      accent: 'text-[#B45309]',
      btnClass: 'bg-[#D9822B] text-white hover:bg-[#BF6E1E]',
      qtys: [1, 5, 10],
    },
    {
      kind: 'cowFeed',
      title: 'Thức ăn bò sữa',
      desc: 'No 2g',
      unit: 'túi',
      count: yardFarm.supplies.cowFeed,
      accent: 'text-[#2E8F46]',
      btnClass: 'bg-[#36A652] text-white hover:bg-[#2E8F46]',
      qtys: [1, 5, 10],
    },
    {
      kind: 'medicine',
      title: 'Thuốc thú y',
      desc: 'Chữa bệnh',
      unit: 'lọ',
      count: yardFarm.supplies.medicine,
      accent: 'text-[#0E8A8A]',
      btnClass: 'bg-[#1D9A9A] text-white hover:bg-[#178080]',
      qtys: [1, 3],
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-2.5 sm:p-4">
      <div className="flex h-[min(86vh,540px)] w-[min(95vw,760px)] flex-col overflow-hidden rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Compact Green Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#3E9E52] px-3 py-2 text-white">
          <div className="flex min-w-0 items-center gap-2">
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <h2 className="truncate text-sm font-black tracking-tight sm:text-base">
              Shop Sân Vườn
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-white/18 px-2 py-1 text-xs font-black tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#FFE066]" />
              <span>{coins.toLocaleString('vi-VN')}</span>
            </div>
            <button
              type="button"
              aria-label="Đóng Shop Sân Vườn"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs: Vật tư nông trại | Trang trí sân vườn */}
        <div className="shrink-0 border-b border-[#E5D7BE] bg-[#F2E7D2] px-3 py-1.5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E4D6BA] p-0.5">
            <button
              type="button"
              onClick={() => setShopTab('supplies')}
              className={`rounded-lg py-1.5 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                shopTab === 'supplies'
                  ? 'bg-white text-[#255C32] shadow-sm'
                  : 'text-[#5E4730] hover:text-[#3E2D1C]'
              }`}
            >
              Vật tư nông trại
            </button>
            <button
              type="button"
              onClick={() => setShopTab('decor')}
              className={`rounded-lg py-1.5 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                shopTab === 'decor'
                  ? 'bg-white text-[#255C32] shadow-sm'
                  : 'text-[#5E4730] hover:text-[#3E2D1C]'
              }`}
            >
              Trang trí sân vườn
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
          {shopTab === 'supplies' ? (
            <div className="space-y-2.5">
              {/* Compact Terracotta Pot Row (no description text) */}
              <div className="flex items-center gap-2.5 rounded-xl border border-[#D9B896] bg-white px-2.5 py-2 shadow-sm">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                  <ItemThumbnail3D
                    spec={{ kind: 'yardItem', yardKind: 'terracotta-pot' }}
                    alt="Chậu đất nung"
                    className="h-full w-full"
                  />
                </div>

                <div className="flex min-w-0 flex-1 items-baseline gap-2">
                  <span className="truncate text-xs font-black text-[#43311F] sm:text-sm">
                    Chậu đất nung
                  </span>
                  <span className="shrink-0 text-[11px] font-bold text-[#7A6043] tabular-nums">
                    {totalPots}/{MAX_TERRACOTTA_POTS}
                  </span>
                </div>

                <div className="shrink-0">
                  {nextPotPrice === null ? (
                    <button
                      type="button"
                      disabled
                      className="rounded-lg bg-[#E4D7BF] px-3 py-1.5 text-[11px] font-extrabold text-[#7B6449]"
                    >
                      24/24
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={coins < nextPotPrice}
                      onClick={onBuyPot}
                      className={`flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-extrabold shadow-sm transition-colors tabular-nums ${
                        coins >= nextPotPrice
                          ? 'bg-[#C8754F] text-white hover:bg-[#B2613D]'
                          : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>{nextPotPrice.toLocaleString('vi-VN')} xu</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Farm Supplies (keep concise descriptions) */}
              <div className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-3">
                {supplyCards.map((s) => (
                  <div
                    key={s.kind}
                    className="flex flex-col gap-2 rounded-xl border border-[#DFCEB2] bg-white p-2.5 shadow-sm"
                  >
                    <div className="flex items-start gap-2">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                        <ItemThumbnail3D
                          spec={{ kind: 'farmProduct', productKind: s.kind }}
                          alt={s.title}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-black text-[#43311F]">{s.title}</div>
                        <p className="mt-0.5 text-[10px] font-semibold leading-snug text-[#6F563B]">
                          {s.desc}
                        </p>
                        <div className={`mt-0.5 text-[10px] font-bold tabular-nums ${s.accent}`}>
                          Có: {s.count} {s.unit}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`mt-auto grid gap-1 ${
                        s.qtys.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                      }`}
                    >
                      {s.qtys.map((qty) => {
                        const cost = SUPPLY_PRICES[s.kind] * qty;
                        const ok = coins >= cost;
                        return (
                          <button
                            key={qty}
                            type="button"
                            disabled={!ok}
                            onClick={() => onBuySupply(s.kind, qty)}
                            className={`rounded-lg py-1.5 text-[10px] font-extrabold transition-colors tabular-nums ${
                              ok
                                ? s.btnClass
                                : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                            }`}
                          >
                            x{qty} · {cost}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Yard Decor: 6 items per row, 3D thumbnail + price & coin only (no description text) */
            <div className="grid grid-cols-3 gap-1.5 min-[540px]:grid-cols-6 sm:gap-2">
              {decorItems.map((item) => {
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
                    onClick={() => onBuyDecor(item.kind)}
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
    </div>
  );
}

/* ============================================================================
 * 3. COOP / PEN MANAGEMENT MODAL (5 chickens / 2 dairy cows)
 * ============================================================================ */

interface CoopPanelModalProps {
  coop: PlacedYardItem | null;
  coins: number;
  supplies: YardFarmSupplies;
  spoiledNoticeAnimalId: string | null;
  onClose: () => void;
  onBuyAnimal: (coopUid: string, species: FarmAnimalSpecies) => void;
  onFeedAnimal: (coopUid: string, animalId: string) => void;
  onFeedAll: (coopUid: string) => void;
  onCureAnimal: (coopUid: string, animalId: string) => void;
  onHarvestAnimal: (coopUid: string, animalId: string) => void;
  onHarvestAll: (coopUid: string) => void;
}

export function CoopPanelModal({
  coop,
  coins,
  supplies,
  spoiledNoticeAnimalId,
  onClose,
  onBuyAnimal,
  onFeedAnimal,
  onFeedAll,
  onCureAnimal,
  onHarvestAnimal,
  onHarvestAll,
}: CoopPanelModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!coop) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [coop]);

  if (!coop || !isCoopKind(coop.kind)) return null;

  const species = getCoopSpecies(coop.kind);
  const spec = ANIMAL_SPECS[species];
  const feedCount = supplies[spec.feedKind];
  const hasFeed = feedCount > 0;
  const animals: FarmAnimal[] = coop.animals ?? [];
  const hungryCount = animals.filter(
    (a) => !a.productReady && (a.fedUntil === null || nowMs >= a.fedUntil)
  ).length;
  const readyCount = animals.filter((a) => a.productReady).length;
  const slots = Array.from({ length: spec.coopCapacity }, (_, i) => animals[i] ?? null);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-2.5 sm:p-4">
      <div className="flex h-[min(88vh,500px)] w-[min(96vw,620px)] flex-col overflow-hidden rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Ultra-Compact Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5D7BE] bg-[#F2E7D2] px-3 py-2">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <h2 className="truncate text-sm font-black text-[#43311F] sm:text-base">
              {species === 'chicken' ? 'Chuồng gà' : 'Chuồng bò sữa'}
            </h2>
            <span className="shrink-0 text-xs font-extrabold text-[#755B40] tabular-nums">
              {animals.length}/{spec.coopCapacity}
            </span>
          </div>
          <button
            type="button"
            aria-label="Đóng bảng chuồng"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5D4B4] text-[#43311F] hover:bg-[#D8C199]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Slim Supply & Bulk Action Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-[#E8DCC6] bg-white/80 px-3 py-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 font-bold text-[#533D28] tabular-nums">
            <span className="flex items-center gap-1">
              <Coins className="h-3 w-3 text-[#D89614]" />
              {coins.toLocaleString('vi-VN')}
            </span>
            <span className="text-[#C7B393]" aria-hidden="true">·</span>
            <span>Thức ăn: {feedCount}</span>
            <span className="text-[#C7B393]" aria-hidden="true">·</span>
            <span>Thuốc: {supplies.medicine}</span>
          </div>

          <div className="flex items-center gap-1">
            {hungryCount > 1 && (
              <button
                type="button"
                disabled={!hasFeed}
                onClick={() => onFeedAll(coop.uid)}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold shadow-sm ${
                  hasFeed
                    ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                    : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                }`}
              >
                <Utensils className="h-3 w-3" />
                <span>{hasFeed ? `Ăn hết (${hungryCount})` : 'Hết thức ăn'}</span>
              </button>
            )}
            {readyCount > 1 && (
              <button
                type="button"
                onClick={() => onHarvestAll(coop.uid)}
                className="flex items-center gap-1 rounded-lg bg-[#EA8B43] px-2 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-[#D57731]"
              >
                <Sparkles className="h-3 w-3" />
                <span>Thu hết ({readyCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Animal Slots Grid: Chickens 3+2, Cows 2 */}
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2.5">
          <div
            className={`grid gap-2 ${
              spec.coopCapacity === 2 ? 'grid-cols-2' : 'grid-cols-2 min-[420px]:grid-cols-3'
            }`}
          >
            {slots.map((animal, idx) => {
              if (!animal) {
                const canAfford = coins >= spec.babyPrice;
                return (
                  <div
                    key={`empty-${idx}`}
                    className="flex min-h-[118px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#D3C09E] bg-white/60 p-2 text-center"
                  >
                    <div className="h-11 w-11 overflow-hidden rounded-lg bg-[#F4ECE0] p-0.5 opacity-85">
                      <ItemThumbnail3D
                        spec={{ kind: 'farmAnimal', species, stage: 'baby' }}
                        alt={spec.babyName}
                        className="h-full w-full"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyAnimal(coop.uid, species)}
                      className={`flex w-full items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-extrabold shadow-sm transition-colors tabular-nums ${
                        canAfford
                          ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                          : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                      }`}
                    >
                      <Plus className="h-3 w-3 shrink-0" />
                      <span className="truncate">{spec.babyPrice} xu</span>
                    </button>
                  </div>
                );
              }

              const isFull = !animal.productReady && animal.fedUntil !== null && nowMs < animal.fedUntil;
              const remainingMs = isFull && animal.fedUntil ? Math.max(0, animal.fedUntil - nowMs) : 0;
              const progressPct = isFull
                ? Math.min(100, Math.max(0, ((FEED_DURATION_MS - remainingMs) / FEED_DURATION_MS) * 100))
                : 0;
              const canFeedNow = !animal.productReady && !isFull;
              const hasMed = supplies.medicine > 0;
              const showSpoiledText = spoiledNoticeAnimalId === animal.id;

              return (
                <div
                  key={animal.id}
                  className={`flex min-h-[118px] flex-col gap-1.5 rounded-xl border-2 p-2 shadow-sm ${
                    animal.isSick
                      ? 'border-[#9B5DE5] bg-[#F7F0FF]'
                      : animal.productReady
                      ? 'border-[#EA8B43] bg-[#FFF8EE]'
                      : 'border-[#DFCEB2] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg p-0.5 ${
                        animal.isSick ? 'bg-[#EAD8FF]' : 'bg-[#FAF4E7]'
                      }`}
                    >
                      <ItemThumbnail3D
                        spec={{
                          kind: 'farmAnimal',
                          species: animal.species,
                          stage: animal.stage,
                          isSick: animal.isSick,
                        }}
                        alt={animal.stage === 'baby' ? spec.babyName : spec.adultName}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-black leading-tight text-[#43311F]">
                        {animal.stage === 'baby' ? spec.babyName : spec.adultName} #{idx + 1}
                      </div>
                      <div className="truncate text-[9.5px] font-bold text-[#7A6043] tabular-nums">
                        {animal.stage === 'baby'
                          ? `Bé · ${animal.babyFeedsDone}/${spec.feedsToGrow}`
                          : 'Lớn'}
                      </div>
                      <div
                        className={`truncate text-[10px] font-extrabold leading-tight tabular-nums ${
                          animal.isSick
                            ? 'text-[#7E22CE]'
                            : animal.productReady
                            ? 'text-[#C8641E]'
                            : isFull
                            ? 'text-[#2B8A44]'
                            : 'text-[#9A6B2F]'
                        }`}
                      >
                        {animal.isSick
                          ? 'Bị bệnh'
                          : animal.productReady
                          ? 'Thu hoạch!'
                          : isFull
                          ? formatCountdown(remainingMs)
                          : 'Đang đói'}
                      </div>
                    </div>
                  </div>

                  {isFull && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E9DEC8]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          animal.isSick ? 'bg-[#9333EA]' : 'bg-[#36A652]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}

                  {showSpoiledText && (
                    <div className="text-[9.5px] font-extrabold leading-tight text-[#9333EA]">
                      Bị hỏng
                    </div>
                  )}

                  <div className="mt-auto flex flex-col gap-1 pt-0.5">
                    {animal.isSick && (
                      <button
                        type="button"
                        disabled={!hasMed}
                        onClick={() => onCureAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition-colors tabular-nums ${
                          hasMed
                            ? 'bg-[#8B3DFF] text-white hover:bg-[#762AE8]'
                            : 'cursor-not-allowed bg-[#D7C6EB] text-[#6B5487]'
                        }`}
                      >
                        <HeartPulse className="h-3 w-3 shrink-0" />
                        <span>{hasMed ? 'Chữa (1 lọ)' : 'Hết thuốc'}</span>
                      </button>
                    )}

                    {animal.productReady && (
                      <button
                        type="button"
                        onClick={() => onHarvestAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold text-white transition-colors ${
                          animal.productSpoiled
                            ? 'bg-[#9E6B9E] hover:bg-[#8A588A]'
                            : 'bg-[#EA8B43] hover:bg-[#D57731]'
                        }`}
                      >
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span>Thu hoạch</span>
                      </button>
                    )}

                    {canFeedNow && (
                      <button
                        type="button"
                        disabled={!hasFeed}
                        onClick={() => onFeedAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-extrabold transition-colors tabular-nums ${
                          hasFeed
                            ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                            : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                        }`}
                      >
                        <Utensils className="h-3 w-3 shrink-0" />
                        <span>{hasFeed ? 'Cho ăn (1 túi)' : 'Hết thức ăn'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. TÚI NÔNG TRẠI MODAL (Ultra-compact single header bar, 3 tabs: Nông sản | Món ăn | Vật tư)
 * ============================================================================ */

interface FarmBagModalProps {
  open: boolean;
  coins: number;
  yardFarm: YardFarmState;
  onClose: () => void;
  onSellProduct: (kind: SellableProductKind, qty: number) => void;
  onSellAllProducts: () => void;
  onSellDish: (kind: DishKind, qty: number) => void;
  onSellAllDishes: () => void;
  onUpgradeDishBag: () => void;
}

export function FarmBagModal({
  open,
  coins,
  yardFarm,
  onClose,
  onSellProduct,
  onSellAllProducts,
  onSellDish,
  onSellAllDishes,
  onUpgradeDishBag,
}: FarmBagModalProps) {
  const [tab, setTab] = useState<'raw' | 'dishes' | 'supplies'>('raw');

  if (!open) return null;

  const totalRawValue = getAllProductsSellValue(yardFarm.products);
  const totalDishValue = getAllDishesSellValue(yardFarm.products);
  const dishCount = getTotalDishCount(yardFarm.products);
  const upgradePrice = getNextDishBagUpgradePrice(yardFarm.dishBagCapacity);

  const harvestedCrops = CROP_CATALOG.map((crop) => ({
    crop,
    count: yardFarm.products.crops[crop.kind] ?? 0,
  })).filter((entry) => entry.count > 0);

  const productCards: Array<{
    key: SellableProductKind;
    label: string;
    unit: string;
    count: number;
    sellPrice: number;
    isCrop: boolean;
  }> = [
    {
      key: 'egg',
      label: 'Trứng gà',
      unit: 'quả',
      count: yardFarm.products.egg,
      sellPrice: ANIMAL_PRODUCT_SELL_PRICES.egg,
      isCrop: false,
    },
    {
      key: 'milk',
      label: 'Sữa bò',
      unit: 'chai',
      count: yardFarm.products.milk,
      sellPrice: ANIMAL_PRODUCT_SELL_PRICES.milk,
      isCrop: false,
    },
    ...harvestedCrops.map(({ crop, count }) => ({
      key: crop.kind as SellableProductKind,
      label: crop.name,
      unit: crop.unit,
      count,
      sellPrice: crop.sellPrice,
      isCrop: true,
    })),
  ];

  const ownedDishes = DISH_CATALOG.map((dish) => ({
    dish,
    count: yardFarm.products.dishes?.[dish.kind] ?? 0,
  })).filter((entry) => entry.count > 0);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-2 sm:p-4">
      <div className="flex h-[min(88vh,560px)] w-[min(96vw,640px)] flex-col overflow-hidden rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Single Ultra-Compact Bar: Tabs + Coins + Close */}
        <div className="flex shrink-0 items-center gap-1.5 border-b border-[#E5D7BE] bg-[#F2E7D2] px-2 py-1.5 sm:px-2.5">
          <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-xl bg-[#E4D6BA] p-0.5">
            <button
              type="button"
              onClick={() => setTab('raw')}
              className={`truncate rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors ${
                tab === 'raw' ? 'bg-white text-[#255C32] shadow-sm' : 'text-[#5E4730]'
              }`}
            >
              Nông sản
            </button>
            <button
              type="button"
              onClick={() => setTab('dishes')}
              className={`truncate rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors tabular-nums ${
                tab === 'dishes' ? 'bg-white text-[#B45309] shadow-sm' : 'text-[#5E4730]'
              }`}
            >
              Món ăn ({dishCount}/{yardFarm.dishBagCapacity})
            </button>
            <button
              type="button"
              onClick={() => setTab('supplies')}
              className={`truncate rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors ${
                tab === 'supplies' ? 'bg-white text-[#1E6091] shadow-sm' : 'text-[#5E4730]'
              }`}
            >
              Vật tư
            </button>
          </div>
          <div className="hidden shrink-0 items-center gap-1 rounded-lg bg-white/85 px-2 py-1 text-[11px] font-black text-[#533D28] tabular-nums min-[420px]:flex">
            <Coins className="h-3 w-3 text-[#D89614]" />
            <span>{coins.toLocaleString('vi-VN')}</span>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5D4B4] text-[#43311F] hover:bg-[#D8C199]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-3">
          {tab === 'raw' && (
            <div className="space-y-2">
              {totalRawValue > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onSellAllProducts}
                    className="flex items-center gap-1 rounded-lg bg-[#EA8B43] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-sm hover:bg-[#D57731] tabular-nums"
                  >
                    <Coins className="h-3 w-3" />
                    <span>Bán hết (+{totalRawValue.toLocaleString('vi-VN')})</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 min-[460px]:grid-cols-3 sm:grid-cols-4">
                {productCards.map((p) => {
                  const total = p.count * p.sellPrice;
                  const canSell = p.count > 0;
                  return (
                    <div
                      key={p.key}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center shadow-sm ${
                        canSell ? 'border-[#D8C39E] bg-white' : 'border-[#E7DBC5] bg-white/60 opacity-75'
                      }`}
                    >
                      <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                        <ItemThumbnail3D
                          spec={
                            p.isCrop
                              ? { kind: 'crop', cropKind: p.key as CropKind }
                              : { kind: 'farmProduct', productKind: p.key as 'egg' | 'milk' }
                          }
                          alt={p.label}
                          className="h-full w-full"
                        />
                        <span className="absolute right-0.5 bottom-0.5 rounded bg-[#2E8F46] px-1 py-0.5 text-[9px] font-black leading-none text-white tabular-nums">
                          x{p.count}
                        </span>
                      </div>
                      <div className="w-full truncate text-[11px] font-extrabold leading-tight text-[#43311F]">
                        {p.label}
                      </div>
                      <div className="text-[10px] font-bold text-[#9A6B2F] tabular-nums">
                        {p.sellPrice} xu
                      </div>
                      <div className="mt-auto grid w-full grid-cols-2 gap-1 pt-0.5">
                        <button
                          type="button"
                          disabled={!canSell}
                          onClick={() => onSellProduct(p.key, 1)}
                          className={`rounded-md py-1 text-[9.5px] font-extrabold ${
                            canSell
                              ? 'bg-[#EFE3C8] text-[#4B3723] hover:bg-[#E2D0AC]'
                              : 'cursor-not-allowed bg-[#EFE8DA] text-[#9E8B72]'
                          }`}
                        >
                          Bán 1
                        </button>
                        <button
                          type="button"
                          disabled={!canSell}
                          onClick={() => onSellProduct(p.key, p.count)}
                          className={`rounded-md py-1 text-[9.5px] font-extrabold tabular-nums ${
                            canSell
                              ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                              : 'cursor-not-allowed bg-[#EFE8DA] text-[#9E8B72]'
                          }`}
                        >
                          {canSell ? `+${total}` : '0'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'dishes' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#DFCEB2] bg-white/85 px-2.5 py-1.5">
                <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#43311F] tabular-nums">
                  <span>{dishCount}/{yardFarm.dishBagCapacity}</span>
                  {upgradePrice !== null ? (
                    <button
                      type="button"
                      disabled={coins < upgradePrice}
                      onClick={onUpgradeDishBag}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold tabular-nums ${
                        coins >= upgradePrice
                          ? 'bg-[#2996CE] text-white hover:bg-[#2284B6]'
                          : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                      }`}
                    >
                      <ArrowUpCircle className="h-3 w-3" />
                      <span>+{DISH_BAG_STEP} · {upgradePrice.toLocaleString('vi-VN')} xu</span>
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-[#2E8F46]">MAX {MAX_DISH_BAG_CAPACITY}</span>
                  )}
                </div>

                {totalDishValue > 0 && (
                  <button
                    type="button"
                    onClick={onSellAllDishes}
                    className="flex items-center gap-1 rounded-lg bg-[#EA8B43] px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-[#D57731] tabular-nums"
                  >
                    <Coins className="h-3 w-3" />
                    <span>Bán hết (+{totalDishValue.toLocaleString('vi-VN')})</span>
                  </button>
                )}
              </div>

              {ownedDishes.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-[#D3C09E] bg-white/65 py-8 text-center">
                  <Flame className="h-6 w-6 text-[#C08A52]" />
                  <div className="text-[11px] font-bold text-[#7A6043]">Trống</div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 min-[460px]:grid-cols-3 sm:grid-cols-4">
                  {ownedDishes.map(({ dish, count }) => (
                    <div
                      key={dish.kind}
                      className="flex flex-col items-center gap-1 rounded-xl border border-[#D8C39E] bg-white p-2 text-center shadow-sm"
                    >
                      <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                        <ItemThumbnail3D
                          spec={{ kind: 'dish', dishKind: dish.kind }}
                          alt={dish.name}
                          className="h-full w-full"
                        />
                        <span className="absolute right-0.5 bottom-0.5 rounded bg-[#D97706] px-1 py-0.5 text-[9px] font-black leading-none text-white tabular-nums">
                          x{count}
                        </span>
                      </div>
                      <div className="w-full truncate text-[11px] font-extrabold leading-tight text-[#43311F]">
                        {dish.name}
                      </div>
                      <div className="text-[10px] font-bold text-[#9A6B2F] tabular-nums">
                        {dish.sellPrice.toLocaleString('vi-VN')} xu
                      </div>
                      <div className="mt-auto grid w-full grid-cols-2 gap-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onSellDish(dish.kind, 1)}
                          className="rounded-md bg-[#EFE3C8] py-1 text-[9.5px] font-extrabold text-[#4B3723] hover:bg-[#E2D0AC]"
                        >
                          Bán 1
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellDish(dish.kind, count)}
                          className="rounded-md bg-[#36A652] py-1 text-[9.5px] font-extrabold text-white hover:bg-[#2E8F46] tabular-nums"
                        >
                          +{(dish.sellPrice * count).toLocaleString('vi-VN')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'supplies' && (
            <div className="grid grid-cols-1 gap-2 min-[460px]:grid-cols-3">
              {(
                [
                  { kind: 'chickenFeed' as const, label: 'Thức ăn gà', count: yardFarm.supplies.chickenFeed },
                  { kind: 'cowFeed' as const, label: 'Thức ăn bò sữa', count: yardFarm.supplies.cowFeed },
                  { kind: 'medicine' as const, label: 'Thuốc thú y', count: yardFarm.supplies.medicine },
                ]
              ).map((s) => (
                <div
                  key={s.kind}
                  className="flex items-center gap-2 rounded-xl border border-[#DFCEB2] bg-white p-2 shadow-sm"
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                    <ItemThumbnail3D
                      spec={{ kind: 'farmProduct', productKind: s.kind }}
                      alt={s.label}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-extrabold text-[#43311F]">
                      {s.label}
                    </div>
                    <div className="text-sm font-black text-[#4B3723] tabular-nums">x{s.count}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. RADIAL FAN SEED PICKER (BUTTON DẺ QUẠT) & GROWING POPOVER FOR POTS
 * ============================================================================ */

interface PotRadialMenuProps {
  pot: PlacedYardItem | null;
  anchorX: number;
  anchorY: number;
  coins: number;
  onClose: () => void;
  onPlant: (potUid: string, cropKind: CropKind) => void;
  onHarvest: (potUid: string) => void;
}

export function PotRadialMenu({
  pot,
  anchorX,
  anchorY,
  coins,
  onClose,
  onPlant,
  onHarvest,
}: PotRadialMenuProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    if (!pot) return;
    setNowMs(Date.now());
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', onResize);
    };
  }, [pot]);

  if (!pot || pot.kind !== 'terracotta-pot') return null;

  // Growing or freshly ripened pot -> compact floating status popover
  if (pot.crop) {
    const spec = getCropSpec(pot.crop.kind);
    const stage = getCropStage(pot.crop, nowMs);
    const isMature = stage === 'mature';
    const totalMs = Math.max(1, pot.crop.readyAt - pot.crop.plantedAt);
    const remainingMs = Math.max(0, pot.crop.readyAt - nowMs);
    const pct = isMature ? 100 : Math.min(100, Math.max(2, ((totalMs - remainingMs) / totalMs) * 100));
    const cx = Math.max(122, Math.min(viewport.w - 122, anchorX));
    const cy = Math.max(150, Math.min(viewport.h - 48, anchorY - 12));

    return (
      <div className="pointer-events-auto fixed inset-0 z-25">
        <button
          type="button"
          aria-label="Đóng thông tin chậu"
          onClick={onClose}
          className="absolute inset-0 h-full w-full cursor-default bg-transparent"
        />
        <div
          className="absolute w-[228px] -translate-x-1/2 -translate-y-full rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4]/98 p-3 text-[#43311F] shadow-2xl backdrop-blur-sm"
          style={{ left: cx, top: cy }}
        >
          <div className="flex items-center gap-2.5">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EDE2CA] p-1">
              <ItemThumbnail3D
                spec={{ kind: 'crop', cropKind: pot.crop.kind }}
                alt={spec.name}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-black text-[#43311F]">{spec.name}</div>
              <div
                className={`mt-0.5 flex items-center gap-1 text-[10.5px] font-extrabold tabular-nums ${
                  isMature ? 'text-[#C8641E]' : 'text-[#2E8F46]'
                }`}
              >
                <Clock className="h-3 w-3 shrink-0" />
                <span>{isMature ? 'Đã chín!' : formatCountdown(remainingMs)}</span>
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="flex h-6 w-6 shrink-0 items-center justify-center self-start rounded-full bg-[#E5D4B4] text-[#43311F] hover:bg-[#D8C199]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E7DBC3]">
            <div
              className={`h-full rounded-full transition-all ${
                isMature ? 'bg-[#EA8B43]' : 'bg-[#36A652]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          {isMature && (
            <button
              type="button"
              onClick={() => onHarvest(pot.uid)}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#EA8B43] py-2 text-xs font-black text-white shadow-sm transition-colors hover:bg-[#D57731]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Thu hoạch</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Empty pot -> Radial Fan (dẻ quạt) of 8 crops
  const isCompact = viewport.w < 460;
  const radius = isCompact ? Math.min(126, Math.max(104, viewport.w * 0.31)) : 148;
  const btnSize = isCompact ? 50 : 58;
  const startDeg = -196;
  const endDeg = 16;
  const count = CROP_CATALOG.length;

  const padX = radius + btnSize * 0.65;
  const padTop = radius + btnSize * 0.72 + 12;
  const padBottom = 104;
  const cx = isCompact
    ? viewport.w * 0.5
    : Math.max(padX, Math.min(viewport.w - padX, anchorX));
  const cy = Math.max(padTop, Math.min(viewport.h - padBottom, anchorY + 18));

  return (
    <div className="pointer-events-auto fixed inset-0 z-25 select-none touch-none">
      <button
        type="button"
        aria-label="Đóng menu trồng cây"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-[#1F150C]/18"
      />

      {/* Soft semicircular fan guide ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-dashed border-[#FFF7E2]/70 bg-[#2C2014]/12"
        style={{
          left: cx,
          top: cy,
          width: radius * 2,
          height: radius * 2,
          clipPath: 'inset(0 0 32% 0)',
        }}
      />

      {/* 8 fan-arranged crop seed buttons */}
      {CROP_CATALOG.map((crop, idx) => {
        const t = count > 1 ? idx / (count - 1) : 0.5;
        const rad = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180;
        const bx = cx + Math.cos(rad) * radius;
        const by = cy + Math.sin(rad) * radius;
        const canAfford = coins >= crop.seedPrice;

        return (
          <button
            key={crop.kind}
            type="button"
            disabled={!canAfford}
            title={`${crop.name} · ${crop.seedPrice} xu · ${formatShortDuration(crop.growMs)}`}
            onClick={() => onPlant(pot.uid, crop.kind)}
            className={`group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform duration-150 ${
              canAfford ? 'cursor-pointer hover:scale-110 active:scale-95' : 'cursor-not-allowed opacity-55'
            }`}
            style={{ left: bx, top: by }}
          >
            <div
              className={`relative flex items-center justify-center overflow-hidden rounded-full border-[2.5px] bg-gradient-to-b from-[#FFFDF7] to-[#EFE4CC] p-1 shadow-xl transition-colors ${
                canAfford
                  ? 'border-[#3E9E52] group-hover:border-[#EA8B43]'
                  : 'border-[#B8A992]'
              }`}
              style={{ width: btnSize, height: btnSize }}
            >
              <ItemThumbnail3D
                spec={{ kind: 'crop', cropKind: crop.kind }}
                alt={crop.name}
                className="h-full w-full"
              />
              <span className="absolute right-0 bottom-0 rounded-tl-md bg-[#43311F]/85 px-1 text-[8px] font-black leading-tight text-[#FFF8E6] tabular-nums">
                {formatShortDuration(crop.growMs)}
              </span>
            </div>

            <div className="mt-1 whitespace-nowrap rounded-lg border border-[#6B5038]/80 bg-[#FAF3E4]/96 px-1.5 py-0.5 text-center shadow-md">
              <div className="text-[9.5px] font-black leading-tight text-[#43311F]">
                {crop.name}
              </div>
              <div
                className={`text-[9px] font-extrabold leading-tight tabular-nums ${
                  canAfford ? 'text-[#B45309]' : 'text-[#8F7B64]'
                }`}
              >
                {crop.seedPrice} xu
              </div>
            </div>
          </button>
        );
      })}

      {/* Center anchor badge + close button */}
      <div
        className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
        style={{ left: cx, top: cy }}
      >
        <button
          type="button"
          aria-label="Đóng chọn cây"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-xl transition-transform hover:scale-105 hover:bg-[#EFE2C6]"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-1 rounded-xl border border-[#6B5038]/75 bg-[#FAF3E4]/95 px-2.5 py-1 text-[10.5px] font-black text-[#43311F] shadow-md tabular-nums">
          <Sprout className="h-3 w-3 text-[#36A652]" />
          <span>Chọn cây</span>
          <span className="text-[#C7B393]" aria-hidden="true">·</span>
          <Coins className="h-3 w-3 text-[#D89614]" />
          <span>{coins.toLocaleString('vi-VN')}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. BẾP CỦI MODAL (Sequential 3-slot wood-fire stove, minimal text)
 * ============================================================================ */

interface WoodStoveModalProps {
  open: boolean;
  yardFarm: YardFarmState;
  onClose: () => void;
  onQueueDish: (dishKind: DishKind) => void;
  onCancelQueuedDish: (slotId: string) => void;
}

export function WoodStoveModal({
  open,
  yardFarm,
  onClose,
  onQueueDish,
  onCancelQueuedDish,
}: WoodStoveModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmDishKind, setConfirmDishKind] = useState<DishKind | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDishKind(null);
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const queue = yardFarm.stoveQueue ?? [];
  const queueFull = queue.length >= MAX_STOVE_SLOTS;
  const dishCount = getTotalDishCount(yardFarm.products);
  const bagFull = dishCount >= yardFarm.dishBagCapacity;
  const confirmDish = confirmDishKind ? DISH_CATALOG_MAP[confirmDishKind] : null;
  const confirmCanCook =
    confirmDishKind !== null && !queueFull && hasIngredientsForDish(yardFarm.products, confirmDishKind);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-2 sm:p-4">
      <div className="relative flex h-[min(90vh,620px)] w-[min(96vw,700px)] flex-col overflow-hidden rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Ultra-Slim Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#A84A2E] px-3 py-1.5 text-white">
          <div className="flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-[#FFE066]" />
            <span className="text-sm font-black">Bếp củi</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-black tabular-nums ${bagFull ? 'bg-[#EF4444]' : 'bg-white/20'}`}>
              {dishCount}/{yardFarm.dishBagCapacity}
            </span>
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3 Sequential Cooking Slots (1 -> 2 -> 3) */}
        <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-[#E5D7BE] bg-[#F2E7D2] p-2">
          {Array.from({ length: MAX_STOVE_SLOTS }, (_, idx) => {
            const slot = queue[idx];
            if (!slot) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="flex h-[58px] items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#CEBA96] bg-[#FAF3E4]/70 text-[10.5px] font-bold text-[#9C8261]"
                >
                  <span>{idx + 1}</span>
                </div>
              );
            }
            const dish = DISH_CATALOG_MAP[slot.dishKind];
            const isActive = idx === 0;
            const remaining = Math.max(0, slot.readyAt - nowMs);
            const isStuckFull = isActive && remaining <= 0 && bagFull;
            const pct = isActive
              ? Math.min(100, Math.max(0, ((dish.cookMs - remaining) / dish.cookMs) * 100))
              : 0;

            return (
              <div
                key={slot.id}
                className={`relative flex h-[58px] items-center gap-1.5 overflow-hidden rounded-xl border-2 px-1.5 py-1 shadow-sm ${
                  isStuckFull
                    ? 'border-[#DC2626] bg-[#FEF2F2]'
                    : isActive
                    ? 'border-[#EA8B43] bg-[#FFF8EE]'
                    : 'border-[#DFCEB2] bg-white'
                }`}
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                  <ItemThumbnail3D
                    spec={{ kind: 'dish', dishKind: slot.dishKind }}
                    alt={dish.name}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[10px] font-black leading-tight text-[#43311F]">
                    {dish.name}
                  </div>
                  <div
                    className={`mt-0.5 flex items-center gap-0.5 text-[9.5px] font-extrabold tabular-nums ${
                      isStuckFull ? 'text-[#DC2626]' : isActive ? 'text-[#C8641E]' : 'text-[#8C7254]'
                    }`}
                  >
                    {isStuckFull ? (
                      <span>Đầy túi</span>
                    ) : isActive ? (
                      <>
                        <Flame className="h-2.5 w-2.5 shrink-0" />
                        <span>{formatCountdown(remaining)}</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-2.5 w-2.5 shrink-0" />
                        <span>{formatShortDuration(dish.cookMs)}</span>
                      </>
                    )}
                  </div>
                  {isActive && !isStuckFull && (
                    <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#EFE0C7]">
                      <div
                        className="h-full rounded-full bg-[#EA8B43] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>

                {!isActive && (
                  <button
                    type="button"
                    aria-label="Hủy món"
                    onClick={() => onCancelQueuedDish(slot.id)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F3E1DF] text-[#B91C1C] hover:bg-[#E7CBC7]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* 12 Dishes Grid: 3D icon, name, cook time & recipe only */}
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-2.5">
          <div className="grid grid-cols-2 gap-1.5 min-[480px]:grid-cols-3 sm:grid-cols-4 sm:gap-2">
            {DISH_CATALOG.map((dish) => {
              const hasIng = hasIngredientsForDish(yardFarm.products, dish.kind);
              const canCook = hasIng && !queueFull;

              return (
                <button
                  key={dish.kind}
                  type="button"
                  disabled={!canCook}
                  onClick={() => setConfirmDishKind(dish.kind)}
                  className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center transition-colors ${
                    canCook
                      ? 'cursor-pointer border-[#D9B896] bg-white shadow-sm hover:border-[#EA8B43] hover:bg-[#FFF9F0] active:scale-[0.98]'
                      : 'cursor-not-allowed border-[#E7DBC5] bg-white/70 opacity-75'
                  }`}
                >
                  <div className="relative h-14 w-14 overflow-hidden rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4CC] p-1">
                    <ItemThumbnail3D
                      spec={{ kind: 'dish', dishKind: dish.kind }}
                      alt={dish.name}
                      className="h-full w-full"
                    />
                    <span className="absolute right-0 bottom-0 rounded-tl-md bg-[#43311F]/85 px-1 py-0.5 text-[8.5px] font-black leading-none text-[#FFF8E6] tabular-nums">
                      {formatShortDuration(dish.cookMs)}
                    </span>
                  </div>

                  <div className="w-full truncate text-[11px] font-black leading-tight text-[#43311F]">
                    {dish.name}
                  </div>

                  {/* Compact ingredient recipe row */}
                  <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                    {dish.ingredients.map((ing) => {
                      const have = getProductCount(yardFarm.products, ing.kind);
                      const ok = have >= ing.qty;
                      const isCrop = ing.kind !== 'egg' && ing.kind !== 'milk';
                      return (
                        <div
                          key={ing.kind}
                          title={getProductLabel(ing.kind)}
                          className={`flex items-center gap-0.5 rounded-md border px-1 py-0.5 text-[9px] font-black tabular-nums ${
                            ok
                              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                          }`}
                        >
                          <div className="h-4 w-4 shrink-0 overflow-hidden rounded-sm">
                            <ItemThumbnail3D
                              spec={
                                isCrop
                                  ? { kind: 'crop', cropKind: ing.kind as CropKind }
                                  : { kind: 'farmProduct', productKind: ing.kind as 'egg' | 'milk' }
                              }
                              alt={getProductLabel(ing.kind)}
                              className="h-full w-full"
                            />
                          </div>
                          <span>
                            {have}/{ing.qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {confirmDish && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#23180E]/45 p-3">
            <div className="flex w-full max-w-[280px] flex-col items-center gap-2 rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] p-3 text-center shadow-2xl">
              <div className="relative h-16 w-16 overflow-hidden rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4CC] p-1">
                <ItemThumbnail3D
                  spec={{ kind: 'dish', dishKind: confirmDish.kind }}
                  alt={confirmDish.name}
                  className="h-full w-full"
                />
                <span className="absolute right-0 bottom-0 rounded-tl-md bg-[#43311F]/85 px-1 py-0.5 text-[9px] font-black leading-none text-[#FFF8E6] tabular-nums">
                  {formatShortDuration(confirmDish.cookMs)}
                </span>
              </div>
              <div className="text-sm font-black text-[#43311F]">{confirmDish.name}</div>
              <div className="flex flex-wrap items-center justify-center gap-1">
                {confirmDish.ingredients.map((ing) => {
                  const have = getProductCount(yardFarm.products, ing.kind);
                  const ok = have >= ing.qty;
                  const isCrop = ing.kind !== 'egg' && ing.kind !== 'milk';
                  return (
                    <div
                      key={ing.kind}
                      className={`flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                        ok
                          ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      <div className="h-4 w-4 shrink-0 overflow-hidden rounded-sm">
                        <ItemThumbnail3D
                          spec={
                            isCrop
                              ? { kind: 'crop', cropKind: ing.kind as CropKind }
                              : { kind: 'farmProduct', productKind: ing.kind as 'egg' | 'milk' }
                          }
                          alt={getProductLabel(ing.kind)}
                          className="h-full w-full"
                        />
                      </div>
                      <span>
                        {have}/{ing.qty}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDishKind(null)}
                  className="flex-1 rounded-xl bg-[#E4D6BA] py-1.5 text-xs font-extrabold text-[#4B3723] hover:bg-[#D5C39F]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={!confirmCanCook}
                  onClick={() => {
                    onQueueDish(confirmDish.kind);
                    setConfirmDishKind(null);
                  }}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-black text-white shadow-sm ${
                    confirmCanCook
                      ? 'bg-[#A84A2E] hover:bg-[#8E3C24]'
                      : 'cursor-not-allowed bg-[#B8A992]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 text-[#FFE066]" />
                  <span>Nấu</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. ĐƠN HÀNG XE 3 BÁNH MODAL (Ultra-minimal: items + countdown + coin reward)
 * ============================================================================ */

interface DeliveryOrderModalProps {
  open: boolean;
  yardFarm: YardFarmState;
  onClose: () => void;
  onDeliverOrder: () => void;
  onRefreshOrder: () => void;
}

export function DeliveryOrderModal({
  open,
  yardFarm,
  onClose,
  onDeliverOrder,
  onRefreshOrder,
}: DeliveryOrderModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmRefresh, setConfirmRefresh] = useState(false);

  const order = yardFarm.deliveryOrder;
  const isActive = order.status === 'active';

  useEffect(() => {
    if (!open) {
      setConfirmRefresh(false);
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!isActive) setConfirmRefresh(false);
  }, [isActive]);

  if (!open) return null;

  const remaining = isActive
    ? Math.max(0, order.expiresAt - nowMs)
    : Math.max(0, order.cooldownUntil - nowMs);
  const canDeliver = isActive && canFulfillDeliveryOrder(yardFarm.products, order);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-2.5 sm:p-4">
      <div className="relative flex h-[min(82vh,460px)] w-[min(95vw,480px)] flex-col overflow-hidden rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Slim Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#1E6F8C] px-3 py-1.5 text-white">
          <div className="flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-[#FFE066]" />
            <span className="text-sm font-black">Đơn hàng</span>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isActive ? (
          <>
            <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
              <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
                {order.requirements.map((req) => {
                  const dish = DISH_CATALOG_MAP[req.dishKind];
                  const have = yardFarm.products.dishes?.[req.dishKind] ?? 0;
                  const ok = have >= req.qty;
                  return (
                    <div
                      key={req.dishKind}
                      className={`relative flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center shadow-sm ${
                        ok ? 'border-[#36A652] bg-[#F2FCF5]' : 'border-[#DFCEB2] bg-white'
                      }`}
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                        <ItemThumbnail3D
                          spec={{ kind: 'dish', dishKind: req.dishKind }}
                          alt={dish.name}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="w-full truncate text-[10.5px] font-black leading-tight text-[#43311F]">
                        {dish.name}
                      </div>
                      <div
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                          ok ? 'bg-[#36A652] text-white' : 'bg-[#F3E7D0] text-[#7A6043]'
                        }`}
                      >
                        {have}/{req.qty}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom bar: countdown + exact coin reward + Đổi đơn + Giao */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5D7BE] bg-[#F2E7D2] px-3 py-2">
              <div className="flex items-center gap-2.5 text-xs font-black tabular-nums">
                <span className="flex items-center gap-1 text-[#5A422B]">
                  <Clock className="h-3.5 w-3.5" />
                  {formatCountdown(remaining)}
                </span>
                <span className="flex items-center gap-1 text-[#B45309]">
                  <Coins className="h-3.5 w-3.5 text-[#D89614]" />
                  {order.rewardCoins.toLocaleString('vi-VN')}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmRefresh(true)}
                  className="flex items-center gap-1 rounded-xl bg-[#E4D6BA] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4B3723] hover:bg-[#D5C39F]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Đổi đơn</span>
                </button>
                <button
                  type="button"
                  disabled={!canDeliver}
                  onClick={onDeliverOrder}
                  className={`flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[11px] font-black text-white shadow-sm transition-colors ${
                    canDeliver
                      ? 'bg-[#36A652] hover:bg-[#2E8F46]'
                      : 'cursor-not-allowed bg-[#B8A992]'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>Giao</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <Truck className="h-10 w-10 text-[#1E6F8C]" />
            <div className="flex items-center gap-1.5 text-lg font-black text-[#43311F] tabular-nums">
              <Clock className="h-4 w-4 text-[#1E6F8C]" />
              <span>{formatCountdown(remaining)}</span>
            </div>
          </div>
        )}

        {confirmRefresh && isActive && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#23180E]/45 p-3">
            <div className="flex w-full max-w-[240px] flex-col items-center gap-2 rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] p-3.5 text-center shadow-2xl">
              <div className="text-sm font-black text-[#43311F]">Đổi đơn?</div>
              <div className="flex items-center gap-1 rounded-lg bg-[#F2E7D2] px-2.5 py-1 text-xs font-black text-[#1E6F8C] tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                <span>10p</span>
              </div>
              <div className="mt-1 flex w-full gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmRefresh(false)}
                  className="flex-1 rounded-xl bg-[#E4D6BA] py-1.5 text-xs font-extrabold text-[#4B3723] hover:bg-[#D5C39F]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshOrder();
                    setConfirmRefresh(false);
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#1E6F8C] py-1.5 text-xs font-black text-white shadow-sm hover:bg-[#175A72]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Đổi</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. YARD EXTERIOR SHOP MODAL (Click house signboard)
 *    - Compact 3 tabs: Hàng rào | Cổng | Biển hiệu
 *    - Minimal text, dual-color visual swatch previews
 * ============================================================================ */

type ExteriorTab = 'fence' | 'gate' | 'sign';

interface YardExteriorModalProps {
  open: boolean;
  coins: number;
  yardFarm: YardFarmState;
  onClose: () => void;
  onSelectFence: (id: FenceStyleId) => void;
  onSelectGate: (id: GateStyleId) => void;
  onSelectSign: (id: SignStyleId) => void;
}

export function YardExteriorModal({
  open,
  coins,
  yardFarm,
  onClose,
  onSelectFence,
  onSelectGate,
  onSelectSign,
}: YardExteriorModalProps) {
  const [tab, setTab] = useState<ExteriorTab>('fence');

  if (!open) return null;

  const current = yardFarm.exterior ?? DEFAULT_EXTERIOR_STYLE;
  const owned = yardFarm.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;

  const renderSwatch = (accent: string, secondary: string, kind: ExteriorTab) => {
    if (kind === 'fence') {
      return (
        <div className="flex h-12 w-full items-end justify-center gap-1 rounded-xl border border-[#DDD0B6] bg-[#EDF5E4] px-2 pb-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="relative flex flex-col items-center">
              <div
                className="h-7 w-2.5 rounded-t-sm border border-black/10"
                style={{ backgroundColor: accent }}
              />
              {i % 2 === 0 && (
                <div
                  className="absolute top-2 h-1.5 w-3.5 rounded-full"
                  style={{ backgroundColor: secondary }}
                />
              )}
            </div>
          ))}
        </div>
      );
    }
    if (kind === 'gate') {
      return (
        <div className="flex h-12 w-full items-end justify-center rounded-xl border border-[#DDD0B6] bg-[#EDF5E4] px-2 pb-1.5">
          <div className="relative flex h-9 w-16 items-end justify-between">
            <div
              className="absolute top-0 right-0 left-0 h-5 rounded-t-full border-4 border-b-0"
              style={{ borderColor: accent }}
            />
            <div
              className="h-7 w-2.5 rounded-t-xs border border-black/10"
              style={{ backgroundColor: accent }}
            />
            <div
              className="mb-4 h-3 w-3 rounded-full border border-black/10"
              style={{ backgroundColor: secondary }}
            />
            <div
              className="h-7 w-2.5 rounded-t-xs border border-black/10"
              style={{ backgroundColor: accent }}
            />
          </div>
        </div>
      );
    }
    return (
      <div className="flex h-12 w-full items-center justify-center rounded-xl border border-[#DDD0B6] bg-[#EDF5E4] px-2">
        <div
          className="flex h-8 w-20 items-center justify-center rounded-md border-2 shadow-sm"
          style={{ backgroundColor: secondary, borderColor: accent }}
        >
          <span
            className="text-[10px] font-black tracking-tight"
            style={{ color: accent }}
          >
            AVA
          </span>
        </div>
      </div>
    );
  };

  const renderCards = <T extends string>(
    items: ExteriorCatalogEntry<T>[],
    equippedId: T,
    ownedIds: T[],
    kind: ExteriorTab,
    onSelect: (id: T) => void
  ) => (
    <div className="grid grid-cols-2 gap-2.5">
      {items.map((item) => {
        const isEquipped = equippedId === item.id;
        const isOwned = isEquipped || ownedIds.includes(item.id) || item.price === 0;
        const canAfford = coins >= item.price;

        return (
          <div
            key={item.id}
            className={`flex flex-col gap-1.5 rounded-2xl border-2 p-2 transition-colors ${
              isEquipped
                ? 'border-[#36A652] bg-[#F1FBF3]'
                : 'border-[#DDD0B6] bg-white/85'
            }`}
          >
            {renderSwatch(item.accent, item.secondary, kind)}
            <div className="truncate text-center text-xs font-black text-[#43311F]">
              {item.name}
            </div>
            {isEquipped ? (
              <div className="flex w-full items-center justify-center gap-1 rounded-xl bg-[#36A652]/15 py-1 text-[11px] font-black text-[#267A3B]">
                <Check className="h-3 w-3" />
                <span>Đang dùng</span>
              </div>
            ) : isOwned ? (
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                className="w-full rounded-xl bg-[#E4D6BA] py-1 text-[11px] font-black text-[#4B3723] hover:bg-[#D5C39F]"
              >
                Dùng
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onSelect(item.id)}
                className={`flex w-full items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-black text-white transition-colors ${
                  canAfford
                    ? 'bg-[#D68523] hover:bg-[#BA721B]'
                    : 'cursor-not-allowed bg-[#BEB29E]'
                }`}
              >
                <Coins className="h-3 w-3" />
                <span className="tabular-nums">
                  {item.price.toLocaleString('vi-VN')}
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#23180E]/45 p-3 backdrop-blur-[2px]">
      <div className="relative flex h-[min(82vh,460px)] w-[min(95vw,380px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#5E452E] bg-[#FAF3E4] shadow-2xl">
        {/* Compact Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E2D4BA] bg-[#F2E7D2] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#9E6E42] text-white shadow-sm">
              <Home className="h-4 w-4" />
            </div>
            <span className="text-sm font-black text-[#43311F]">Ngoại thất</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-xl bg-[#FFF7E2] px-2 py-0.5 text-xs font-black text-[#B36E16] ring-1 ring-[#E4C996]">
              <Coins className="h-3.5 w-3.5" />
              <span className="tabular-nums">{coins.toLocaleString('vi-VN')}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E4D6BA] text-[#4B3723] hover:bg-[#D5C39F]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3 Crisp Tabs */}
        <div className="grid shrink-0 grid-cols-3 gap-1.5 px-3 pt-2.5 pb-1">
          {(
            [
              { id: 'fence', label: 'Hàng rào' },
              { id: 'gate', label: 'Cổng' },
              { id: 'sign', label: 'Biển hiệu' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl py-1.5 text-xs font-black transition-colors ${
                tab === t.id
                  ? 'bg-[#5E452E] text-white shadow-sm'
                  : 'bg-[#ECE0C9] text-[#5E452E] hover:bg-[#E0D1B4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Grid Body */}
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
          {tab === 'fence' &&
            renderCards(
              FENCE_STYLE_CATALOG,
              current.fence,
              owned.fences,
              'fence',
              onSelectFence
            )}
          {tab === 'gate' &&
            renderCards(
              GATE_STYLE_CATALOG,
              current.gate,
              owned.gates,
              'gate',
              onSelectGate
            )}
          {tab === 'sign' &&
            renderCards(
              SIGN_STYLE_CATALOG,
              current.sign,
              owned.signs,
              'sign',
              onSelectSign
            )}
        </div>
      </div>
    </div>
  );
}

