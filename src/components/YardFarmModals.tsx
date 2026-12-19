import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Grid3X3,
  HeartPulse,
  Move,
  Package,
  Plus,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Sprout,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  ANIMAL_PRODUCT_SELL_PRICES,
  ANIMAL_SPECS,
  CoopItemKind,
  CROP_CATALOG,
  CropKind,
  FarmAnimal,
  FarmAnimalSpecies,
  FarmSupplyKind,
  FEED_DURATION_MS,
  formatCountdown,
  formatShortDuration,
  getAllProductsSellValue,
  getCoopSpecies,
  getCropSpec,
  getCropStage,
  getNextPotPrice,
  getTotalPotCount,
  getYardCatalogItem,
  isCoopKind,
  MAX_TERRACOTTA_POTS,
  PlacedYardItem,
  SellableProductKind,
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
    <div className="pointer-events-auto absolute left-3 top-[60px] z-20 flex max-h-[min(68vh,490px)] w-[min(92vw,340px)] flex-col overflow-hidden rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF3E4]/96 text-xs text-[#43311F] shadow-2xl backdrop-blur-sm sm:left-4">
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
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#CDB892] bg-white/75 p-4 text-center">
              <Package className="h-7 w-7 text-[#9C8261]" />
              <div className="text-[11px] font-bold leading-relaxed text-[#6E5338]">
                Chưa có đồ sân nào trong túi. Bạn có thể lại quầy Shop Sân Vườn bên phải hàng rào để mua chậu và đồ trang trí, hoặc cất bớt đồ từ sân vào đây.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {yardFarm.storedCoops.map((coop) => {
                const cat = getYardCatalogItem(coop.kind);
                const sp = getCoopSpecies(coop.kind);
                const cap = ANIMAL_SPECS[sp].coopCapacity;
                return (
                  <button
                    key={coop.uid}
                    type="button"
                    onClick={() => {
                      onChangeYardMode('build');
                      onStartPlaceStoredCoop(coop);
                      onClose();
                    }}
                    className="flex flex-col items-start gap-1.5 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1.5 text-left shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'yardItem', yardKind: coop.kind }}
                        alt={cat.name}
                        className="h-full w-full"
                      />
                      <span className="absolute top-1 right-1 rounded-md bg-[#2E8F46] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                        {coop.animals.length}/{cap}
                      </span>
                    </div>
                    <span className="line-clamp-2 w-full px-0.5 text-[10.5px] font-bold leading-tight text-[#43311F]">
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
                    onClick={() => {
                      onChangeYardMode('build');
                      onStartPlaceStoredPot(pot);
                      onClose();
                    }}
                    className="flex flex-col items-start gap-1.5 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1.5 text-left shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'crop', cropKind: pot.crop.kind }}
                        alt={`Chậu ${spec.name}`}
                        className="h-full w-full"
                      />
                      <span
                        className={`absolute top-1 right-1 rounded-md px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-sm ${
                          ready ? 'bg-[#EA8B43]' : 'bg-[#2E8F46]'
                        }`}
                      >
                        {ready ? 'Chín' : 'Đang lớn'}
                      </span>
                    </div>
                    <span className="line-clamp-2 w-full px-0.5 text-[10.5px] font-bold leading-tight text-[#43311F]">
                      Chậu · {spec.name}
                    </span>
                  </button>
                );
              })}

              {bagEntries.map(({ catalog, count }) => (
                <button
                  key={catalog.kind}
                  type="button"
                  onClick={() => {
                    onChangeYardMode('build');
                    onStartPlaceFromBag(catalog.kind);
                    onClose();
                  }}
                  className="flex flex-col items-start gap-1.5 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1.5 text-left shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                    <ItemThumbnail3D
                      spec={{ kind: 'yardItem', yardKind: catalog.kind }}
                      alt={catalog.name}
                      className="h-full w-full"
                    />
                    <span className="absolute top-1 right-1 rounded-md bg-[#2E8F46] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                      x{count}
                    </span>
                  </div>
                  <span className="line-clamp-2 w-full px-0.5 text-[10.5px] font-bold leading-tight text-[#43311F]">
                    {catalog.name}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-[#DCEBFA] bg-[#F2F8FE] p-2.5 text-[11px] font-semibold leading-relaxed text-[#2C5574]">
              Chạm trực tiếp vào chậu, chuồng hoặc đồ trang trí trên sân để di chuyển, xoay 45° hoặc cất vào túi. Vật nuôi và cây đang trồng đều được giữ nguyên khi cất.
            </div>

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
                    <div className="text-[10.5px] font-semibold text-[#7A6043]">
                      {isCoopKind(selectedItem.kind)
                        ? `Đang nuôi ${selectedItem.animals?.length ?? 0}/${ANIMAL_SPECS[getCoopSpecies(selectedItem.kind as CoopItemKind)].coopCapacity} con`
                        : selectedItem.crop
                        ? `Đang trồng: ${getCropSpec(selectedItem.crop.kind).name}`
                        : selectedCat.shortDesc}
                    </div>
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
      desc: '1 túi giúp 1 con gà no 2 tiếng.',
      unit: 'túi',
      count: yardFarm.supplies.chickenFeed,
      accent: 'text-[#B45309]',
      btnClass: 'bg-[#D9822B] text-white hover:bg-[#BF6E1E]',
      qtys: [1, 5, 10],
    },
    {
      kind: 'cowFeed',
      title: 'Thức ăn bò sữa',
      desc: '1 túi giúp 1 con bò sữa no 2 tiếng.',
      unit: 'túi',
      count: yardFarm.supplies.cowFeed,
      accent: 'text-[#2E8F46]',
      btnClass: 'bg-[#36A652] text-white hover:bg-[#2E8F46]',
      qtys: [1, 5, 10],
    },
    {
      kind: 'medicine',
      title: 'Thuốc thú y',
      desc: 'Chữa khỏi ngay cho 1 vật nuôi bị bệnh.',
      unit: 'lọ',
      count: yardFarm.supplies.medicine,
      accent: 'text-[#0E8A8A]',
      btnClass: 'bg-[#1D9A9A] text-white hover:bg-[#178080]',
      qtys: [1, 3],
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[min(90vh,700px)] w-[min(96vw,800px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5D7BE] bg-[#3E9E52] px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 shrink-0" />
            <div>
              <h2 className="text-base font-black tracking-tight sm:text-lg">Shop Sân Vườn</h2>
              <p className="text-[11px] font-semibold text-white/85">
                Chậu đất nung, vật tư nông trại và đồ trang trí sân vườn
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-white/18 px-3 py-1.5 text-sm font-black tabular-nums">
              <Coins className="h-4 w-4 text-[#FFE066]" />
              <span>{coins.toLocaleString('vi-VN')}</span>
            </div>
            <button
              type="button"
              aria-label="Đóng Shop Sân Vườn"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="chat-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Terracotta Pot Spotlight */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-black text-[#43311F]">Chậu trồng cây</h3>
              <span className="text-xs font-bold text-[#7A6043] tabular-nums">
                Đã sở hữu {totalPots}/{MAX_TERRACOTTA_POTS} chậu
              </span>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border-2 border-[#D9B896] bg-white p-3.5 shadow-sm sm:flex-row sm:items-center">
              <div className="h-24 w-24 shrink-0 self-center overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1.5">
                <ItemThumbnail3D
                  spec={{ kind: 'yardItem', yardKind: 'terracotta-pot' }}
                  alt="Chậu đất nung"
                  className="h-full w-full"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-black text-[#43311F]">Chậu đất nung</div>
                <p className="text-xs font-semibold text-[#6F563B]">
                  Đặt tự do trên sân nhà (tối đa 24 chậu), sau đó chạm vào mặt chậu để chọn cây trồng. 12 chậu đầu giá tăng dần ổn định, 12 chậu sau giá tăng cao hơn.
                </p>
                <div className="text-[11px] font-bold text-[#8A6D4D]">
                  {totalPots < 12
                    ? `Chậu thứ ${totalPots + 1} · Nhóm 12 chậu đầu`
                    : totalPots < MAX_TERRACOTTA_POTS
                    ? `Chậu thứ ${totalPots + 1} · Nhóm 12 chậu cao cấp`
                    : 'Đã mua đủ tối đa 24 chậu'}
                </div>
              </div>

              <div className="shrink-0">
                {nextPotPrice === null ? (
                  <button
                    type="button"
                    disabled
                    className="w-full rounded-xl bg-[#E4D7BF] px-4 py-2.5 text-xs font-extrabold text-[#7B6449] sm:w-auto"
                  >
                    Đã đạt 24/24
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={coins < nextPotPrice}
                    onClick={onBuyPot}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition-colors sm:w-auto ${
                      coins >= nextPotPrice
                        ? 'bg-[#C8754F] text-white hover:bg-[#B2613D]'
                        : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{nextPotPrice.toLocaleString('vi-VN')} Xu</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Farm Supplies */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-black text-[#43311F]">Vật tư nông trại</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {supplyCards.map((s) => (
                <div
                  key={s.kind}
                  className="flex flex-col gap-3 rounded-2xl border border-[#DFCEB2] bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FAF4E7] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'farmProduct', productKind: s.kind }}
                        alt={s.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-[#43311F]">{s.title}</div>
                      <p className="text-[10.5px] font-semibold leading-snug text-[#6F563B]">
                        {s.desc}
                      </p>
                      <div className={`mt-0.5 text-[11px] font-bold tabular-nums ${s.accent}`}>
                        Đang có: {s.count} {s.unit}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`mt-auto grid gap-1.5 ${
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
                          className={`rounded-xl py-2 text-[10.5px] font-extrabold transition-colors tabular-nums ${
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
            <p className="text-[11px] font-semibold text-[#7A6043]">
              Lưu ý: Gà con và bê con được mua trực tiếp bên trong từng chuồng trên sân. Hạt giống chọn trực tiếp khi chạm vào chậu đất nung.
            </p>
          </section>

          {/* Yard Decor */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-black text-[#43311F]">Đồ trang trí sân vườn</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {decorItems.map((item) => {
                const price = item.shopPrice ?? 0;
                const ok = coins >= price;
                const owned = yardFarm.bag[item.kind] ?? 0;
                return (
                  <div
                    key={item.kind}
                    className="flex flex-col gap-2 rounded-2xl border border-[#DFCEB2] bg-white p-2.5 shadow-sm"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
                      <ItemThumbnail3D
                        spec={{ kind: 'yardItem', yardKind: item.kind }}
                        alt={item.name}
                        className="h-full w-full"
                      />
                      {owned > 0 && (
                        <span className="absolute top-1.5 right-1.5 rounded-md bg-[#4B3723]/85 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          Túi: {owned}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold text-[#43311F]">
                        {item.name}
                      </div>
                      <div className="line-clamp-1 text-[10.5px] font-semibold text-[#7A6043]">
                        {item.shortDesc}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => onBuyDecor(item.kind)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition-colors tabular-nums ${
                        ok
                          ? 'bg-[#EA8B43] text-white hover:bg-[#D57731]'
                          : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>{price.toLocaleString('vi-VN')} Xu</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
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
  const feedPrice = SUPPLY_PRICES[spec.feedKind];
  const animals: FarmAnimal[] = coop.animals ?? [];
  const hungryCount = animals.filter(
    (a) => !a.productReady && (a.fedUntil === null || nowMs >= a.fedUntil)
  ).length;
  const readyCount = animals.filter((a) => a.productReady).length;
  const slots = Array.from({ length: spec.coopCapacity }, (_, i) => animals[i] ?? null);

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[min(90vh,660px)] w-[min(96vw,700px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5D7BE] bg-[#F2E7D2] px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-base font-black text-[#43311F] sm:text-lg">
              {species === 'chicken' ? 'Chuồng gà' : 'Chuồng bò sữa'} ({animals.length}/{spec.coopCapacity})
            </h2>
            <p className="text-[11px] font-semibold text-[#755B40]">
              1 túi {spec.feedName.toLowerCase()} = no 2 tiếng · Lớn sau {spec.growHours} tiếng ({spec.feedsToGrow} lần ăn) · Thu hoạch {spec.productName.toLowerCase()}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng bảng chuồng"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5D4B4] text-[#43311F] hover:bg-[#D8C199]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Supply & Bulk Action Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E8DCC6] bg-white/75 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-bold text-[#533D28] tabular-nums">
            <span className="flex items-center gap-1">
              <Coins className="h-3.5 w-3.5 text-[#D89614]" />
              {coins.toLocaleString('vi-VN')} xu
            </span>
            <span className="text-[#C7B393]" aria-hidden="true">·</span>
            <span>{spec.feedName}: {feedCount} túi</span>
            <span className="text-[#C7B393]" aria-hidden="true">·</span>
            <span>Thuốc: {supplies.medicine} lọ</span>
          </div>

          <div className="flex items-center gap-1.5">
            {hungryCount > 1 && (
              <button
                type="button"
                onClick={() => onFeedAll(coop.uid)}
                className="flex items-center gap-1 rounded-xl bg-[#36A652] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#2E8F46]"
              >
                <Utensils className="h-3.5 w-3.5" />
                <span>Cho ăn tất cả ({hungryCount})</span>
              </button>
            )}
            {readyCount > 1 && (
              <button
                type="button"
                onClick={() => onHarvestAll(coop.uid)}
                className="flex items-center gap-1 rounded-xl bg-[#EA8B43] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#D57731]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Thu hoạch tất cả ({readyCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Animal Slots Grid */}
        <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-4">
          <div
            className={`grid gap-3 ${
              spec.coopCapacity === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
            }`}
          >
            {slots.map((animal, idx) => {
              if (!animal) {
                const canAfford = coins >= spec.babyPrice;
                return (
                  <div
                    key={`empty-${idx}`}
                    className="flex min-h-[210px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#D3C09E] bg-white/55 p-4 text-center"
                  >
                    <div className="h-16 w-16 overflow-hidden rounded-xl bg-[#F4ECE0] p-1 opacity-80">
                      <ItemThumbnail3D
                        spec={{ kind: 'farmAnimal', species, stage: 'baby' }}
                        alt={spec.babyName}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="text-[11px] font-bold text-[#7A6043]">Ô trống #{idx + 1}</div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyAnimal(coop.uid, species)}
                      className={`flex items-center gap-1 rounded-xl px-3.5 py-2 text-[11px] font-extrabold shadow-sm transition-colors tabular-nums ${
                        canAfford
                          ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                          : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        Mua {spec.babyName.toLowerCase()} ({spec.babyPrice} xu)
                      </span>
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
              const feedNeedsCoin = feedCount <= 0;
              const feedAffordable = !feedNeedsCoin || coins >= feedPrice;
              const medNeedsCoin = supplies.medicine <= 0;
              const medAffordable = !medNeedsCoin || coins >= SUPPLY_PRICES.medicine;
              const showSpoiledText = spoiledNoticeAnimalId === animal.id;

              return (
                <div
                  key={animal.id}
                  className={`flex flex-col gap-2.5 rounded-2xl border-2 p-3 shadow-sm ${
                    animal.isSick
                      ? 'border-[#9B5DE5] bg-[#F7F0FF]'
                      : animal.productReady
                      ? 'border-[#EA8B43] bg-[#FFF8EE]'
                      : 'border-[#DFCEB2] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl p-1 ${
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
                      <div className="truncate text-xs font-black text-[#43311F]">
                        {animal.stage === 'baby' ? spec.babyName : spec.adultName} #{idx + 1}
                      </div>
                      <div className="text-[10.5px] font-bold text-[#7A6043]">
                        {animal.stage === 'baby'
                          ? `Còn bé · Ăn ${animal.babyFeedsDone}/${spec.feedsToGrow} lần`
                          : 'Trưởng thành'}
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] font-extrabold ${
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
                          ? 'Đang bị bệnh'
                          : animal.productReady
                          ? `Sẵn sàng thu hoạch ${spec.productName.toLowerCase()}`
                          : isFull
                          ? `Đang no · ${formatCountdown(remainingMs)}`
                          : 'Đang đói bụng'}
                      </div>
                    </div>
                  </div>

                  {isFull && (
                    <div className="space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9DEC8]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            animal.isSick ? 'bg-[#9333EA]' : 'bg-[#36A652]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-[#7A6043] tabular-nums">
                        <span>{animal.isSick ? 'Hãy chữa trước khi hết giờ' : 'Đang tiêu hóa'}</span>
                        <span>{formatCountdown(remainingMs)}</span>
                      </div>
                    </div>
                  )}

                  {showSpoiledText && (
                    <div className="text-[10.5px] font-extrabold text-[#9333EA]">
                      thú cưng bệnh nên sản phẩm mất rồi
                    </div>
                  )}

                  <div className="mt-auto flex flex-col gap-1.5 pt-1">
                    {animal.isSick && (
                      <button
                        type="button"
                        disabled={!medAffordable}
                        onClick={() => onCureAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold text-white transition-colors ${
                          medAffordable
                            ? 'bg-[#8B3DFF] hover:bg-[#762AE8]'
                            : 'cursor-not-allowed bg-[#D7C6EB] text-[#6B5487]'
                        }`}
                      >
                        <HeartPulse className="h-3.5 w-3.5" />
                        <span>
                          {medNeedsCoin ? `Chữa bệnh (${SUPPLY_PRICES.medicine} xu)` : 'Chữa bệnh (1 lọ)'}
                        </span>
                      </button>
                    )}

                    {animal.productReady && (
                      <button
                        type="button"
                        onClick={() => onHarvestAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold text-white transition-colors ${
                          animal.productSpoiled
                            ? 'bg-[#9E6B9E] hover:bg-[#8A588A]'
                            : 'bg-[#EA8B43] hover:bg-[#D57731]'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Thu hoạch</span>
                      </button>
                    )}

                    {canFeedNow && (
                      <button
                        type="button"
                        disabled={!feedAffordable}
                        onClick={() => onFeedAnimal(coop.uid, animal.id)}
                        className={`flex w-full items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-extrabold text-white transition-colors ${
                          feedAffordable
                            ? 'bg-[#36A652] hover:bg-[#2E8F46]'
                            : 'cursor-not-allowed bg-[#E6DAC4] text-[#8E785D]'
                        }`}
                      >
                        <Utensils className="h-3.5 w-3.5" />
                        <span>
                          {feedNeedsCoin ? `Cho ăn (${feedPrice} xu)` : 'Cho ăn (1 túi)'}
                        </span>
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
 * 4. TÚI NÔNG TRẠI MODAL (Shows & sells harvested crops + animal products)
 * ============================================================================ */

interface FarmBagModalProps {
  open: boolean;
  coins: number;
  yardFarm: YardFarmState;
  onClose: () => void;
  onSellProduct: (kind: SellableProductKind, qty: number) => void;
  onSellAllProducts: () => void;
}

export function FarmBagModal({
  open,
  coins,
  yardFarm,
  onClose,
  onSellProduct,
  onSellAllProducts,
}: FarmBagModalProps) {
  if (!open) return null;

  const totalSellValue = getAllProductsSellValue(yardFarm.products);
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

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#23180E]/55 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[min(88vh,640px)] w-[min(95vw,560px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#5E452E] bg-[#FAF3E4] text-[#43311F] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5D7BE] bg-[#F2E7D2] px-4 py-3">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#36A652]" />
            <h2 className="text-base font-black text-[#43311F]">Túi nông trại</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-white/85 px-2.5 py-1 text-xs font-black text-[#533D28] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-[#D89614]" />
              <span>{coins.toLocaleString('vi-VN')}</span>
            </div>
            <button
              type="button"
              aria-label="Đóng túi nông trại"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5D4B4] text-[#43311F] hover:bg-[#D8C199]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="chat-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black text-[#5A422B]">Nông sản & sản phẩm vật nuôi</h3>
              {totalSellValue > 0 && (
                <button
                  type="button"
                  onClick={onSellAllProducts}
                  className="flex items-center gap-1 rounded-xl bg-[#EA8B43] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition-colors hover:bg-[#D57731] tabular-nums"
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span>Bán tất cả (+{totalSellValue.toLocaleString('vi-VN')} xu)</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {productCards.map((p) => {
                const total = p.count * p.sellPrice;
                const canSell = p.count > 0;
                return (
                  <div
                    key={p.key}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center shadow-sm ${
                      canSell ? 'border-[#D8C39E] bg-white' : 'border-[#E7DBC5] bg-white/65 opacity-80'
                    }`}
                  >
                    <div className="relative h-16 w-16 overflow-hidden rounded-xl bg-[#FAF4E7] p-1">
                      <ItemThumbnail3D
                        spec={
                          p.isCrop
                            ? { kind: 'crop', cropKind: p.key as CropKind }
                            : { kind: 'farmProduct', productKind: p.key as 'egg' | 'milk' }
                        }
                        alt={p.label}
                        className="h-full w-full"
                      />
                      <span className="absolute right-0.5 bottom-0.5 rounded-md bg-[#2E8F46] px-1.5 py-0.5 text-[9.5px] font-black text-white tabular-nums">
                        x{p.count}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold leading-tight text-[#43311F]">
                      {p.label}
                    </div>
                    <div className="text-[10.5px] font-bold text-[#9A6B2F] tabular-nums">
                      {p.sellPrice} xu / {p.unit}
                    </div>

                    <div className="mt-auto grid w-full grid-cols-2 gap-1 pt-1">
                      <button
                        type="button"
                        disabled={!canSell}
                        onClick={() => onSellProduct(p.key, 1)}
                        className={`rounded-lg py-1.5 text-[10px] font-extrabold transition-colors ${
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
                        className={`rounded-lg py-1.5 text-[10px] font-extrabold transition-colors tabular-nums ${
                          canSell
                            ? 'bg-[#36A652] text-white hover:bg-[#2E8F46]'
                            : 'cursor-not-allowed bg-[#EFE8DA] text-[#9E8B72]'
                        }`}
                      >
                        {canSell ? `+${total}` : 'Hết'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {harvestedCrops.length === 0 && (
              <p className="rounded-xl border border-dashed border-[#D3C09E] bg-white/70 px-3 py-2 text-center text-[11px] font-semibold text-[#7A6043]">
                Chạm vào mặt chậu đất nung ngoài sân để trồng cây, khi chín thu hoạch sẽ nằm tại đây.
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-black text-[#5A422B]">Vật tư nông trại</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { kind: 'chickenFeed' as const, label: 'Thức ăn gà', count: yardFarm.supplies.chickenFeed },
                  { kind: 'cowFeed' as const, label: 'Thức ăn bò sữa', count: yardFarm.supplies.cowFeed },
                  { kind: 'medicine' as const, label: 'Thuốc thú y', count: yardFarm.supplies.medicine },
                ]
              ).map((s) => (
                <div
                  key={s.kind}
                  className="flex items-center gap-2 rounded-2xl border border-[#DFCEB2] bg-white p-2 shadow-sm"
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#FAF4E7] p-0.5">
                    <ItemThumbnail3D
                      spec={{ kind: 'farmProduct', productKind: s.kind }}
                      alt={s.label}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[10.5px] font-extrabold text-[#43311F]">
                      {s.label}
                    </div>
                    <div className="text-xs font-black text-[#4B3723] tabular-nums">x{s.count}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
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
              <div className="line-clamp-1 text-[10px] font-semibold text-[#7A6043]">
                {spec.usageNote}
              </div>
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
            title={`${crop.name} · ${crop.seedPrice} xu · ${formatShortDuration(crop.growMs)} · ${crop.usageNote}`}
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
