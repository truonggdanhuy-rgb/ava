import { useState } from 'react';
import {
  Activity,
  BatteryCharging,
  BedDouble,
  Cat,
  Check,
  ChevronLeft,
  ChefHat,
  Coins,
  Copy,
  Dog,
  Droplets,
  Flame,
  Frame,
  Grid3X3,
  Hand,
  Hammer,
  Heart,
  Home,
  Laugh,
  Layers,
  Lightbulb,
  MapPin,
  MessageCircle,
  MessageCircleHeart,
  Move,
  Music,
  PaintBucket,
  Plus,
  RotateCcw,
  RotateCw,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Smile,
  Sofa,
  Sparkles,
  Star,
  Trash2,
  Tv,
  User,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  DEFAULT_MYSIM_BOY,
  DEFAULT_MYSIM_GIRL,
  MYSIM_BOTTOM_PALETTES,
  MYSIM_DECAL_OPTIONS,
  MYSIM_EXPRESSION_OPTIONS,
  MYSIM_EYE_PALETTES,
  MYSIM_HAIR_PALETTES,
  MYSIM_HAIRSTYLE_OPTIONS,
  MYSIM_HAND_ITEM_OPTIONS,
  MYSIM_MASCOT_OPTIONS,
  MYSIM_OUTFIT_OPTIONS,
  MYSIM_SHOE_PALETTES,
  MYSIM_SKIN_PALETTES,
  MYSIM_TOP_PALETTES,
  MySimAction,
  MySimCameraView,
  MySimConfig,
} from '../types/mysims';
import {
  FLOOR_OPTIONS,
  FurnitureKind,
  getCatalogItem,
  HouseRoomId,
  MYSIMS_FURNITURE_CATALOG,
  MySimsHouseState,
  PlacedItem,
  ROOM_OPTIONS,
  RoomFloor,
  RoomWallpaper,
  WALLPAPER_OPTIONS,
} from '../types/mysimsHouse';
import { TOWN_EMPTY_LOTS, TownLandmarkInfo } from '../types/mysimsTown';
import {
  ActiveCookingJob,
  COOKING_RECIPES,
  CookingRecipe,
  ControlledSim,
  formatGameClock,
  getOverallMoodLabel,
  getPetNoun,
  getPetSpecies,
  getRelationshipStage,
  getRoomVietnameseName,
  HouseholdState,
  PuppyActionId,
  SimNeeds,
  SOCIAL_ACTIONS,
  SocialActionId,
} from '../types/simsLife';
import { HouseMode, PlacingItemDraft, SimActivityKind } from './MySimsHouseViewport3D';

export type MySimScreen = 'house' | 'wardrobe' | 'town';
export type EntityMenuType = 'partner' | 'puppy' | null;
export type PhoneAppId =
  | 'home'
  | 'map'
  | 'shop'
  | 'floor-cat'
  | 'wall-cat'
  | 'decor-cat'
  | 'paint'
  | 'wardrobe'
  | 'emotes'
  | 'chat'
  | 'cooking'
  | 'puppy'
  | 'needs'
  | 'settings';

interface MySimsHouseHUDProps {
  screen: MySimScreen;
  activeRoom: HouseRoomId;
  houseState: MySimsHouseState;
  household: HouseholdState;
  activeCookingJob: ActiveCookingJob | null;
  cookingProgressPct: number;
  simActivity: SimActivityKind | null;
  simConfig: MySimConfig;
  houseSimAction: MySimAction;
  wardrobeAction: MySimAction;
  wardrobeCamera: MySimCameraView;
  mode: HouseMode;
  selectedItem: PlacedItem | null;
  placingItem: PlacingItemDraft | null;
  gridSnap: boolean;
  coins: number;
  phoneOpen: boolean;
  phoneApp: PhoneAppId;
  entityMenu: EntityMenuType;
  selectedTownLandmark: TownLandmarkInfo | null;
  onSetPhoneOpen: (open: boolean) => void;
  onSetPhoneApp: (app: PhoneAppId) => void;
  onSetEntityMenu: (menu: EntityMenuType) => void;
  onClearTownLandmark: () => void;
  onChangeScreen: (screen: MySimScreen) => void;
  onSelectRoom: (room: HouseRoomId) => void;
  onChangeMode: (mode: HouseMode) => void;
  onSetHouseSimAction: (action: MySimAction) => void;
  onSetWardrobeAction: (action: MySimAction) => void;
  onSetWardrobeCamera: (view: MySimCameraView) => void;
  onUpdateSimConfig: (patch: Partial<MySimConfig>) => void;
  onLoadSimPreset: (preset: MySimConfig) => void;
  onSwitchWardrobeSim: (who: ControlledSim) => void;
  onToggleLamp: () => void;
  onToggleGridSnap: () => void;
  onAddBonusCoins: (amount: number) => void;
  onBuyAndPlace: (kind: FurnitureKind, price: number) => boolean;
  onStartPlaceNew: (kind: FurnitureKind) => void;
  onStartMoveSelected: () => void;
  onRotateSelected: () => void;
  onRecolorSelected: (color: string) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onDeselectItem: () => void;
  onRotatePlacing: () => void;
  onCancelPlacement: () => void;
  onChangeWallpaper: (wallpaper: RoomWallpaper) => void;
  onChangeFloor: (floor: RoomFloor) => void;
  onResetHouse: () => void;
  onSocialAction: (actionId: SocialActionId) => void;
  onStartCooking: (recipe: CookingRecipe, forBoth: boolean, serveOnTable: boolean) => void;
  onPuppyAction: (actionId: PuppyActionId) => void;
  onSwitchControlledSim: (who: ControlledSim) => void;
  onToggleCompanionMode: () => void;
  onCallPartnerHere: () => void;
  onToggleSound: () => void;
  onOpenHouseholdCreator: () => void;
  onQuickSleep: () => void;
  nearTv?: { uid: string; isOn: boolean } | null;
  onToggleNearTv?: (uid: string) => void;
}

const EMOTE_LIST: Array<{ id: MySimAction; label: string; color: string }> = [
  { id: 'idle', label: 'Đứng chờ', color: '#5D8AA8' },
  { id: 'wave', label: 'Vẫy tay', color: '#45B57C' },
  { id: 'cheer', label: 'Ăn mừng', color: '#EE9B3E' },
  { id: 'walk', label: 'Đi bộ', color: '#936AE0' },
];

/**
 * Play Together-style cartoon Smartphone launch button (pure icon, zero text)
 */
function PlayTogetherPhoneButton({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Mở điện thoại"
      title="Điện thoại"
      className={`group relative flex h-14 w-12 items-center justify-center rounded-2xl transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        active
          ? 'scale-95 rotate-0'
          : '-rotate-6 hover:rotate-0 hover:scale-105 active:scale-95'
      }`}
    >
      <svg
        viewBox="0 0 64 78"
        className="h-full w-full drop-shadow-[0_5px_8px_rgba(32,20,12,0.38)]"
        aria-hidden="true"
      >
        {/* Outer thick cartoon bezel */}
        <rect
          x="6"
          y="4"
          width="52"
          height="70"
          rx="14"
          fill="#63C5F2"
          stroke="#2F243A"
          strokeWidth="4"
        />
        {/* Inner cream rim */}
        <rect
          x="10"
          y="8"
          width="44"
          height="62"
          rx="10"
          fill="#FFFDF7"
          stroke="#2F243A"
          strokeWidth="2.2"
        />
        {/* Screen */}
        <rect x="13.5" y="16" width="37" height="42" rx="6" fill="#E3F5FF" />
        {/* Top speaker */}
        <rect x="25" y="10.5" width="14" height="3" rx="1.5" fill="#3B2F47" />
        {/* 2x2 Glossy Play-Together mini app tiles */}
        <rect x="17" y="20" width="13.5" height="13.5" rx="4" fill="#FF7961" />
        <rect x="33.5" y="20" width="13.5" height="13.5" rx="4" fill="#52C98A" />
        <rect x="17" y="36.5" width="13.5" height="13.5" rx="4" fill="#FFCA46" />
        <rect x="33.5" y="36.5" width="13.5" height="13.5" rx="4" fill="#9A78EA" />
        {/* Mini shine highlights */}
        <circle cx="20.5" cy="23.5" r="1.7" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="37" cy="23.5" r="1.7" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="20.5" cy="40" r="1.7" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="37" cy="40" r="1.7" fill="#FFFFFF" fillOpacity="0.65" />
        {/* Round home button */}
        <circle
          cx="32"
          cy="63.5"
          r="3.8"
          fill="#CBE7F8"
          stroke="#2F243A"
          strokeWidth="1.8"
        />
      </svg>
    </button>
  );
}

export function MySimsHouseHUD({
  screen,
  activeRoom,
  houseState,
  household,
  activeCookingJob,
  cookingProgressPct,
  simActivity,
  simConfig,
  houseSimAction,
  wardrobeAction,
  wardrobeCamera,
  mode,
  selectedItem,
  placingItem,
  gridSnap,
  coins,
  phoneOpen,
  phoneApp,
  entityMenu,
  selectedTownLandmark,
  onSetPhoneOpen,
  onSetPhoneApp,
  onSetEntityMenu,
  onClearTownLandmark,
  onChangeScreen,
  onSelectRoom,
  onChangeMode,
  onSetHouseSimAction,
  onSetWardrobeAction,
  onSetWardrobeCamera,
  onUpdateSimConfig,
  onLoadSimPreset,
  onSwitchWardrobeSim,
  onToggleLamp,
  onToggleGridSnap,
  onAddBonusCoins,
  onBuyAndPlace,
  onStartPlaceNew,
  onStartMoveSelected,
  onRotateSelected,
  onRecolorSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onDeselectItem,
  onRotatePlacing,
  onCancelPlacement,
  onChangeWallpaper,
  onChangeFloor,
  onResetHouse,
  onSocialAction,
  onStartCooking,
  onPuppyAction,
  onSwitchControlledSim,
  onToggleCompanionMode,
  onCallPartnerHere,
  onToggleSound,
  onOpenHouseholdCreator,
  onQuickSleep,
  nearTv,
  onToggleNearTv,
}: MySimsHouseHUDProps) {
  const [wardrobeTab, setWardrobeTab] = useState<'appearance' | 'outfit' | 'mascot'>('appearance');
  const [shopRoomFilter, setShopRoomFilter] = useState<HouseRoomId | 'all'>('all');
  const [shopTypeFilter, setShopTypeFilter] = useState<'all' | 'furniture' | 'wall' | 'decor' | 'paint'>('all');
  const [cookForBoth, setCookForBoth] = useState(true);
  const [serveOnTable, setServeOnTable] = useState(true);

  const furnitureItems = MYSIMS_FURNITURE_CATALOG.filter(
    (c) => c.category === 'furniture'
  );
  const wallItems = MYSIMS_FURNITURE_CATALOG.filter((c) => c.category === 'wall');
  const decorItems = MYSIMS_FURNITURE_CATALOG.filter((c) => c.category === 'decor');

  const shopItems = MYSIMS_FURNITURE_CATALOG.filter((item) => {
    const matchRoom = shopRoomFilter === 'all' || item.rooms.includes(shopRoomFilter);
    const matchType = shopTypeFilter === 'all' || item.category === shopTypeFilter;
    return matchRoom && matchType;
  });

  const selectedCatalog = selectedItem ? getCatalogItem(selectedItem.kind) : null;
  const selectedIsWall = selectedCatalog?.placementType === 'wall';
  const placingCatalog = placingItem ? getCatalogItem(placingItem.kind) : null;
  const placingIsWall = placingCatalog?.placementType === 'wall';

  const currentEmote = screen === 'wardrobe' ? wardrobeAction : houseSimAction;
  const clockInfo = formatGameClock(household.gameMinutes);
  const controlledSlot: ControlledSim = household.controlledSim || 'player';
  const otherSlot: ControlledSim = controlledSlot === 'player' ? 'partner' : 'player';
  const controlledPerson =
    controlledSlot === 'player' ? household.player : household.partner;
  const otherPerson =
    controlledSlot === 'player' ? household.partner : household.player;
  const activeNeeds =
    controlledSlot === 'player' ? household.playerNeeds : household.partnerNeeds;
  const otherNeeds =
    controlledSlot === 'player' ? household.partnerNeeds : household.playerNeeds;
  const moodInfo = getOverallMoodLabel(activeNeeds);
  const petSpecies = getPetSpecies(household.puppy);
  const petNoun = getPetNoun(household.puppy);
  const PetIcon = petSpecies === 'cat' ? Cat : Dog;
  const otherSlotRoom: HouseRoomId =
    household.simRooms?.[otherSlot] || household.partnerRoom || 'dining';
  const petRoom: HouseRoomId = household.simRooms?.pet || 'living';
  const sameRoom = activeRoom === otherSlotRoom;

  const needMeters: Array<{ key: keyof SimNeeds; label: string; value: number }> = [
    { key: 'hunger', label: 'No', value: activeNeeds.hunger },
    { key: 'energy', label: 'Ngủ', value: activeNeeds.energy },
    { key: 'hygiene', label: 'Sạch', value: activeNeeds.hygiene },
    { key: 'bladder', label: 'WC', value: activeNeeds.bladder },
    { key: 'fun', label: 'Vui', value: activeNeeds.fun },
    { key: 'social', label: 'Bạn', value: activeNeeds.social },
  ];

  const needBarColor = (v: number) =>
    v >= 65 ? '#36A652' : v >= 35 ? '#E7A72E' : '#DC5252';

  const openApp = (app: PhoneAppId) => {
    onSetEntityMenu(null);
    if (app === 'wardrobe') {
      onChangeScreen('wardrobe');
    }
    onSetPhoneApp(app);
    onSetPhoneOpen(true);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Compact room switcher / Town back / Wardrobe camera (left) + Phone button (right) */}
      <div className="flex items-start justify-between gap-2">
        {screen === 'house' ? (
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border-2 border-[#6B5038]/80 bg-[#FAF1DE]/92 p-1 shadow-md backdrop-blur-sm">
            {ROOM_OPTIONS.map((rm) => {
              const hasLover = otherSlotRoom === rm.id;
              const hasPet = petRoom === rm.id;
              const statusSuffix = [
                hasLover ? `${otherPerson.displayName} đang ở đây` : '',
                hasPet ? `bé ${household.puppy.name} đang ở đây` : '',
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <button
                  key={rm.id}
                  type="button"
                  aria-label={rm.label}
                  title={statusSuffix ? `${rm.label} (${statusSuffix})` : rm.label}
                  onClick={() => onSelectRoom(rm.id)}
                  className={`relative flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-[11px] font-extrabold tracking-tight transition-colors ${
                    activeRoom === rm.id
                      ? 'bg-[#4B3723] text-[#FAF1DE] shadow-sm'
                      : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                  }`}
                >
                  {rm.shortLabel}
                  {(hasLover || hasPet) && (
                    <span className="pointer-events-none absolute -top-0.5 right-0.5 flex items-center gap-0.5">
                      {hasLover && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E36596] ring-1 ring-[#FAF1DE]" />
                      )}
                      {hasPet && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E5913A] ring-1 ring-[#FAF1DE]" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : screen === 'town' ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Về nhà"
              title="Về nhà"
              onClick={() => {
                onChangeScreen('house');
                onClearTownLandmark();
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#2A7C40] bg-[#36A652] px-3 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Home className="h-4 w-4" />
              <span>Về nhà</span>
            </button>
            <div className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#6B5038]/80 bg-[#FAF1DE]/92 px-3 text-xs font-extrabold text-[#43311F] shadow-md backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 text-[#2996CE]" />
              <span>Quảng trường Thị Trấn</span>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-label="Về nhà"
              title="Về nhà"
              onClick={() => {
                onChangeScreen('house');
                onSetPhoneApp('home');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#2A7C40] bg-[#36A652] text-white shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Home className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1 rounded-2xl border-2 border-[#6B5038]/80 bg-[#FAF1DE]/92 p-1 shadow-md backdrop-blur-sm">
              <button
                type="button"
                aria-label="Toàn thân"
                title="Toàn thân"
                onClick={() => onSetWardrobeCamera('full')}
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  wardrobeCamera === 'full'
                    ? 'bg-[#D6638E] text-white'
                    : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                }`}
              >
                <User className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Gương mặt"
                title="Gương mặt"
                onClick={() => onSetWardrobeCamera('face')}
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  wardrobeCamera === 'face'
                    ? 'bg-[#D6638E] text-white'
                    : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                }`}
              >
                <Smile className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Sau lưng"
                title="Sau lưng"
                onClick={() => onSetWardrobeCamera('back')}
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                  wardrobeCamera === 'back'
                    ? 'bg-[#D6638E] text-white'
                    : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-2xl border-2 border-[#6B5038]/80 bg-[#FAF1DE]/92 p-1 shadow-md backdrop-blur-sm">
              <button
                type="button"
                onClick={() => onSwitchWardrobeSim('player')}
                className={`h-8 rounded-xl px-2.5 text-[11px] font-extrabold transition-colors ${
                  controlledSlot === 'player'
                    ? 'bg-[#36A652] text-white'
                    : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                }`}
              >
                Sim 1
              </button>
              <button
                type="button"
                onClick={() => onSwitchWardrobeSim('partner')}
                className={`h-8 rounded-xl px-2.5 text-[11px] font-extrabold transition-colors ${
                  controlledSlot === 'partner'
                    ? 'bg-[#2996CE] text-white'
                    : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                }`}
              >
                Sim 2
              </button>
            </div>
          </div>
        )}

        {/* Top-Right: Done-Editing Check Icon (only in build mode) + Play Together Phone Icon */}
        <div className="pointer-events-auto flex items-center gap-2">
          {screen === 'house' && mode === 'build' && !phoneOpen && (
            <button
              type="button"
              aria-label="Xong chỉnh sửa"
              title="Quay lại đi dạo"
              onClick={() => onChangeMode('play')}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#2A7C40] bg-[#36A652] text-white shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <Check className="h-5 w-5" />
            </button>
          )}

          {!phoneOpen && (
            <PlayTogetherPhoneButton
              active={phoneOpen}
              onClick={() => {
                onSetEntityMenu(null);
                onSetPhoneOpen(true);
              }}
            />
          )}
        </div>
      </div>

      {/* Bottom-Center / Bottom-Left Clean Sims Controls */}
      <div className="flex items-end justify-between gap-2 pb-1">
        {/* Ultra-Compact Micro Sims Dock (nhỏ gọn, tách biệt hoàn toàn với Điện thoại) */}
        {((screen === 'house' && mode === 'play') || screen === 'town') &&
        !phoneOpen &&
        !entityMenu ? (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#6B5038]/75 bg-[#FAF1DE]/90 px-1.5 py-1 shadow-md backdrop-blur-sm">
            {/* Switch controlled Sim */}
            <button
              type="button"
              onClick={() => onSwitchControlledSim(otherSlot)}
              title={`Đang điều khiển ${controlledPerson.displayName} — Bấm để đổi sang ${otherPerson.displayName}`}
              className={`flex h-6 items-center gap-1 rounded-lg px-1.5 text-[10px] font-extrabold text-white shadow-sm transition-transform active:scale-95 ${
                controlledSlot === 'player' ? 'bg-[#36A652]' : 'bg-[#2996CE]'
              }`}
            >
              <span>{(controlledPerson.displayName || 'S').slice(0, 1).toUpperCase()}</span>
            </button>

            {/* Toggle Together vs Free autonomy */}
            {screen === 'house' && (
              <button
                type="button"
                onClick={onToggleCompanionMode}
                title={
                  household.companionMode === 'together'
                    ? 'Đang ở cạnh nhau (Bấm để mỗi người tự do)'
                    : 'Mỗi người sống tự do (Bấm để ở cạnh nhau)'
                }
                className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                  household.companionMode === 'together'
                    ? 'border-[#E8BFCF] bg-[#FFF0F6] text-[#D6507D]'
                    : 'border-[#D9C7A7] bg-white text-[#6A5036]'
                }`}
              >
                <Users className="h-3 w-3" />
              </button>
            )}

            {/* Tiny 6-Need Mini Meters */}
            <button
              type="button"
              onClick={() => openApp('needs')}
              title={`${controlledPerson.displayName} · ${clockInfo.timeText} · ${moodInfo.label}`}
              className="flex items-end gap-0.5 px-0.5"
              aria-label="Năng lượng Sim"
            >
              {needMeters.map((m) => (
                <div
                  key={m.key}
                  className="h-3.5 w-1 overflow-hidden rounded-full bg-[#DFCFAF]"
                  title={`${m.label}: ${Math.round(m.value)}%`}
                >
                  <div
                    className="w-full rounded-full transition-all duration-300"
                    style={{
                      height: `${Math.max(10, Math.round(m.value))}%`,
                      marginTop: `${100 - Math.max(10, Math.round(m.value))}%`,
                      backgroundColor: needBarColor(m.value),
                    }}
                  />
                </div>
              ))}
            </button>

            <div className="h-4 w-px bg-[#D7C3A1]" />

            {/* Opens Standalone Sim Interaction Panel (separate from Phone) */}
            <button
              type="button"
              aria-label="Tương tác với người yêu"
              title={`Tương tác với ${otherPerson.displayName}`}
              onClick={() => {
                onSetPhoneOpen(false);
                onSetEntityMenu('partner');
              }}
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#E36596] text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
              <MessageCircleHeart className="h-3.5 w-3.5" />
            </button>

            {screen === 'house' && (
              <button
                type="button"
                aria-label="Nấu ăn"
                title="Bếp nấu ăn"
                onClick={() => openApp('cooking')}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EE9B3E] text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
              >
                <ChefHat className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Opens Standalone Pet Interaction Panel (separate from Phone) */}
            <button
              type="button"
              aria-label={`Chăm sóc ${petNoun}`}
              title={`Chăm bé ${household.puppy.name}`}
              onClick={() => {
                onSetPhoneOpen(false);
                onSetEntityMenu('puppy');
              }}
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#52A86E] text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
              <PetIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div />
        )}

        {/* Selected Town Landmark / Empty Lot Info Banner */}
        {screen === 'town' && selectedTownLandmark && !phoneOpen && !entityMenu && (
          <div className="pointer-events-auto flex max-w-[340px] items-center gap-2.5 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FFFBF2]/95 px-3 py-2 shadow-lg backdrop-blur-sm">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8F5FD] text-[#2996CE]">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-extrabold text-[#43311F]">
                {selectedTownLandmark.title}
              </div>
              <div className="truncate text-[10.5px] font-semibold text-[#7A5E42]">
                {selectedTownLandmark.subtitle}
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng thông tin khu đất"
              onClick={onClearTownLandmark}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFE3C8] text-[#5E4730] hover:bg-[#E4D3AF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Active Cooking Progress Indicator */}
        {screen === 'house' && mode === 'play' && !phoneOpen && activeCookingJob && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-[#C77928] bg-[#FFF8EB]/95 px-3 py-2 shadow-lg">
            <Flame className="h-4 w-4 animate-pulse text-[#E56C36]" />
            <div>
              <div className="text-[11px] font-extrabold text-[#43311F]">
                Đang nấu {COOKING_RECIPES.find((r) => r.id === activeCookingJob.recipeId)?.name}
              </div>
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-[#EAD8BE]">
                <div
                  className="h-full rounded-full bg-[#36A652] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.round(cookingProgressPct))}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {screen === 'house' && mode === 'play' && !phoneOpen && nearTv && onToggleNearTv && (
          <button
            type="button"
            aria-label={nearTv.isOn ? 'Tắt tivi' : 'Bật tivi'}
            title={nearTv.isOn ? 'Tắt tivi' : 'Bật tivi'}
            onClick={() => onToggleNearTv(nearTv.uid)}
            className={`pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border-2 shadow-lg transition-transform hover:scale-105 active:scale-95 ${
              nearTv.isOn
                ? 'border-[#2B7C40] bg-[#36A652] text-white'
                : 'border-[#6B5038]/85 bg-[#FAF1DE]/95 text-[#4B3723]'
            }`}
          >
            <Tv className="h-5 w-5" />
          </button>
        )}

        {screen === 'house' && mode === 'build' && placingItem && !phoneOpen && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/95 p-1.5 shadow-lg backdrop-blur-sm">
            {!placingIsWall && (
              <button
                type="button"
                aria-label="Xoay 45 độ"
                title="Xoay 45° (R)"
                onClick={onRotatePlacing}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="Hủy đặt"
              title="Hủy"
              onClick={onCancelPlacement}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D95D5D] text-white transition-colors hover:bg-[#C44D4D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {screen === 'house' &&
          mode === 'build' &&
          !placingItem &&
          selectedItem &&
          selectedCatalog &&
          !phoneOpen && (
            <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/95 p-2 shadow-lg backdrop-blur-sm">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {selectedCatalog.colorSwatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Màu ${hex}`}
                    onClick={() => onRecolorSelected(hex)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      selectedItem.color === hex
                        ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/35'
                        : 'border-[#B9A486]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Di chuyển"
                  title="Di chuyển"
                  onClick={onStartMoveSelected}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2996CE] text-white transition-colors hover:bg-[#2284B6]"
                >
                  <Move className="h-4 w-4" />
                </button>
                {!selectedIsWall && (
                  <button
                    type="button"
                    aria-label="Xoay 45 độ"
                    title="Xoay 45°"
                    onClick={onRotateSelected}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Nhân bản"
                  title="Nhân bản"
                  onClick={onDuplicateSelected}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cất đi"
                  title="Cất đi"
                  onClick={onDeleteSelected}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4D6D6] text-[#A53434] transition-colors hover:bg-[#ECC0C0]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Bỏ chọn"
                  title="Bỏ chọn"
                  onClick={onDeselectItem}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#55402A] transition-colors hover:bg-[#E2D0AC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
      </div>

      {/* STANDALONE SIM / PET INTERACTION FLOATING POPUP (completely decoupled from Smartphone) */}
      {entityMenu === 'partner' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center p-3 sm:items-center">
          <div className="pointer-events-auto flex max-h-[min(86vh,520px)] w-[min(94vw,352px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#E36596] bg-[#FFF8FB] shadow-[0_18px_42px_rgba(62,22,40,0.38)]">
            <div className="flex items-center justify-between border-b border-[#F2D5E1] bg-[#FFEBF3] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <MessageCircleHeart className="h-4 w-4 text-[#D64B82]" />
                <span className="text-sm font-extrabold text-[#4D2336]">
                  Tương tác với {otherPerson.displayName}
                </span>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng tương tác"
                onClick={() => onSetEntityMenu(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#5E3A4B] shadow-sm hover:bg-[#F7DCE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="chat-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5 text-xs text-[#43311F]">
              <div className="rounded-2xl border border-[#F0D5E0] bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-extrabold text-[#43311F]">
                        {otherPerson.displayName}
                      </span>
                      <span className="shrink-0 rounded-md bg-[#FCEAF1] px-1.5 py-0.5 text-[10px] font-extrabold text-[#B73D6E]">
                        ♥ {Math.round(household.affection)}%
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] font-semibold text-[#7A5E42]">
                      {getRelationshipStage(household.affection)} ·{' '}
                      {screen === 'town'
                        ? 'Đang ở Thị Trấn cùng bạn'
                        : `Ở ${ROOM_OPTIONS.find((r) => r.id === otherSlotRoom)?.shortLabel} (${getRoomVietnameseName(otherSlotRoom)})`}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {(screen === 'town' || (screen === 'house' && !sameRoom)) && (
                    <button
                      type="button"
                      onClick={() => {
                        onCallPartnerHere();
                        onSetEntityMenu(null);
                      }}
                      className="rounded-xl bg-[#E36596] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#CC5181] active:scale-95"
                    >
                      {screen === 'town' ? 'Gọi lại bên bạn' : 'Gọi qua phòng này'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchControlledSim(otherSlot);
                      onSetEntityMenu(null);
                    }}
                    className="rounded-xl bg-[#2996CE] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#2283B5] active:scale-95"
                  >
                    Điều khiển {otherPerson.displayName}
                  </button>
                  {screen === 'house' && (
                    <button
                      type="button"
                      onClick={onToggleCompanionMode}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                        household.companionMode === 'together'
                          ? 'border-[#E8BFCF] bg-[#FFF0F6] text-[#8E2B53]'
                          : 'border-[#D7C3A1] bg-[#FAF1DE] text-[#5E4730]'
                      }`}
                    >
                      {household.companionMode === 'together' ? 'Đang ở cạnh nhau' : 'Sống tự do'}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SOCIAL_ACTIONS.map((act) => {
                  const locked = household.affection < act.minAffection;
                  const label =
                    act.id === 'pet-puppy-together' ? `Cùng chăm ${petNoun}` : act.label;
                  const ActionIcon =
                    act.id === 'hug' || act.id === 'kiss'
                      ? Heart
                      : act.id === 'hold-hands'
                      ? Users
                      : act.id === 'sofa-lean'
                      ? Sofa
                      : act.id === 'slow-dance'
                      ? Music
                      : act.id === 'whisper'
                      ? MessageCircleHeart
                      : act.id === 'compliment'
                      ? Star
                      : act.id === 'joke'
                      ? Laugh
                      : act.id === 'cook-together'
                      ? ChefHat
                      : act.id === 'pet-puppy-together'
                      ? PetIcon
                      : MessageCircle;
                  const iconColor =
                    act.id === 'hug' || act.id === 'kiss' || act.id === 'whisper'
                      ? 'text-[#E36596]'
                      : act.id === 'slow-dance'
                      ? 'text-[#936AE0]'
                      : act.id === 'cook-together'
                      ? 'text-[#EE9B3E]'
                      : act.id === 'pet-puppy-together'
                      ? 'text-[#36A652]'
                      : act.id === 'compliment' || act.id === 'joke'
                      ? 'text-[#E59528]'
                      : 'text-[#2996CE]';
                  return (
                    <button
                      key={act.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        onSocialAction(act.id);
                        onSetEntityMenu(null);
                      }}
                      className={`flex min-h-[52px] items-center gap-2 rounded-2xl border p-2.5 text-left font-extrabold shadow-sm transition-transform active:scale-95 ${
                        locked
                          ? 'border-[#E5D7BE] bg-[#F3ECE0] text-[#9B8C78]'
                          : 'border-[#E8BFCF] bg-white text-[#43311F] hover:bg-[#FFF5F9]'
                      }`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF3E4]">
                        <ActionIcon className={`h-4 w-4 ${iconColor}`} />
                      </span>
                      <span className="text-[11px] leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {entityMenu === 'puppy' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center p-3 sm:items-center">
          <div className="pointer-events-auto flex max-h-[min(86vh,500px)] w-[min(94vw,352px)] flex-col overflow-hidden rounded-3xl border-[3px] border-[#DF7C3B] bg-[#FFFBF5] shadow-[0_18px_42px_rgba(62,38,16,0.36)]">
            <div className="flex items-center justify-between border-b border-[#F2DEC6] bg-[#FFF1E0] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <PetIcon className="h-4 w-4 text-[#C65F1E]" />
                <span className="text-sm font-extrabold text-[#4D301A]">
                  Bé {petSpecies === 'cat' ? 'Mèo' : 'Cún'} {household.puppy.name}
                </span>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng thú cưng"
                onClick={() => onSetEntityMenu(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#5E4730] shadow-sm hover:bg-[#F5E0C6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="chat-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5 text-xs text-[#43311F]">
              <div className="rounded-2xl border border-[#F0DEC7] bg-white p-3 shadow-sm">
                <div className="space-y-2">
                  {(
                    [
                      { label: 'Độ no', value: household.puppyNeeds.hunger },
                      { label: 'Vui vẻ', value: household.puppyNeeds.fun },
                      { label: 'Sạch sẽ', value: household.puppyNeeds.hygiene },
                    ] as const
                  ).map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-[10.5px] font-bold text-[#5E4730]">
                        <span>{bar.label}</span>
                        <span className="tabular-nums">{Math.round(bar.value)}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE3C8]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.round(bar.value)}%`,
                            backgroundColor: needBarColor(bar.value),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onPuppyAction('sit-beside');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E8BFCF] bg-[#FFF5F9] p-2 font-extrabold text-[#6D2E48] shadow-sm hover:bg-[#FDECF2] active:scale-95"
                >
                  <PetIcon className="h-5 w-5 text-[#D6507D]" />
                  <span>Ngồi cạnh bé</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSocialAction('pet-puppy-together');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#C9E5CF] bg-[#EFFAF2] p-2 font-extrabold text-[#216934] shadow-sm hover:bg-[#E1F5E6] active:scale-95"
                >
                  <Users className="h-5 w-5 text-[#36A652]" />
                  <span>Cùng chăm bé</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPuppyAction('pet');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                >
                  <Heart className="h-5 w-5 text-[#E36596]" />
                  <span>Vuốt ve (+Vui)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPuppyAction('feed');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                >
                  <Utensils className="h-5 w-5 text-[#EE9B3E]" />
                  <span>Cho ăn (+No)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPuppyAction('play');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                >
                  <Sparkles className="h-5 w-5 text-[#36A652]" />
                  <span>Chơi đồ chơi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPuppyAction('bath');
                    onSetEntityMenu(null);
                  }}
                  className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                >
                  <Droplets className="h-5 w-5 text-[#2996CE]" />
                  <span>Tắm cho {petNoun}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Play Together Smartphone Modal / Drawer */}
      {phoneOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-2 sm:justify-end sm:p-4">
          <div className="pointer-events-auto flex h-[min(94vh,660px)] w-[min(94vw,356px)] flex-col overflow-hidden rounded-[30px] border-[4px] border-[#32263A] bg-[#FBF6EC] shadow-[0_20px_50px_rgba(24,15,8,0.45)]">
            {/* Phone Top Bezel + Status Strip */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#E5D7BE] bg-[#F3E9D6] px-3.5 py-1.5">
              <div className="flex items-center gap-1.5">
                {phoneApp !== 'home' ? (
                  <button
                    type="button"
                    aria-label="Quay lại màn hình chính điện thoại"
                    onClick={() => onSetPhoneApp('home')}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-[#43311F] shadow-sm hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-[#6A533B]">
                    <Wifi className="h-3.5 w-3.5" />
                    <BatteryCharging className="h-4 w-4 text-[#36A652]" />
                  </div>
                )}
              </div>

              {/* Phone Speaker Notch */}
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#32263A]/35" />
                <span className="h-1.5 w-12 rounded-full bg-[#32263A]/25" />
              </div>

              <button
                type="button"
                aria-label="Đóng điện thoại"
                onClick={() => onSetPhoneOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E8D8BA] text-[#43311F] transition-colors hover:bg-[#DEC8A0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Phone Screen Content */}
            <div
              className={`chat-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto text-xs text-[#43311F] ${
                phoneApp === 'home'
                  ? 'bg-gradient-to-b from-[#E5F4FF] via-[#F7F3E9] to-[#FCEFD9] p-3.5'
                  : 'bg-[#FAF3E4] p-3.5'
              }`}
            >
              {/* PHONE HOME SCREEN: Featured Shop + Town Map + 3x4 App Grid */}
              {phoneApp === 'home' && (
                <div className="flex h-full flex-col justify-between gap-2.5 py-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openApp('shop')}
                      className="flex flex-col justify-between rounded-2xl border-b-4 border-[#B94B6D] bg-gradient-to-br from-[#EC6D92] to-[#F3966A] p-2.5 text-left text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/25">
                          <ShoppingBag className="h-4 w-4" />
                        </div>
                        <div className="flex items-center gap-0.5 rounded-lg bg-white/25 px-1.5 py-0.5 text-[10px] font-extrabold">
                          <Coins className="h-3 w-3 text-[#FFE766]" />
                          <span>{coins}</span>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[11.5px] font-extrabold leading-tight">
                        Shop Nội Thất
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => openApp('map')}
                      className="flex flex-col justify-between rounded-2xl border-b-4 border-[#1F7EA8] bg-gradient-to-br from-[#35A7DF] to-[#47C791] p-2.5 text-left text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/25">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <span className="rounded-lg bg-white/25 px-1.5 py-0.5 text-[9.5px] font-extrabold">
                          {screen === 'town' ? 'Đang ở Phố' : 'Ở Nhà'}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11.5px] font-extrabold leading-tight">
                        Bản Đồ Thị Trấn
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-x-2.5 gap-y-2.5">
                    {/* 1. Tương tác Bạn đời */}
                    <button
                      type="button"
                      onClick={() => openApp('chat')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#BE4473] bg-[#E36596] text-white shadow-md">
                        <MessageCircleHeart className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Tương tác
                      </span>
                    </button>

                    {/* 2. Nấu ăn */}
                    <button
                      type="button"
                      onClick={() => openApp('cooking')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#C7801F] bg-[#EEA33A] text-white shadow-md">
                        <ChefHat className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Nấu ăn
                      </span>
                    </button>

                    {/* 3. Thú cưng */}
                    <button
                      type="button"
                      onClick={() => openApp('puppy')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#B25422] bg-[#DF7C3B] text-white shadow-md">
                        <PetIcon className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        {petSpecies === 'cat' ? 'Mèo' : 'Cún'} {household.puppy.name}
                      </span>
                    </button>

                    {/* 4. Năng lượng & Sinh hoạt */}
                    <button
                      type="button"
                      onClick={() => openApp('needs')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#277E3D] bg-[#36A652] text-white shadow-md">
                        <Activity className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Năng lượng
                      </span>
                    </button>

                    {/* 5. Đồ sàn */}
                    <button
                      type="button"
                      onClick={() => openApp('floor-cat')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#C8533B] bg-[#F07358] text-white shadow-md">
                        <Sofa className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Đồ sàn
                      </span>
                    </button>

                    {/* 6. Đồ tường */}
                    <button
                      type="button"
                      onClick={() => openApp('wall-cat')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#277FB5] bg-[#3FA2DE] text-white shadow-md">
                        <Frame className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Đồ tường
                      </span>
                    </button>

                    {/* 7. Xếp bàn */}
                    <button
                      type="button"
                      onClick={() => openApp('decor-cat')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#A57A25] bg-[#D9A73E] text-white shadow-md">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Xếp bàn
                      </span>
                    </button>

                    {/* 8. Sơn phòng */}
                    <button
                      type="button"
                      onClick={() => openApp('paint')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#329366] bg-[#4BB786] text-white shadow-md">
                        <PaintBucket className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Tường/Sàn
                      </span>
                    </button>

                    {/* 9. Tủ đồ Sim */}
                    <button
                      type="button"
                      onClick={() => openApp('wardrobe')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#9B487B] bg-[#C86CA2] text-white shadow-md">
                        <Shirt className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Tủ đồ
                      </span>
                    </button>

                    {/* 10. Biểu cảm */}
                    <button
                      type="button"
                      onClick={() => openApp('emotes')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#7148BA] bg-[#936AE0] text-white shadow-md">
                        <Smile className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Biểu cảm
                      </span>
                    </button>

                    {/* 11. Sửa nhà */}
                    <button
                      type="button"
                      onClick={() => {
                        if (screen !== 'house') onChangeScreen('house');
                        const nextMode: HouseMode = mode === 'build' ? 'play' : 'build';
                        onChangeMode(nextMode);
                        onSetPhoneOpen(false);
                      }}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 text-white shadow-md ${
                          mode === 'build'
                            ? 'border-[#277E3D] bg-[#36A652]'
                            : 'border-[#B25422] bg-[#D87236]'
                        }`}
                      >
                        <Hammer className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        {mode === 'build' ? 'Đi dạo' : 'Sửa nhà'}
                      </span>
                    </button>

                    {/* 12. Cài đặt */}
                    <button
                      type="button"
                      onClick={() => openApp('settings')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#435669] bg-[#5D768E] text-white shadow-md">
                        <SlidersHorizontal className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Cài đặt
                      </span>
                    </button>
                  </div>

                  {/* Quick 5-Room P1-P5 Dock inside Phone bottom */}
                  <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-white/75 p-1.5 shadow-sm">
                    {ROOM_OPTIONS.map((rm) => {
                      const hasLover = otherSlotRoom === rm.id;
                      const hasPet = petRoom === rm.id;
                      return (
                        <button
                          key={rm.id}
                          type="button"
                          aria-label={rm.label}
                          title={rm.label}
                          onClick={() => {
                            onChangeScreen('house');
                            onSelectRoom(rm.id);
                            onSetPhoneOpen(false);
                          }}
                          className={`relative flex h-9 items-center justify-center rounded-xl text-[11px] font-extrabold transition-colors ${
                            screen === 'house' && activeRoom === rm.id
                              ? 'bg-[#4B3723] text-white'
                              : 'bg-[#F3E9D6] text-[#6A5036] hover:bg-[#E7D7BA]'
                          }`}
                        >
                          {rm.shortLabel}
                          {(hasLover || hasPet) && (
                            <span className="pointer-events-none absolute top-1 right-1 flex items-center gap-0.5">
                              {hasLover && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#E36596]" />
                              )}
                              {hasPet && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#E5913A]" />
                              )}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MAP APP (HOME <-> TOWN SQUARE WITH MARKED LOTS) */}
              {phoneApp === 'map' && (
                <div className="space-y-3">
                  {/* Visual Mini-Map Preview */}
                  <div className="relative overflow-hidden rounded-2xl border-2 border-[#75B257] bg-gradient-to-b from-[#96D46C] to-[#7DC152] p-3 text-[#2E2216] shadow-inner">
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-white/90 px-2 py-0.5 text-[10.5px] font-extrabold text-[#2A5E2E]">
                        Thị Trấn MySims
                      </span>
                      <span className="rounded-lg bg-[#FFF4D6]/95 px-2 py-0.5 text-[10px] font-bold text-[#6E491E]">
                        4 Lô đất trống
                      </span>
                    </div>

                    {/* Stylized Town Layout Card */}
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] font-extrabold">
                      <div className="rounded-xl border border-[#D4623F] bg-[#FFF2EB]/95 p-2 text-[#7E2E17]">
                        Nhà hàng Ý Bella
                      </div>
                      <div className="rounded-xl border border-[#A66EC9] bg-[#FBF0FF]/95 p-2 text-[#5E2D82]">
                        Tiệm Hoa &amp; Bánh Tím
                      </div>
                      <div className="rounded-xl border border-[#5EA342] bg-[#EFFCE7]/95 p-2 text-[#275C1B]">
                        Cây Táo &amp; Tiệc Trà
                      </div>
                      <div className="rounded-xl border border-[#8E7755] bg-[#FAF0DE]/95 p-2 text-[#5A4223]">
                        Ghế đá &amp; Ngã ba phố
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-4 gap-1">
                      {TOWN_EMPTY_LOTS.map((lot) => (
                        <div
                          key={lot.id}
                          className="rounded-lg border border-dashed border-[#6D522D] bg-[#FFF8E6]/90 py-1 text-center text-[9.5px] font-extrabold text-[#5D411E]"
                        >
                          {lot.code}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Direct Navigation Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeScreen('house');
                        onSetPhoneOpen(false);
                      }}
                      className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2.5 font-extrabold transition-transform active:scale-95 ${
                        screen === 'house'
                          ? 'border-[#2A7C40] bg-[#E3F5E7] text-[#216934]'
                          : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                      }`}
                    >
                      <Home className="h-5 w-5 text-[#36A652]" />
                      <span>Về Nhà (P1–P5)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeScreen('town');
                        onSetPhoneOpen(false);
                      }}
                      className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2.5 font-extrabold transition-transform active:scale-95 ${
                        screen === 'town'
                          ? 'border-[#1F7EA8] bg-[#E5F4FF] text-[#1A5D85]'
                          : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                      }`}
                    >
                      <MapPin className="h-5 w-5 text-[#2996CE]" />
                      <span>Ra Thị Trấn</span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#E5D7BE] bg-white/85 p-2.5 text-[10.5px] font-semibold leading-relaxed text-[#6E5338]">
                    Ra Quảng trường Thị Trấn để dạo phố, trò chuyện với hàng xóm, ngồi ghế công viên, uống trà trên thảm picnic và bấm vào 4 khu đất có bảng đánh dấu LÔ A1, A2, B1, B2.
                  </div>
                </div>
              )}

              {/* FURNITURE SHOP APP (Room-categorized Floor, Wall & Kitchen Decor Shop) */}
              {phoneApp === 'shop' && (
                <div className="space-y-2.5">
                  {/* Coin Wallet Bar */}
                  <div className="flex items-center justify-between rounded-xl border border-[#DFCFAF] bg-white px-3 py-2 shadow-sm">
                    <div className="flex items-center gap-1.5 font-extrabold text-[#43311F]">
                      <Coins className="h-4 w-4 text-[#E39B1D]" />
                      <span>{coins} Xu</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddBonusCoins(300)}
                      className="flex items-center gap-1 rounded-lg bg-[#36A652] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-[#2E8F46] active:scale-95"
                    >
                      <Plus className="h-3 w-3" />
                      <span>300 Xu</span>
                    </button>
                  </div>

                  {/* Room Filter Tabs (all items placeable in any room P1-P5) */}
                  <div className="grid grid-cols-6 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'living', label: 'P1' },
                        { id: 'bedroom', label: 'P2' },
                        { id: 'dining', label: 'P3' },
                        { id: 'bathroom', label: 'P4' },
                        { id: 'studio', label: 'P5' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setShopRoomFilter(tab.id)}
                        className={`rounded-lg px-1 py-1 text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                          shopRoomFilter === tab.id
                            ? 'bg-[#4B3723] text-white'
                            : 'text-[#5E4730] hover:bg-white/60'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Floor / Wall / Decor / Paint Type Filter */}
                  <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#EFE3C8]/70 p-1">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'furniture', label: 'Đồ sàn' },
                        { id: 'wall', label: 'Tường' },
                        { id: 'decor', label: 'Decor' },
                        { id: 'paint', label: 'Sơn' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setShopTypeFilter(t.id)}
                        className={`rounded-lg px-0.5 py-1 text-[9.5px] font-bold whitespace-nowrap transition-colors ${
                          shopTypeFilter === t.id
                            ? 'bg-[#EC6D92] text-white shadow-sm'
                            : 'text-[#5E4730] hover:bg-white/60'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Shop Item Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {shopItems.map((item) => {
                      const canAfford = coins >= item.price;
                      return (
                        <div
                          key={item.kind}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm"
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="font-bold leading-tight text-[#43311F]">
                                {item.name}
                              </span>
                              <span
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border border-[#8E7655]"
                                style={{ backgroundColor: item.defaultColor }}
                              />
                            </div>
                            <div className="flex flex-wrap gap-1 text-[9px] font-bold">
                              <span className="rounded bg-[#F3E9D6] px-1.5 py-0.5 text-[#6B5038]">
                                {item.category === 'paint'
                                  ? item.paintTarget?.kind === 'wallpaper'
                                    ? 'Sơn tường'
                                    : 'Sơn sàn'
                                  : item.category === 'wall'
                                  ? 'Treo tường'
                                  : item.category === 'decor'
                                  ? 'Decor'
                                  : 'Đồ sàn'}
                              </span>
                              {item.sittable && (
                                <span className="rounded bg-[#E3F5E7] px-1.5 py-0.5 text-[#246E36]">
                                  Ngồi được
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              if (onBuyAndPlace(item.kind, item.price)) {
                                if (screen !== 'house') onChangeScreen('house');
                                onChangeMode('build');
                                onSetPhoneOpen(false);
                              }
                            }}
                            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition-colors ${
                              canAfford
                                ? 'bg-[#EC6D92] text-white hover:bg-[#D9597F] active:scale-95'
                                : 'bg-[#EAE2D3] text-[#9A8B77]'
                            }`}
                          >
                            <Coins className="h-3 w-3" />
                            <span>{canAfford ? `Mua ${item.price}` : `Thiếu (${item.price})`}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FLOOR / WALL / DECOR CATALOG APPS */}
              {(phoneApp === 'floor-cat' ||
                phoneApp === 'wall-cat' ||
                phoneApp === 'decor-cat') && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                    <button
                      type="button"
                      onClick={() => onSetPhoneApp('floor-cat')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                        phoneApp === 'floor-cat'
                          ? 'bg-[#4B3723] text-white'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      Đồ sàn
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPhoneApp('wall-cat')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                        phoneApp === 'wall-cat'
                          ? 'bg-[#4B3723] text-white'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      Đồ tường
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPhoneApp('decor-cat')}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                        phoneApp === 'decor-cat'
                          ? 'bg-[#4B3723] text-white'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      Xếp bàn
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(phoneApp === 'floor-cat'
                      ? furnitureItems
                      : phoneApp === 'wall-cat'
                      ? wallItems
                      : decorItems
                    ).map((item) => (
                      <button
                        key={item.kind}
                        type="button"
                        onClick={() => {
                          if (screen !== 'house') onChangeScreen('house');
                          onChangeMode('build');
                          onStartPlaceNew(item.kind);
                          onSetPhoneOpen(false);
                        }}
                        className="flex flex-col items-start gap-1.5 rounded-xl border border-[#DFCFAF] bg-white p-2.5 text-left shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                      >
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="font-bold text-[#43311F] leading-tight">
                            {item.name}
                          </span>
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#8E7655]"
                            style={{ backgroundColor: item.defaultColor }}
                          />
                        </div>
                        {item.supportZones.length > 0 && (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-[#8A6D4D]">
                            <Layers className="h-3 w-3" />
                            <span>Xếp đồ lên</span>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* WALLPAPER & FLOOR PAINT APP */}
              {phoneApp === 'paint' && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 font-bold text-[#5E4730]">Giấy dán tường</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WALLPAPER_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (screen !== 'house') onChangeScreen('house');
                            onChangeWallpaper(opt.id);
                          }}
                          className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left font-semibold transition-colors ${
                            houseState.wallpaper === opt.id
                              ? 'border-[#2996CE] bg-[#2996CE] text-white'
                              : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: opt.preview }}
                          />
                          <span className="leading-tight">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 font-bold text-[#5E4730]">Mặt sàn nhà</div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {FLOOR_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (screen !== 'house') onChangeScreen('house');
                            onChangeFloor(opt.id);
                          }}
                          className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-left font-semibold transition-colors ${
                            houseState.floor === opt.id
                              ? 'border-[#2996CE] bg-[#2996CE] text-white'
                              : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: opt.preview }}
                          />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* WARDROBE APP (Shared Sim 1 & Sim 2 Wardrobe, Mascot Cún Yếm & Hand Items) */}
              {phoneApp === 'wardrobe' && (
                <div className="space-y-3">
                  {/* Sim 1 / Sim 2 Switcher Bar */}
                  <div className="rounded-2xl border border-[#DFCFAF] bg-white p-2 shadow-sm">
                    <div className="mb-1.5 text-[10.5px] font-bold text-[#7A5E42]">
                      Chọn Sim để thay đồ (tủ đồ dùng chung 100%)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSwitchWardrobeSim('player')}
                        className={`flex min-h-[34px] items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition-colors ${
                          controlledSlot === 'player'
                            ? 'bg-[#36A652] text-white shadow-sm'
                            : 'bg-[#F3E9D6] text-[#5E4730] hover:bg-[#E7D7BA]'
                        }`}
                      >
                        <User className="h-3.5 w-3.5" />
                        <span className="truncate">{household.player.displayName}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchWardrobeSim('partner')}
                        className={`flex min-h-[34px] items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition-colors ${
                          controlledSlot === 'partner'
                            ? 'bg-[#2996CE] text-white shadow-sm'
                            : 'bg-[#F3E9D6] text-[#5E4730] hover:bg-[#E7D7BA]'
                        }`}
                      >
                        <User className="h-3.5 w-3.5" />
                        <span className="truncate">{household.partner.displayName}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick style presets */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadSimPreset(DEFAULT_MYSIM_BOY)}
                      className={`min-h-[34px] flex-1 rounded-xl px-2 py-1 text-[11px] font-bold transition-colors ${
                        simConfig.hairStyle === 'union-spiky' && simConfig.outfit === 'union-jack' && (simConfig.mascot || 'none') === 'none'
                          ? 'bg-[#223B61] text-white'
                          : 'bg-[#EFE3C8] text-[#55402A] hover:bg-[#E4D3AF]'
                      }`}
                    >
                      Mẫu Cờ Anh (Nam)
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadSimPreset(DEFAULT_MYSIM_GIRL)}
                      className={`min-h-[34px] flex-1 rounded-xl px-2 py-1 text-[11px] font-bold transition-colors ${
                        simConfig.outfit === 'preppy-bow' && (simConfig.mascot || 'none') === 'none'
                          ? 'bg-[#E36596] text-white'
                          : 'bg-[#EFE3C8] text-[#55402A] hover:bg-[#E4D3AF]'
                      }`}
                    >
                      Mẫu Nơ Hồng (Nữ)
                    </button>
                    <button
                      type="button"
                      aria-label="Khôi phục mẫu gốc"
                      title="Khôi phục mẫu gốc"
                      onClick={() =>
                        onLoadSimPreset(
                          simConfig.id === 'girl-slot'
                            ? DEFAULT_MYSIM_GIRL
                            : DEFAULT_MYSIM_BOY
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#55402A] hover:bg-[#E4D3AF]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Wardrobe Sub-Tabs: Appearance | Outfit | Mascot & Handheld */}
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                    <button
                      type="button"
                      onClick={() => setWardrobeTab('appearance')}
                      className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg text-[10.5px] font-bold transition-colors ${
                        wardrobeTab === 'appearance'
                          ? 'bg-[#4B3723] text-white'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>Tóc &amp; Mặt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWardrobeTab('outfit')}
                      className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg text-[10.5px] font-bold transition-colors ${
                        wardrobeTab === 'outfit'
                          ? 'bg-[#4B3723] text-white'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      <Shirt className="h-3.5 w-3.5" />
                      <span>Trang phục</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWardrobeTab('mascot')}
                      className={`flex min-h-[34px] items-center justify-center gap-1 rounded-lg text-[10.5px] font-bold transition-colors ${
                        wardrobeTab === 'mascot'
                          ? 'bg-[#EA9A3E] text-white shadow-sm'
                          : 'text-[#5E4730]'
                      }`}
                    >
                      <Hand className="h-3.5 w-3.5" />
                      <span>Mascot/Tay</span>
                    </button>
                  </div>

                  {wardrobeTab === 'appearance' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Kiểu tóc</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MYSIM_HAIRSTYLE_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateSimConfig({ hairStyle: opt.id, mascot: 'none' })
                              }
                              className={`min-h-[36px] rounded-xl px-2 py-1.5 text-left font-semibold transition-colors ${
                                simConfig.hairStyle === opt.id && (simConfig.mascot || 'none') === 'none'
                                  ? 'bg-[#2996CE] text-white'
                                  : 'bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu tóc</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_HAIR_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ hairColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.hairColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu da</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_SKIN_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ skinColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.skinColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu mắt</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_EYE_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ eyeColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.eyeColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between font-bold text-[#5E4730]">
                          <span>Hình dán má</span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSimConfig({ freckles: !simConfig.freckles })
                            }
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                              simConfig.freckles
                                ? 'bg-[#D6638E] text-white'
                                : 'bg-[#EFE3C8] text-[#5E4730]'
                            }`}
                          >
                            Tàn nhang: {simConfig.freckles ? 'Bật' : 'Tắt'}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MYSIM_DECAL_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateSimConfig({ cheekDecal: opt.id })}
                              className={`min-h-[34px] rounded-xl px-2 py-1 text-left font-semibold ${
                                simConfig.cheekDecal === opt.id
                                  ? 'bg-[#2996CE] text-white'
                                  : 'bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Biểu cảm mặt</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MYSIM_EXPRESSION_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateSimConfig({ expression: opt.id })}
                              className={`min-h-[34px] rounded-xl px-2 py-1 text-left font-semibold ${
                                simConfig.expression === opt.id
                                  ? 'bg-[#D6638E] text-white'
                                  : 'bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : wardrobeTab === 'outfit' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Bộ trang phục</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MYSIM_OUTFIT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onUpdateSimConfig({ outfit: opt.id, mascot: 'none' })
                              }
                              className={`min-h-[36px] rounded-xl px-2 py-1.5 text-left font-semibold ${
                                simConfig.outfit === opt.id && (simConfig.mascot || 'none') === 'none'
                                  ? 'bg-[#2996CE] text-white'
                                  : 'bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu áo</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_TOP_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ topColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.topColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu váy / quần</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_BOTTOM_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ bottomColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.bottomColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu giày</div>
                        <div className="flex flex-wrap gap-2">
                          {MYSIM_SHOE_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ shoeColor: sw.hex })}
                              className={`h-7 w-7 rounded-full border-2 ${
                                simConfig.shoeColor === sw.hex
                                  ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                                  : 'border-[#B9A486]'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">
                          Mascot Toàn Thân (Giữ biểu cảm mặt)
                        </div>
                        <div className="space-y-2">
                          {MYSIM_MASCOT_OPTIONS.map((opt) => {
                            const active = (simConfig.mascot || 'none') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ mascot: opt.id })}
                                className={`flex w-full items-center justify-between gap-2 rounded-2xl border-2 p-2.5 text-left transition-colors ${
                                  active
                                    ? 'border-[#D97D24] bg-[#FFF2E0] text-[#43311F]'
                                    : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#EFE3C8]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-extrabold">{opt.label}</div>
                                  <div className="text-[10px] font-semibold text-[#7A5E42]">
                                    {opt.desc}
                                  </div>
                                </div>
                                {active && (
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EA9A3E] text-white">
                                    <Check className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">
                          Phụ kiện Cầm Tay (Sim 1 &amp; Sim 2 dùng chung)
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MYSIM_HAND_ITEM_OPTIONS.map((opt) => {
                            const active = (simConfig.handItem || 'none') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ handItem: opt.id })}
                                className={`min-h-[38px] rounded-xl px-2.5 py-1.5 text-left font-bold transition-colors ${
                                  active
                                    ? 'bg-[#36A652] text-white shadow-sm'
                                    : 'bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* EMOTES APP */}
              {phoneApp === 'emotes' && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {EMOTE_LIST.map((em) => {
                    const isSelected = currentEmote === em.id;
                    return (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => {
                          if (screen === 'wardrobe') {
                            onSetWardrobeAction(em.id);
                          } else {
                            if (mode === 'build') onChangeMode('play');
                            onSetHouseSimAction(em.id);
                          }
                          onSetPhoneOpen(false);
                        }}
                        className={`flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-3 font-bold transition-transform active:scale-95 ${
                          isSelected
                            ? 'border-[#2996CE] bg-[#E8F5FD] text-[#1A5D85]'
                            : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: em.color }}
                        />
                        <span>{em.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* SIMS PURE SOCIAL INTERACTION PANEL (zero text chat, pure 3D proximity & icon bubbles) */}
              {phoneApp === 'chat' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#DFCFAF] bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-extrabold text-[#43311F]">
                            {otherPerson.displayName}
                          </span>
                          <span className="shrink-0 rounded-md bg-[#FCEAF1] px-1.5 py-0.5 text-[10px] font-extrabold text-[#B73D6E]">
                            ♥ {Math.round(household.affection)}%
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] font-semibold text-[#7A5E42]">
                          {getRelationshipStage(household.affection)} · Ở {ROOM_OPTIONS.find((r) => r.id === otherSlotRoom)?.shortLabel} ({getRoomVietnameseName(otherSlotRoom)})
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {!sameRoom && (
                        <button
                          type="button"
                          onClick={() => {
                            onCallPartnerHere();
                            onSetPhoneOpen(false);
                          }}
                          className="rounded-xl bg-[#E36596] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#CC5181] active:scale-95"
                        >
                          Gọi qua phòng này
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchControlledSim(otherSlot);
                          onSetPhoneOpen(false);
                        }}
                        className="rounded-xl bg-[#2996CE] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#2283B5] active:scale-95"
                      >
                        Điều khiển {otherPerson.displayName}
                      </button>
                      <button
                        type="button"
                        onClick={onToggleCompanionMode}
                        className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          household.companionMode === 'together'
                            ? 'border-[#E8BFCF] bg-[#FFF0F6] text-[#8E2B53]'
                            : 'border-[#D7C3A1] bg-[#FAF1DE] text-[#5E4730]'
                        }`}
                      >
                        {household.companionMode === 'together' ? 'Đang ở cạnh nhau' : 'Sống tự do'}
                      </button>
                    </div>
                  </div>

                  {/* 2-Column Sims Action Cards (clicking makes Sims walk close & talk with icon bubbles) */}
                  <div className="grid grid-cols-2 gap-2">
                    {SOCIAL_ACTIONS.map((act) => {
                      const locked = household.affection < act.minAffection;
                      const label =
                        act.id === 'pet-puppy-together'
                          ? `Cùng chăm ${petNoun}`
                          : act.label;
                      const ActionIcon =
                        act.id === 'hug' || act.id === 'kiss'
                          ? Heart
                          : act.id === 'hold-hands'
                          ? Users
                          : act.id === 'sofa-lean'
                          ? Sofa
                          : act.id === 'slow-dance'
                          ? Music
                          : act.id === 'whisper'
                          ? MessageCircleHeart
                          : act.id === 'compliment'
                          ? Star
                          : act.id === 'joke'
                          ? Laugh
                          : act.id === 'cook-together'
                          ? ChefHat
                          : act.id === 'pet-puppy-together'
                          ? PetIcon
                          : MessageCircle;
                      const iconColor =
                        act.id === 'hug' || act.id === 'kiss' || act.id === 'whisper'
                          ? 'text-[#E36596]'
                          : act.id === 'slow-dance'
                          ? 'text-[#936AE0]'
                          : act.id === 'cook-together'
                          ? 'text-[#EE9B3E]'
                          : act.id === 'pet-puppy-together'
                          ? 'text-[#36A652]'
                          : act.id === 'compliment' || act.id === 'joke'
                          ? 'text-[#E59528]'
                          : 'text-[#2996CE]';
                      return (
                        <button
                          key={act.id}
                          type="button"
                          disabled={locked}
                          onClick={() => {
                            onSocialAction(act.id);
                            if (act.id !== 'cook-together') {
                              onSetPhoneOpen(false);
                            }
                          }}
                          className={`flex min-h-[54px] items-center gap-2 rounded-2xl border p-2.5 text-left font-extrabold shadow-sm transition-transform active:scale-95 ${
                            locked
                              ? 'border-[#E5D7BE] bg-[#F3ECE0] text-[#9B8C78]'
                              : 'border-[#E8BFCF] bg-white text-[#43311F] hover:bg-[#FFF5F9]'
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FAF3E4]">
                            <ActionIcon className={`h-4 w-4 ${iconColor}`} />
                          </span>
                          <span className="text-[11px] leading-tight">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* COOKING SYSTEM APP */}
              {phoneApp === 'cooking' && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-[#DFCFAF] bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-extrabold text-[#43311F]">
                          Bếp Trưởng Cấp {household.cookingLevel}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#7A5E42]">
                          Đã nấu {household.cookedMealsCount} món · Thưởng Xu khi hoàn thành
                        </div>
                      </div>
                      <ChefHat className="h-6 w-6 text-[#EE9B3E]" />
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE3C8]">
                      <div
                        className="h-full rounded-full bg-[#EE9B3E] transition-all duration-300"
                        style={{ width: `${Math.min(100, household.cookingXp % 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Cooking Options */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCookForBoth((v) => !v)}
                      className={`rounded-xl border px-2 py-2 text-[10.5px] font-bold transition-colors ${
                        cookForBoth
                          ? 'border-[#E36596] bg-[#FFF2F7] text-[#8E2B53]'
                          : 'border-[#DFCFAF] bg-white text-[#5E4730]'
                      }`}
                    >
                      {cookForBoth ? 'Nấu cho cả 2 người' : 'Nấu 1 phần'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setServeOnTable((v) => !v)}
                      className={`rounded-xl border px-2 py-2 text-[10.5px] font-bold transition-colors ${
                        serveOnTable
                          ? 'border-[#36A652] bg-[#EDF9F0] text-[#216934]'
                          : 'border-[#DFCFAF] bg-white text-[#5E4730]'
                      }`}
                    >
                      {serveOnTable ? 'Bày món lên bàn' : 'Ăn tại bếp'}
                    </button>
                  </div>

                  {activeCookingJob && (
                    <div className="rounded-xl border border-[#E59C48] bg-[#FFF5E4] p-2.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#8A4A11]">
                        <span>Đang chế biến...</span>
                        <span>{Math.round(cookingProgressPct)}%</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1DEC0]">
                        <div
                          className="h-full rounded-full bg-[#36A652] transition-all duration-150"
                          style={{ width: `${Math.round(cookingProgressPct)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Recipe List */}
                  <div className="space-y-2">
                    {COOKING_RECIPES.map((recipe) => {
                      const locked = household.cookingLevel < recipe.minLevel;
                      const cannotAfford = coins < recipe.cost;
                      const disabled = locked || cannotAfford || Boolean(activeCookingJob);
                      return (
                        <div
                          key={recipe.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#DFCFAF] bg-white p-2.5 shadow-sm"
                        >
                          <div className="space-y-0.5">
                            <div className="text-[12px] font-extrabold text-[#43311F]">
                              {recipe.name}
                            </div>
                            <div className="text-[10px] font-semibold text-[#7A5E42]">
                              +{recipe.hungerRestore} No · +{recipe.funRestore} Vui · Thưởng {recipe.coinBonus} Xu
                            </div>
                            {locked && (
                              <div className="text-[10px] font-bold text-[#C8533B]">
                                Mở khóa ở Bếp Cấp {recipe.minLevel}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              onStartCooking(recipe, cookForBoth, serveOnTable);
                              if (screen !== 'house') onChangeScreen('house');
                              if (mode === 'build') onChangeMode('play');
                              onSetPhoneOpen(false);
                            }}
                            className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                              disabled
                                ? 'bg-[#EAE2D3] text-[#9A8B77]'
                                : 'bg-[#EE9B3E] text-white hover:bg-[#D9872A] active:scale-95'
                            }`}
                          >
                            {recipe.cost === 0 ? 'Nấu Free' : `Nấu ${recipe.cost} Xu`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PET CARE APP (Cat / Dog + Sit Beside Pet) */}
              {phoneApp === 'puppy' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#DFCFAF] bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-extrabold text-[#43311F]">
                          Bé {petSpecies === 'cat' ? 'Mèo' : 'Cún'} {household.puppy.name}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#7A5E42]">
                          Sống cùng {household.player.displayName} &amp; {household.partner.displayName}
                        </div>
                      </div>
                      <PetIcon className="h-6 w-6 text-[#D87D36]" />
                    </div>

                    <div className="mt-3 space-y-2">
                      {(
                        [
                          { label: 'Độ no', value: household.puppyNeeds.hunger },
                          { label: 'Vui vẻ', value: household.puppyNeeds.fun },
                          { label: 'Sạch sẽ', value: household.puppyNeeds.hygiene },
                        ] as const
                      ).map((bar) => (
                        <div key={bar.label} className="space-y-1">
                          <div className="flex justify-between text-[10.5px] font-bold text-[#5E4730]">
                            <span>{bar.label}</span>
                            <span className="tabular-nums">{Math.round(bar.value)}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE3C8]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.round(bar.value)}%`,
                                backgroundColor: needBarColor(bar.value),
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPuppyAction('sit-beside');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E8BFCF] bg-[#FFF5F9] p-2 font-extrabold text-[#6D2E48] shadow-sm hover:bg-[#FDECF2] active:scale-95"
                    >
                      <PetIcon className="h-5 w-5 text-[#D6507D]" />
                      <span>Ngồi cạnh bé</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSocialAction('pet-puppy-together');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#C9E5CF] bg-[#EFFAF2] p-2 font-extrabold text-[#216934] shadow-sm hover:bg-[#E1F5E6] active:scale-95"
                    >
                      <Users className="h-5 w-5 text-[#36A652]" />
                      <span>Cùng chăm bé</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPuppyAction('pet');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                    >
                      <Heart className="h-5 w-5 text-[#E36596]" />
                      <span>Vuốt ve (+Vui)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPuppyAction('feed');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                    >
                      <Utensils className="h-5 w-5 text-[#EE9B3E]" />
                      <span>Cho ăn (+No)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPuppyAction('play');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                    >
                      <Sparkles className="h-5 w-5 text-[#36A652]" />
                      <span>Chơi đồ chơi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPuppyAction('bath');
                        onSetPhoneOpen(false);
                      }}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#E5D7BE] bg-white p-2 font-extrabold text-[#43311F] shadow-sm hover:bg-[#FFF5E8] active:scale-95"
                    >
                      <Droplets className="h-5 w-5 text-[#2996CE]" />
                      <span>Tắm cho {petNoun}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* SIMS NEEDS & HOUSEHOLD CONTROL APP */}
              {phoneApp === 'needs' && (
                <div className="space-y-3">
                  {/* Switch Sim & Companion Mode Bar */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSwitchControlledSim(otherSlot)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#2996CE] px-2.5 py-2 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#2283B5] active:scale-95"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>Đổi qua {otherPerson.displayName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleCompanionMode}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-extrabold transition-colors ${
                        household.companionMode === 'together'
                          ? 'border-[#E8BFCF] bg-[#FFF0F6] text-[#8E2B53]'
                          : 'border-[#DFCFAF] bg-white text-[#43311F]'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>
                        {household.companionMode === 'together' ? 'Ở cạnh nhau' : 'Sống tự do'}
                      </span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[#DFCFAF] bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-extrabold text-[#43311F]">
                          {controlledPerson.displayName} · {moodInfo.label}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#7A5E42]">
                          Ngày {household.dayCount} · {clockInfo.timeText} ({clockInfo.periodLabel})
                          {simActivity ? ' · Đang sinh hoạt' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {(
                        [
                          { label: 'No bụng', value: activeNeeds.hunger },
                          { label: 'Năng lượng', value: activeNeeds.energy },
                          { label: 'Vệ sinh', value: activeNeeds.hygiene },
                          { label: 'Đi vệ sinh', value: activeNeeds.bladder },
                          { label: 'Vui vẻ', value: activeNeeds.fun },
                          { label: 'Giao tiếp', value: activeNeeds.social },
                        ] as const
                      ).map((bar) => (
                        <div key={bar.label} className="space-y-0.5">
                          <div className="flex justify-between text-[10.5px] font-bold text-[#5E4730]">
                            <span>{bar.label}</span>
                            <span className="tabular-nums">{Math.round(bar.value)}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE3C8]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.round(bar.value)}%`,
                                backgroundColor: needBarColor(bar.value),
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Sims Life Actions */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onQuickSleep();
                        onSetPhoneOpen(false);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFCFAF] bg-white px-2.5 py-2 font-bold text-[#43311F] hover:bg-[#EFE3C8]"
                    >
                      <BedDouble className="h-4 w-4 text-[#5D768E]" />
                      <span>Đi ngủ nghỉ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openApp('cooking')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFCFAF] bg-white px-2.5 py-2 font-bold text-[#43311F] hover:bg-[#EFE3C8]"
                    >
                      <ChefHat className="h-4 w-4 text-[#EE9B3E]" />
                      <span>Vào bếp nấu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openApp('chat')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFCFAF] bg-white px-2.5 py-2 font-bold text-[#43311F] hover:bg-[#EFE3C8]"
                    >
                      <MessageCircleHeart className="h-4 w-4 text-[#E36596]" />
                      <span>Tương tác</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openApp('puppy')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DFCFAF] bg-white px-2.5 py-2 font-bold text-[#43311F] hover:bg-[#EFE3C8]"
                    >
                      <PetIcon className="h-4 w-4 text-[#36A652]" />
                      <span>Chăm bé {household.puppy.name}</span>
                    </button>
                  </div>

                  {/* Other Sim & Pet multi-room summary */}
                  <div className="space-y-1 rounded-xl border border-[#E5D7BE] bg-white/80 p-2.5 text-[11px] font-semibold text-[#5E4730]">
                    <div>
                      <span className="font-extrabold text-[#43311F]">
                        {otherPerson.displayName} ({getRoomVietnameseName(otherSlotRoom)}):
                      </span>{' '}
                      {household.partnerActivityLabel || 'đang thư giãn'} · No{' '}
                      {Math.round(otherNeeds.hunger)}% · Năng lượng{' '}
                      {Math.round(otherNeeds.energy)}% · Thân mật{' '}
                      {Math.round(household.affection)}%
                    </div>
                    <div>
                      <span className="font-extrabold text-[#43311F]">
                        Bé {household.puppy.name} ({getRoomVietnameseName(petRoom)}):
                      </span>{' '}
                      {household.petActivityLabel || 'đang quanh quẩn trong nhà'}
                    </div>
                  </div>
                </div>
              )}

              {/* SETTINGS APP */}
              {phoneApp === 'settings' && (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#DFCFAF] bg-white px-3 py-2 font-bold text-[#4B3723] hover:bg-[#EFE3C8]"
                  >
                    <span className="flex items-center gap-2">
                      {household.soundOn ? (
                        <Volume2 className="h-4 w-4 text-[#36A652]" />
                      ) : (
                        <VolumeX className="h-4 w-4 text-[#9A8B77]" />
                      )}
                      <span>Hiệu ứng âm thanh</span>
                    </span>
                    <span>{household.soundOn ? 'Bật' : 'Tắt'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSetPhoneOpen(false);
                      onOpenHouseholdCreator();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#E8BFCF] bg-[#FFF5F9] px-3 py-2 font-bold text-[#6D2E48] hover:bg-[#FDECF2]"
                  >
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#E36596]" />
                      <span>Chỉnh / Tạo lại gia đình</span>
                    </span>
                    <span>Mở</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleGridSnap}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 font-bold transition-colors ${
                      gridSnap
                        ? 'border-[#36A652] bg-[#E3F5E7] text-[#246E36]'
                        : 'border-[#DFCFAF] bg-white text-[#4B3723]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Grid3X3 className="h-4 w-4" />
                      <span>Khớp lưới khi đặt</span>
                    </span>
                    <span>{gridSnap ? 'Bật' : 'Tự do'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleLamp}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#DFCFAF] bg-white px-3 py-2 font-bold text-[#4B3723] hover:bg-[#EFE3C8]"
                  >
                    <span className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-[#D98B26]" />
                      <span>Đèn bàn ấm áp</span>
                    </span>
                    <span>{houseState.lampOn ? 'Đang bật' : 'Đang tắt'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (screen !== 'house') onChangeScreen('house');
                      onChangeMode(mode === 'build' ? 'play' : 'build');
                      onSetPhoneOpen(false);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#DFCFAF] bg-white px-3 py-2 font-bold text-[#4B3723] hover:bg-[#EFE3C8]"
                  >
                    <span className="flex items-center gap-2">
                      <Hammer className="h-4 w-4 text-[#D87236]" />
                      <span>Chế độ sửa nhà</span>
                    </span>
                    <span>{mode === 'build' ? 'Đang bật' : 'Đang tắt'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (screen !== 'house') onChangeScreen('house');
                      onResetHouse();
                      onSetPhoneOpen(false);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#DFCFAF] bg-[#EFE3C8] px-3 py-2 font-bold text-[#5E4730] hover:bg-[#E4D3AF]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Khôi phục phòng hiện tại</span>
                  </button>
                </div>
              )}
            </div>

            {/* Phone Bottom Bezel Home Button */}
            <div className="flex shrink-0 items-center justify-center border-t border-[#E5D7BE] bg-[#F3E9D6] py-1.5">
              <button
                type="button"
                aria-label="Nút Home điện thoại"
                onClick={() => {
                  if (phoneApp !== 'home') {
                    onSetPhoneApp('home');
                  } else {
                    onSetPhoneOpen(false);
                  }
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#CBB99E] bg-white/85 shadow-inner transition-transform hover:scale-105 active:scale-95"
              >
                <span className="h-2.5 w-2.5 rounded-sm border border-[#9E8B6E]" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
