import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Gem,
  Layers,
  RotateCw,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getShopSetPurchaseInfo,
  MySimConfig,
  OwnedWardrobe,
  SHOP_ACCESSORY_HATS,
  SHOP_ACCESSORY_SHOES,
  SHOP_CLOTHING_BOTTOMS,
  SHOP_CLOTHING_SETS,
  SHOP_CLOTHING_TOPS,
  ShopBottomListing,
  ShopHatListing,
  ShopSetListing,
  ShopShoeListing,
  ShopTopListing,
} from '../types/mysims';
import { ItemThumbnail3D } from './ItemThumbnail3D';

export type ShoppingTab = 'set' | 'top' | 'bottom' | 'accessory';

interface FashionShoppingModalProps {
  open: boolean;
  initialTab?: ShoppingTab;
  coins: number;
  gems: number;
  simConfig: MySimConfig;
  ownedWardrobe: OwnedWardrobe;
  onClose: () => void;
  onBuySet: (listing: ShopSetListing) => boolean;
  onBuyTop: (listing: ShopTopListing) => boolean;
  onBuyBottom: (listing: ShopBottomListing) => boolean;
  onBuyHat: (listing: ShopHatListing) => boolean;
  onBuyShoe: (listing: ShopShoeListing) => boolean;
  onWearSet: (listing: ShopSetListing) => void;
  onWearTop: (listing: ShopTopListing) => void;
  onWearBottom: (listing: ShopBottomListing) => void;
  onWearHat: (listing: ShopHatListing) => void;
  onWearShoe: (listing: ShopShoeListing) => void;
}

export function FashionShoppingModal({
  open,
  initialTab = 'set',
  coins,
  gems,
  simConfig,
  ownedWardrobe,
  onClose,
  onBuySet,
  onBuyTop,
  onBuyBottom,
  onBuyHat,
  onBuyShoe,
  onWearSet,
  onWearTop,
  onWearBottom,
  onWearHat,
  onWearShoe,
}: FashionShoppingModalProps) {
  const [tab, setTab] = useState<ShoppingTab>(initialTab);
  const [backViewIds, setBackViewIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const toggleBackView = (id: string) => {
    setBackViewIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col bg-[#FAF3E4] text-[#43311F]">
      {/* Header Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-[#E2D3B5] bg-[#F2E7D2] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7A4B9E] text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold leading-tight sm:text-lg">
              Trung Tâm Shopping
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-[#DFCFAF] bg-white px-3 py-1.5 shadow-sm">
            <span className="flex items-center gap-1 text-xs font-extrabold text-[#43311F]">
              <Coins className="h-4 w-4 text-[#E39B1D]" />
              <span className="tabular-nums">{coins.toLocaleString('vi-VN')}</span>
            </span>
            <span className="flex items-center gap-1 text-xs font-extrabold text-[#236D94]">
              <Gem className="h-4 w-4 text-[#37B2EC]" />
              <span className="tabular-nums">{gems}</span>
            </span>
          </div>

          <button
            type="button"
            aria-label="Đóng Trung Tâm Shopping"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D8C5A0] bg-white text-[#43311F] shadow-sm hover:bg-[#EFE1C4]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* 4 tabs: Set | Áo | Quần | Phụ kiện (Shop Phụ Kiện) */}
      <div className="shrink-0 border-b border-[#E5D7BE] bg-[#F7EFE0] px-4 py-2.5 sm:px-6">
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5 rounded-2xl bg-[#EAE0C8] p-1">
          {(
            [
              { id: 'set', label: 'Set', Icon: Sparkles },
              { id: 'top', label: 'Áo', Icon: Shirt },
              { id: 'bottom', label: 'Quần', Icon: Layers },
              { id: 'accessory', label: 'Phụ kiện', Icon: Crown },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#7A4B9E] text-white shadow-sm'
                  : 'text-[#5E4730] hover:bg-white/70'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Item Grid */}
      <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {tab === 'set' ? (
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {SHOP_CLOTHING_SETS.map((listing) => {
              const setInfo = getShopSetPurchaseInfo(listing, ownedWardrobe);
              const owned = setInfo.fullyOwned;
              const priceToPay = setInfo.effectivePrice;
              const canAfford = coins >= priceToPay;
              const hasBackAccessory = listing.unlocks.backItems.length > 0;
              const showBack = Boolean(backViewIds[listing.id]);
              return (
                <div
                  key={listing.id}
                  className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#DFCFAF] bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-1">
                      <ItemThumbnail3D
                        spec={{
                          kind: 'preset',
                          id: listing.id,
                          patch: listing.patch,
                          bodyType: simConfig.bodyType,
                          skinColor: simConfig.skinColor,
                          eyeColor: simConfig.eyeColor,
                          hairColor: listing.patch.hairColor || simConfig.hairColor,
                          hairStyle: listing.patch.hairStyle || simConfig.hairStyle,
                          hideHair: !listing.includesHair && listing.patch.hat !== 'straw-hat',
                          viewYaw: showBack ? Math.PI - 0.32 : 0.24,
                        }}
                        alt={listing.label}
                        className="h-full w-full"
                        eager
                      />
                      {/* Small bonus pills like +tóc, +balo */}
                      {listing.bonusBadges.length > 0 && (
                        <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                          {listing.bonusBadges.map((b) => (
                            <span
                              key={b}
                              className="rounded-md bg-[#4E7A56] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white shadow-sm"
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      )}
                      {owned && (
                        <span className="absolute top-2 left-2 flex items-center gap-1 rounded-md bg-[#36A652] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                          <Check className="h-3 w-3" />
                          Đã sở hữu
                        </span>
                      )}
                      {!owned && setInfo.hasDiscount && (
                        <span className="absolute top-2 left-2 rounded-md bg-[#E06A2E] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                          Đã trừ món có
                        </span>
                      )}
                      {hasBackAccessory && (
                        <button
                          type="button"
                          onClick={() => toggleBackView(listing.id)}
                          className="absolute right-2 bottom-2 flex items-center gap-1 rounded-lg border border-[#D8C5A0] bg-white/95 px-2 py-1 text-[10px] font-extrabold text-[#4B3723] shadow-sm hover:bg-[#FCF6EA]"
                        >
                          <RotateCw className="h-3 w-3" />
                          <span>{showBack ? 'Mặt trước' : 'Mặt sau'}</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <div className="text-sm font-extrabold text-[#43311F]">{listing.label}</div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#7A5E42]">
                        {listing.contentsLabel}
                      </div>
                      {!listing.includesHair && (
                        <div className="mt-1 text-[10px] font-bold text-[#9A6B43]">
                          Không kèm tóc (mua về giữ nguyên tóc bạn đang dùng)
                        </div>
                      )}
                    </div>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWearSet(listing);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#36A652] py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-[#2C8D44] active:scale-95"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mặc ngay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuySet(listing)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-colors ${
                        canAfford
                          ? 'bg-[#7A4B9E] text-white hover:bg-[#663C87] active:scale-95'
                          : 'bg-[#EAE2D3] text-[#9A8B77]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>
                        {canAfford
                          ? setInfo.hasDiscount
                            ? `Mua phần còn lại · ${priceToPay.toLocaleString('vi-VN')}`
                            : `Mua trọn bộ · ${priceToPay.toLocaleString('vi-VN')}`
                          : `Thiếu xu (${priceToPay.toLocaleString('vi-VN')})`}
                      </span>
                      {setInfo.hasDiscount && (
                        <span className="text-[10px] font-semibold line-through opacity-75">
                          {listing.price.toLocaleString('vi-VN')}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : tab === 'top' ? (
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {SHOP_CLOTHING_TOPS.map((listing) => {
              const owned = ownedWardrobe.tops.includes(listing.id);
              const canAfford = coins >= listing.price;
              return (
                <div
                  key={listing.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="space-y-2">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-1">
                      <ItemThumbnail3D
                        spec={{
                          kind: 'top',
                          top: listing.id,
                          topColor: listing.defaultTopColor,
                          bodyType: simConfig.bodyType,
                          bowColor: simConfig.bowColor,
                        }}
                        alt={listing.label}
                        className="h-full w-full"
                        eager
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-[#4E7A56] px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                        Mới
                      </span>
                      {owned && (
                        <span className="absolute top-1.5 left-1.5 flex items-center gap-0.5 rounded bg-[#36A652] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                          <Check className="h-2.5 w-2.5" />
                          Đã mua
                        </span>
                      )}
                    </div>
                    <div className="text-center text-xs font-extrabold text-[#43311F]">
                      {listing.label}
                    </div>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWearTop(listing);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl bg-[#36A652] py-2 text-xs font-extrabold text-white hover:bg-[#2C8D44]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mặc ngay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyTop(listing)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition-colors ${
                        canAfford
                          ? 'bg-[#7A4B9E] text-white hover:bg-[#663C87] active:scale-95'
                          : 'bg-[#EAE2D3] text-[#9A8B77]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>
                        {canAfford
                          ? `Mua ${listing.price.toLocaleString('vi-VN')}`
                          : `Thiếu (${listing.price.toLocaleString('vi-VN')})`}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : tab === 'accessory' ? (
          <div className="mx-auto max-w-[1440px] space-y-6">
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#43311F]">
                <Crown className="h-4 w-4 text-[#7A4B9E]" />
                <span>Shop Phụ Kiện — Mũ đội đầu</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {SHOP_ACCESSORY_HATS.map((listing) => {
                  const owned = (ownedWardrobe.hats ?? []).includes(listing.id);
                  const canAfford = coins >= listing.price;
                  return (
                    <div
                      key={listing.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-1">
                          <ItemThumbnail3D
                            spec={{
                              kind: 'hat',
                              hat: listing.id,
                              hairColor: simConfig.hairColor,
                            }}
                            alt={listing.label}
                            className="h-full w-full"
                            eager
                          />
                          <span className="absolute bottom-1.5 left-1.5 rounded bg-[#4E7A56] px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                            Mới
                          </span>
                          {owned && (
                            <span className="absolute top-1.5 left-1.5 flex items-center gap-0.5 rounded bg-[#36A652] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                              <Check className="h-2.5 w-2.5" />
                              Đã mua
                            </span>
                          )}
                        </div>
                        <div className="text-center text-xs font-extrabold text-[#43311F]">
                          {listing.label}
                        </div>
                      </div>
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            onWearHat(listing);
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl bg-[#36A652] py-2 text-xs font-extrabold text-white hover:bg-[#2C8D44]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Đội ngay</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyHat(listing)}
                          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition-colors ${
                            canAfford
                              ? 'bg-[#7A4B9E] text-white hover:bg-[#663C87] active:scale-95'
                              : 'bg-[#EAE2D3] text-[#9A8B77]'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>
                            {canAfford
                              ? `Mua ${listing.price.toLocaleString('vi-VN')}`
                              : `Thiếu (${listing.price.toLocaleString('vi-VN')})`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#43311F]">
                <Sparkles className="h-4 w-4 text-[#7A4B9E]" />
                <span>Giày &amp; Dép</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {SHOP_ACCESSORY_SHOES.map((listing) => {
                  const owned = ownedWardrobe.shoes.includes(listing.id);
                  const canAfford = coins >= listing.price;
                  return (
                    <div
                      key={listing.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-1">
                          <ItemThumbnail3D
                            spec={{
                              kind: 'shoe',
                              shoeStyle: listing.id,
                              sockStyle: 'barefoot',
                              skinColor: simConfig.skinColor,
                            }}
                            alt={listing.label}
                            className="h-full w-full"
                            eager
                          />
                          <span className="absolute bottom-1.5 left-1.5 rounded bg-[#4E7A56] px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                            Mới
                          </span>
                          {owned && (
                            <span className="absolute top-1.5 left-1.5 flex items-center gap-0.5 rounded bg-[#36A652] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                              <Check className="h-2.5 w-2.5" />
                              Đã mua
                            </span>
                          )}
                        </div>
                        <div className="text-center text-xs font-extrabold text-[#43311F]">
                          {listing.label}
                        </div>
                      </div>
                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            onWearShoe(listing);
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl bg-[#36A652] py-2 text-xs font-extrabold text-white hover:bg-[#2C8D44]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Mang ngay</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyShoe(listing)}
                          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition-colors ${
                            canAfford
                              ? 'bg-[#7A4B9E] text-white hover:bg-[#663C87] active:scale-95'
                              : 'bg-[#EAE2D3] text-[#9A8B77]'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>
                            {canAfford
                              ? `Mua ${listing.price.toLocaleString('vi-VN')}`
                              : `Thiếu (${listing.price.toLocaleString('vi-VN')})`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : SHOP_CLOTHING_BOTTOMS.length > 0 ? (
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {SHOP_CLOTHING_BOTTOMS.map((listing) => {
              const owned = ownedWardrobe.bottoms.includes(listing.id);
              const canAfford = coins >= listing.price;
              return (
                <div
                  key={listing.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-1">
                      <ItemThumbnail3D
                        spec={{
                          kind: 'bottom',
                          bottom: listing.id,
                          bottomColor: listing.defaultBottomColor,
                          bodyType: simConfig.bodyType,
                        }}
                        alt={listing.label}
                        className="h-full w-full"
                        eager
                      />
                    </div>
                    <div className="text-center text-xs font-extrabold text-[#43311F]">
                      {listing.label}
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        onWearBottom(listing);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl bg-[#36A652] py-2 text-xs font-extrabold text-white hover:bg-[#2C8D44]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mặc ngay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyBottom(listing)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold ${
                        canAfford
                          ? 'bg-[#7A4B9E] text-white hover:bg-[#663C87]'
                          : 'bg-[#EAE2D3] text-[#9A8B77]'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      <span>
                        {canAfford
                          ? `Mua ${listing.price.toLocaleString('vi-VN')}`
                          : `Thiếu (${listing.price.toLocaleString('vi-VN')})`}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D6C29D] bg-white/75 p-8 text-center">
            <Layers className="h-8 w-8 text-[#B59B74]" />
            <div className="text-sm font-extrabold text-[#5E4730]">Chưa có quần lẻ mới</div>
            <p className="text-xs font-semibold text-[#8A7053]">
              Các mẫu quần/short mới hiện đang đi kèm trong mục Set — quần lẻ sẽ sớm cập nhật thêm!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
