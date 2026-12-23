import { useEffect, useState } from 'react';
import {
  Activity,
  Armchair,
  Backpack,
  Ban,
  BatteryCharging,
  BedDouble,
  Bike,
  Check,
  ChevronDown,
  ChevronLeft,
  Coins,
  Crown,
  Footprints,
  Gem,
  Gift,
  Grid3X3,
  Hammer,
  Hand,
  Home,
  Layers,
  LayoutGrid,
  Lightbulb,
  MapPin,
  Move,
  Package,
  PaintBucket,
  PawPrint,
  RotateCcw,
  RotateCw,
  Settings,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trees,
  Tv,
  User,
  Wifi,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { TownQualityPreference } from '../three/townOptimizer';
import {
  DEFAULT_MYSIM_BOY,
  DEFAULT_MYSIM_GIRL,
  DEFAULT_OWNED_WARDROBE,
  isBackItemOwned,
  isBottomOwned,
  isHairOwned,
  isHatOwned,
  isPresetOwned,
  isShoeOwned,
  isTopOwned,
  MYSIM_BACK_ITEM_OPTIONS,
  MYSIM_BOTTOM_OPTIONS,
  MYSIM_BOTTOM_PALETTES,
  MYSIM_DECAL_OPTIONS,
  MYSIM_EXPRESSION_OPTIONS,
  MYSIM_EYE_PALETTES,
  MYSIM_HAIR_PALETTES,
  MYSIM_HAIRSTYLE_OPTIONS,
  MYSIM_HAND_ITEM_OPTIONS,
  MYSIM_HAT_OPTIONS,
  MYSIM_MASCOT_OPTIONS,
  MYSIM_PRESET_OUTFITS,
  MYSIM_SET_OPTIONS,
  MYSIM_SHOE_OPTIONS,
  MYSIM_SKIN_PALETTES,
  MYSIM_SOCK_OPTIONS,
  MYSIM_TOP_OPTIONS,
  MYSIM_TOP_PALETTES,
  MySimAction,
  MySimConfig,
  OwnedWardrobe,
  resolveSimOutfitParts,
} from '../types/mysims';
import {
  FLOOR_OPTIONS,
  FurnitureKind,
  getCatalogItem,
  HouseRoomId,
  MYSIMS_FURNITURE_CATALOG,
  MySimsHouseState,
  PlacedItem,
  ROOM_LIGHT_COLORS,
  ROOM_OPTIONS,
  RoomFloor,
  RoomWallpaper,
  WALLPAPER_OPTIONS,
} from '../types/mysimsHouse';
import { TownLandmarkInfo } from '../types/mysimsTown';
import {
  formatGameClock,
  getOverallMoodLabel,
  HouseholdState,
  SimNeeds,
} from '../types/simsLife';
import { ItemThumbnail3D } from './ItemThumbnail3D';
import { HouseMode, PlacingItemDraft, SimActivityKind } from './MySimsHouseViewport3D';

export type MySimScreen = 'house' | 'yard' | 'wardrobe' | 'town' | 'dance';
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
  | 'needs'
  | 'settings';

interface MySimsHouseHUDProps {
  screen: MySimScreen;
  activeRoom: HouseRoomId;
  houseState: MySimsHouseState;
  household: HouseholdState;
  simActivity: SimActivityKind | null;
  simConfig: MySimConfig;
  houseSimAction: MySimAction;
  wardrobeAction: MySimAction;
  mode: HouseMode;
  selectedItem: PlacedItem | null;
  placingItem: PlacingItemDraft | null;
  gridSnap: boolean;
  coins: number;
  gems: number;
  ownedFurniture: Partial<Record<FurnitureKind, number>>;
  ownedWardrobe?: OwnedWardrobe;
  onOpenShoppingMall?: (tab?: 'set' | 'top' | 'bottom' | 'accessory') => void;
  onOpenMountBag?: () => void;
  phoneOpen: boolean;
  phoneApp: PhoneAppId;
  selectedTownLandmark: TownLandmarkInfo | null;
  onSetPhoneOpen: (open: boolean) => void;
  onSetPhoneApp: (app: PhoneAppId) => void;
  onClearTownLandmark: () => void;
  onChangeScreen: (screen: MySimScreen) => void;
  onEnterHouseRoom1?: () => void;
  onSelectRoom: (room: HouseRoomId) => void;
  onChangeMode: (mode: HouseMode) => void;
  onSetHouseSimAction: (action: MySimAction) => void;
  onSetWardrobeAction: (action: MySimAction) => void;
  onUpdateSimConfig: (patch: Partial<MySimConfig>) => void;
  onLoadSimPreset: (preset: MySimConfig) => void;
  onToggleGridSnap: () => void;
  onAddBonusCoins: (amount: number) => void;
  onBuyAndPlace: (kind: FurnitureKind) => boolean;
  onStartPlaceNew: (kind: FurnitureKind) => void;
  onStartMoveSelected: () => void;
  onRotateSelected: () => void;
  onRecolorSelected: (color: string) => void;
  onDeleteSelected: () => void;
  onDeselectItem: () => void;
  onRotatePlacing: () => void;
  onCancelPlacement: () => void;
  onChangeWallpaper: (wallpaper: RoomWallpaper) => void;
  onChangeFloor: (floor: RoomFloor) => void;
  onToggleSound: () => void;
  onQuickSleep: () => void;
  nearTv?: { uid: string; isOn: boolean } | null;
  onToggleNearTv?: (uid: string) => void;
  nearWallSwitch?: boolean;
  nearLamp?: { uid: string; name: string; isOn: boolean } | null;
  onToggleRoomLight?: () => void;
  onChangeRoomLightColor?: (hex: string) => void;
  onToggleItemLamp?: (uid: string) => void;
  // Yard farming & edit controls
  yardMode?: 'play' | 'build';
  yardDrawerOpen?: boolean;
  yardHasPlacing?: boolean;
  yardHasSelected?: boolean;
  yardFarmAlertCount?: number;
  yardProductTotal?: number;
  onToggleYardDrawer?: () => void;
  onOpenFarmBag?: () => void;
  onFinishYardBuild?: () => void;
  onRotatePlacingYard?: () => void;
  onCancelYardPlacement?: () => void;
  onStartMoveSelectedYard?: () => void;
  onRotateSelectedYard?: () => void;
  onStoreSelectedYard?: () => void;
  onDeselectYardItem?: () => void;
  // Graphics quality & shrine teleport
  qualityPref?: TownQualityPreference;
  onChangeQualityPref?: (pref: TownQualityPreference) => void;
  onTeleportToShrine?: () => void;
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
          : 'rotate-0 hover:scale-105 active:scale-95'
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

/**
 * Compact Chibi SVG Portrait synced to the controlled Sim's colors & hair
 */
function SimMiniAvatar({ simConfig }: { simConfig: MySimConfig }) {
  const mascot = simConfig.mascot ?? 'none';
  const hasMascot = mascot !== 'none';
  const hoodColor =
    mascot === 'polar-bear'
      ? '#F3F1F8'
      : mascot === 'green-frog'
      ? '#62B82E'
      : mascot === 'puppy-overalls'
      ? '#C98A54'
      : simConfig.hairColor;
  const torsoColor =
    mascot === 'polar-bear'
      ? '#F3D5DD'
      : mascot === 'green-frog'
      ? '#62B82E'
      : simConfig.topColor;
  const activeHat = hasMascot ? 'none' : simConfig.hat || 'none';
  const hasNoelHat = activeHat === 'noel-beanie';
  const hasSpiderCap = activeHat === 'spider-cap';
  const hasStrawHat = activeHat === 'straw-hat';
  const hasChopperHat = activeHat === 'chopper-hat';
  const isTwin =
    simConfig.hairStyle === 'pigtails' ||
    simConfig.hairStyle === 'space-buns' ||
    simConfig.hairStyle === 'flower-puffs';
  const isLong =
    simConfig.hairStyle === 'long-part' ||
    simConfig.hairStyle === 'hime-cut' ||
    simConfig.hairStyle === 'sleek-long' ||
    simConfig.hairStyle === 'fluffy-low-bob' ||
    simConfig.hairStyle === 'side-ponytail' ||
    simConfig.hairStyle === 'braid-back' ||
    simConfig.hairStyle === 'bob' ||
    simConfig.hairStyle === 'blunt-bob' ||
    simConfig.hairStyle === 'curly-wolf' ||
    simConfig.hairStyle === 'fluffy-wave';

  return (
    <svg
      viewBox="0 0 48 48"
      className="h-9 w-9 shrink-0 rounded-full border-2 border-[#C7A97C] bg-[#FFEBD0] shadow-inner"
      aria-hidden="true"
    >
      {/* Torso / Shirt collar */}
      <path d="M10 47 C12 36, 36 36, 38 47 Z" fill={torsoColor} />
      {/* Twin tails / space buns / longer hair behind */}
      {!hasMascot && isTwin && (
        <>
          <ellipse cx="10" cy="25" rx="4.2" ry="7.2" fill={simConfig.hairColor} />
          <ellipse cx="38" cy="25" rx="4.2" ry="7.2" fill={simConfig.hairColor} />
        </>
      )}
      {!hasMascot && isLong && (
        <rect x="9.5" y="16" width="29" height="22" rx="11" fill={simConfig.hairColor} />
      )}
      {/* Mascot ears / frog eye domes & hood */}
      {mascot === 'puppy-overalls' && (
        <>
          <ellipse cx="12" cy="18" rx="4.2" ry="7.5" fill="#9E6235" />
          <ellipse cx="36" cy="18" rx="4.2" ry="7.5" fill="#9E6235" />
        </>
      )}
      {mascot === 'polar-bear' && (
        <>
          <circle cx="13.5" cy="12" r="5.2" fill="#F3F1F8" />
          <circle cx="13.5" cy="12" r="2.8" fill="#F4B9C6" />
          <circle cx="34.5" cy="12" r="5.2" fill="#F3F1F8" />
          <circle cx="34.5" cy="12" r="2.8" fill="#F4B9C6" />
        </>
      )}
      {mascot === 'green-frog' && (
        <>
          <circle cx="15" cy="11.5" r="5.2" fill="#62B82E" />
          <circle cx="15" cy="11.5" r="3.1" fill="#FFFFFF" />
          <circle cx="15.3" cy="11.5" r="1.5" fill="#1F241D" />
          <circle cx="33" cy="11.5" r="5.2" fill="#62B82E" />
          <circle cx="33" cy="11.5" r="3.1" fill="#FFFFFF" />
          <circle cx="32.7" cy="11.5" r="1.5" fill="#1F241D" />
        </>
      )}
      {hasMascot && <circle cx="24" cy="22" r="14.8" fill={hoodColor} />}
      {/* Face */}
      <circle cx="24" cy="24.5" r={hasMascot ? 10.6 : 11.5} fill={simConfig.skinColor} />
      {/* Tiny polar-bear hood nose */}
      {mascot === 'polar-bear' && (
        <>
          <circle cx="20.2" cy="11.2" r="0.9" fill="#2E2A30" />
          <circle cx="27.8" cy="11.2" r="0.9" fill="#2E2A30" />
          <ellipse cx="24" cy="12.6" rx="1.6" ry="1.05" fill="#2E2A30" />
        </>
      )}
      {/* Top hair / bangs */}
      {!hasMascot && (
        <path
          d="M12 22 C12 12, 36 12, 36 22 C33 17, 29 18, 24 17 C19 18, 15 17, 12 22 Z"
          fill={simConfig.hairColor}
        />
      )}
      {/* Optional hat overlays */}
      {hasNoelHat && (
        <>
          <path
            d="M12 16 C14 5, 31 4, 38 11 C39 12.5, 37 15, 34 15 L12 16 Z"
            fill="#C81E2B"
          />
          <rect x="11" y="13.5" width="25" height="4.2" rx="2.1" fill="#FFFDF9" />
          <circle cx="38.5" cy="12" r="2.8" fill="#FFFDF9" />
        </>
      )}
      {hasSpiderCap && (
        <>
          <path d="M12 17 C13 7, 35 7, 36 17 Z" fill="#E02026" />
          <rect x="11" y="15.5" width="26" height="3.2" rx="1.6" fill="#C41A20" />
          <ellipse cx="20" cy="13.2" rx="3.2" ry="1.8" transform="rotate(-18 20 13.2)" fill="#FFF" stroke="#222" strokeWidth="1.2" />
          <ellipse cx="28" cy="13.2" rx="3.2" ry="1.8" transform="rotate(18 28 13.2)" fill="#FFF" stroke="#222" strokeWidth="1.2" />
        </>
      )}
      {hasStrawHat && (
        <>
          <path d="M14 15 C14 7, 34 7, 34 15 Z" fill="#ECC534" />
          <rect x="13.5" y="13" width="21" height="2.4" fill="#D82628" />
          <ellipse cx="24" cy="16.2" rx="17" ry="3.0" fill="#ECC534" />
        </>
      )}
      {hasChopperHat && (
        <>
          <path d="M12 17 L7 8 M9.5 12.5 L6.5 12 M36 17 L41 8 M38.5 12.5 L41.5 12" stroke="#7D4F2D" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 17 C13 7, 35 7, 36 17 Z" fill="#29A8CB" />
          <rect x="11" y="15.5" width="26" height="3.2" rx="1.6" fill="#E57C7E" />
          <circle cx="24" cy="12.6" r="3.6" fill="#E57C7E" stroke="#FFF" strokeWidth="1" />
          <path d="M22.2 10.8 L25.8 14.4 M25.8 10.8 L22.2 14.4" stroke="#FFF" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {/* Eyes */}
      <circle cx="19.5" cy="24.8" r="1.8" fill={simConfig.eyeColor} />
      <circle cx="28.5" cy="24.8" r="1.8" fill={simConfig.eyeColor} />
      {/* Rosy cheeks */}
      <ellipse cx="16.2" cy="27.8" rx="2.1" ry="1.2" fill="#FF8C94" fillOpacity="0.65" />
      <ellipse cx="31.8" cy="27.8" rx="2.1" ry="1.2" fill="#FF8C94" fillOpacity="0.65" />
      {/* Smile */}
      <path
        d="M21.2 29.5 Q24 32 26.8 29.5"
        fill="none"
        stroke="#734530"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MySimsHouseHUD({
  screen,
  activeRoom,
  houseState,
  household,
  simActivity,
  simConfig,
  houseSimAction,
  wardrobeAction,
  mode,
  selectedItem,
  placingItem,
  gridSnap,
  coins,
  gems,
  ownedFurniture,
  ownedWardrobe = DEFAULT_OWNED_WARDROBE,
  onOpenShoppingMall,
  onOpenMountBag,
  phoneOpen,
  phoneApp,
  selectedTownLandmark,
  onSetPhoneOpen,
  onSetPhoneApp,
  onClearTownLandmark,
  onChangeScreen,
  onSelectRoom,
  onChangeMode,
  onSetHouseSimAction,
  onSetWardrobeAction,
  onUpdateSimConfig,
  onLoadSimPreset,
  onToggleGridSnap,
  onAddBonusCoins,
  onBuyAndPlace,
  onStartPlaceNew,
  onStartMoveSelected,
  onRotateSelected,
  onRecolorSelected,
  onDeleteSelected,
  onDeselectItem,
  onRotatePlacing,
  onCancelPlacement,
  onChangeWallpaper,
  onChangeFloor,
  onToggleSound,
  onQuickSleep,
  nearTv,
  onToggleNearTv,
  nearWallSwitch,
  nearLamp,
  onToggleRoomLight,
  onChangeRoomLightColor,
  onToggleItemLamp,
  yardMode = 'play',
  yardDrawerOpen = false,
  yardHasPlacing = false,
  yardHasSelected = false,
  yardProductTotal = 0,
  onToggleYardDrawer,
  onOpenFarmBag,
  onFinishYardBuild,
  onRotatePlacingYard,
  onCancelYardPlacement,
  onStartMoveSelectedYard,
  onRotateSelectedYard,
  onStoreSelectedYard,
  onDeselectYardItem,
  qualityPref = 'auto',
  onChangeQualityPref,
  onTeleportToShrine,
}: MySimsHouseHUDProps) {
  const [wardrobeTab, setWardrobeTab] = useState<
    'preset' | 'top' | 'bottom' | 'shoe' | 'appearance' | 'head' | 'back' | 'hand'
  >('preset');
  const resolvedOutfitParts = resolveSimOutfitParts(simConfig);
  const [shopFullOpen, setShopFullOpen] = useState(false);
  const [shopTypeFilter, setShopTypeFilter] = useState<'all' | 'furniture' | 'wall' | 'decor'>('all');
  const [bagFullOpen, setBagFullOpen] = useState(false);
  const [bagTypeFilter, setBagTypeFilter] = useState<'all' | 'furniture' | 'wall' | 'decor'>('all');
  const [roomsExpanded, setRoomsExpanded] = useState(false);
  const [furnitureOpen, setFurnitureOpen] = useState(false);
  const [furnitureTab, setFurnitureTab] = useState<'bag' | 'edit'>('bag');
  const [bagCatTab, setBagCatTab] = useState<'floor' | 'wall' | 'decor'>('floor');
  const [editSubTab, setEditSubTab] = useState<'arrange' | 'paint'>('arrange');
  const [giftCodeInput, setGiftCodeInput] = useState('');
  const [giftCodeMsg, setGiftCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    if (!phoneOpen) setRenameOpen(false);
  }, [phoneOpen]);

  const handleOpenRename = () => {
    setRenameDraft(
      (household.player.displayName || '').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 10)
    );
    setRenameOpen(true);
  };

  const handleSaveRename = () => {
    const cleaned = renameDraft.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 10);
    if (!cleaned) return;
    onUpdateSimConfig({ displayName: cleaned });
    setRenameOpen(false);
  };

  const handleRedeemGiftCode = () => {
    const code = giftCodeInput.trim().toLowerCase();
    if (!code) {
      setGiftCodeMsg({ ok: false, text: 'Vui lòng nhập mã' });
      return;
    }
    if (code === 'huyhuy') {
      onAddBonusCoins(80000);
      setGiftCodeInput('');
      setGiftCodeMsg({ ok: true, text: 'Đã nhận +80.000 xu!' });
      return;
    }
    setGiftCodeMsg({ ok: false, text: 'Mã không hợp lệ' });
  };

  const ownedFloorItems = MYSIMS_FURNITURE_CATALOG.filter(
    (c) => c.category === 'furniture' && (ownedFurniture[c.kind] ?? 0) > 0
  );
  const ownedWallItems = MYSIMS_FURNITURE_CATALOG.filter(
    (c) => c.category === 'wall' && (ownedFurniture[c.kind] ?? 0) > 0
  );
  const ownedDecorItems = MYSIMS_FURNITURE_CATALOG.filter(
    (c) => c.category === 'decor' && (ownedFurniture[c.kind] ?? 0) > 0
  );

  const ownedAllItems = MYSIMS_FURNITURE_CATALOG.filter(
    (c) => c.category !== 'paint' && (ownedFurniture[c.kind] ?? 0) > 0
  );
  const bagItems =
    bagTypeFilter === 'all'
      ? ownedAllItems
      : bagTypeFilter === 'furniture'
      ? ownedFloorItems
      : bagTypeFilter === 'wall'
      ? ownedWallItems
      : ownedDecorItems;

  // Wallpapers & floors are already free in Tủ/Điện thoại, so hide paid paint buckets from Shop
  const shopItems = MYSIMS_FURNITURE_CATALOG.filter(
    (item) =>
      item.category !== 'paint' &&
      (shopTypeFilter === 'all' || item.category === shopTypeFilter)
  );

  const selectedCatalog = selectedItem ? getCatalogItem(selectedItem.kind) : null;
  const selectedIsWall = selectedCatalog?.placementType === 'wall';
  const placingCatalog = placingItem ? getCatalogItem(placingItem.kind) : null;
  const placingIsWall = placingCatalog?.placementType === 'wall';

  const currentEmote = screen === 'wardrobe' ? wardrobeAction : houseSimAction;
  const clockInfo = formatGameClock(household.gameMinutes);
  const controlledPerson = household.player;
  const activeNeeds = household.playerNeeds;
  const moodInfo = getOverallMoodLabel(activeNeeds);

  const needMeters: Array<{ key: keyof SimNeeds; label: string; value: number }> = [
    { key: 'hunger', label: 'No', value: activeNeeds.hunger },
    { key: 'energy', label: 'Ngủ', value: activeNeeds.energy },
    { key: 'hygiene', label: 'Sạch', value: activeNeeds.hygiene },
    { key: 'bladder', label: 'WC', value: activeNeeds.bladder },
    { key: 'fun', label: 'Vui', value: activeNeeds.fun },
    { key: 'social', label: 'Tinh thần', value: activeNeeds.social },
  ];

  const needBarColor = (v: number) =>
    v >= 65 ? '#36A652' : v >= 35 ? '#E7A72E' : '#DC5252';

  const activeRoomInfo =
    ROOM_OPTIONS.find((rm) => rm.id === activeRoom) || ROOM_OPTIONS[0];

  const roomLightOn = houseState.roomLightOn !== false;
  const roomLightColor = houseState.roomLightColor || '#FFF4DE';

  const openApp = (app: PhoneAppId) => {
    if (app === 'wardrobe') {
      onChangeScreen('wardrobe');
    } else if (app === 'shop') {
      onSetPhoneOpen(false);
      setShopFullOpen(true);
      return;
    }
    onSetPhoneApp(app);
    onSetPhoneOpen(true);
  };

  if (screen === 'dance') {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: House Furniture + Collapsible Rooms / Town back / Wardrobe camera (left) + Phone button (right) */}
      <div className="flex items-start justify-between gap-2">
        {screen === 'house' ? (
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Furniture & Sửa nhà Toggle Button */}
            <button
              type="button"
              aria-label="Nội thất và Sửa nhà"
              title="Shop, Túi nội thất & Sửa nhà"
              onClick={() => {
                setFurnitureOpen((v) => !v);
                setRoomsExpanded(false);
              }}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 shadow-md transition-transform hover:scale-105 active:scale-95 ${
                furnitureOpen || mode === 'build'
                  ? 'border-[#B65B24] bg-[#EA8B43] text-white'
                  : 'border-[#6B5038]/85 bg-[#FAF1DE]/95 text-[#4B3723] hover:bg-[#EFE1C4]'
              }`}
            >
              <Armchair className="h-4.5 w-4.5" />
            </button>

            {/* Collapsible Room Switcher (P1 - P5), shifted slightly right */}
            <div className="flex items-center gap-1 rounded-xl border-2 border-[#6B5038]/80 bg-[#FAF1DE]/92 p-1 shadow-md backdrop-blur-sm">
              {!roomsExpanded ? (
                <button
                  type="button"
                  aria-label="Chọn phòng"
                  title={`${activeRoomInfo.label} (Bấm để mở danh sách phòng)`}
                  onClick={() => {
                    setRoomsExpanded(true);
                    setFurnitureOpen(false);
                  }}
                  className="flex h-7 items-center gap-1 rounded-lg bg-[#4B3723] px-2.5 text-[11px] font-extrabold text-[#FAF1DE] transition-transform active:scale-95"
                >
                  <span>{activeRoomInfo.shortLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>
              ) : (
                <>
                  {ROOM_OPTIONS.map((rm) => (
                    <button
                      key={rm.id}
                      type="button"
                      aria-label={rm.label}
                      title={rm.label}
                      onClick={() => {
                        onSelectRoom(rm.id);
                        setRoomsExpanded(false);
                      }}
                      className={`relative flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-[11px] font-extrabold tracking-tight transition-colors ${
                        activeRoom === rm.id
                          ? 'bg-[#4B3723] text-[#FAF1DE] shadow-sm'
                          : 'text-[#6A5036] hover:bg-[#EFE1C4]'
                      }`}
                    >
                      {rm.shortLabel}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Thu gọn phòng"
                    onClick={() => setRoomsExpanded(false)}
                    className="flex h-7 w-6 items-center justify-center rounded-lg text-[#6A5036] hover:bg-[#EFE1C4]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ) : screen === 'yard' ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Nội thất sân và Sửa sân"
              title="Nội thất sân & Sửa sân"
              onClick={() => {
                onSetPhoneOpen(false);
                onToggleYardDrawer?.();
              }}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 shadow-md transition-transform hover:scale-105 active:scale-95 ${
                yardDrawerOpen || yardMode === 'build'
                  ? 'border-[#B65B24] bg-[#EA8B43] text-white'
                  : 'border-[#6B5038]/85 bg-[#FAF1DE]/95 text-[#4B3723] hover:bg-[#EFE1C4]'
              }`}
            >
              <Trees className="h-4.5 w-4.5 shrink-0" />
            </button>

            <button
              type="button"
              aria-label={
                yardProductTotal > 0 ? `Túi nông trại (${yardProductTotal})` : 'Túi nông trại'
              }
              title={
                yardProductTotal > 0 ? `Túi nông trại (${yardProductTotal})` : 'Túi nông trại'
              }
              onClick={() => {
                onSetPhoneOpen(false);
                onOpenFarmBag?.();
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2A7C40]/90 bg-[#FAF1DE]/95 text-[#255C32] shadow-md transition-transform hover:scale-105 hover:bg-[#EFE1C4] active:scale-95"
            >
              <Package className="h-4.5 w-4.5 shrink-0 text-[#36A652]" />
              {yardProductTotal > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#36A652] px-1 text-[9px] font-black leading-none text-white tabular-nums shadow-sm">
                  {yardProductTotal > 99 ? '99+' : yardProductTotal}
                </span>
              )}
            </button>
          </div>
        ) : screen === 'town' ? (
          <div />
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
          </div>
        )}

        {/* Top-Right: Done-Editing Check Icon (only in build mode) + Play Together Phone Icon */}
        <div className="pointer-events-auto flex items-center gap-2">
          {((screen === 'house' && mode === 'build') ||
            (screen === 'yard' && yardMode === 'build')) &&
            !phoneOpen && (
              <button
                type="button"
                aria-label="Xong chỉnh sửa"
                title="Quay lại đi dạo"
                onClick={() => {
                  if (screen === 'yard') {
                    onFinishYardBuild?.();
                  } else {
                    onChangeMode('play');
                  }
                }}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#2A7C40] bg-[#36A652] text-white shadow-md transition-transform hover:scale-105 active:scale-95"
              >
                <Check className="h-5 w-5" />
              </button>
            )}

          {!phoneOpen && (
            <PlayTogetherPhoneButton
              active={phoneOpen}
              onClick={() => {
                setFurnitureOpen(false);
                setRoomsExpanded(false);
                if (screen !== 'wardrobe' && phoneApp === 'wardrobe') {
                  onSetPhoneApp('home');
                }
                onSetPhoneOpen(true);
              }}
            />
          )}
        </div>
      </div>

      {/* House Furniture & Sửa Nhà Drawer (Shop & Túi nội thất open full screen, Sửa nhà stays side drawer) */}
      {screen === 'house' && furnitureOpen && !phoneOpen && !shopFullOpen && !bagFullOpen && (
        <div className="pointer-events-auto absolute left-3 top-[60px] z-20 flex h-[min(68vh,490px)] w-[min(92vw,340px)] flex-col overflow-hidden rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF3E4]/96 text-xs text-[#43311F] shadow-2xl backdrop-blur-sm sm:left-4">
          {/* Drawer Header Tabs: Shop (Full Screen) | Túi nội thất (Full Screen) | Sửa nhà (4-way Move icon) */}
          <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#E5D7BE] bg-[#F2E7D2] p-2">
            <div className="grid flex-1 grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  setFurnitureOpen(false);
                  setBagFullOpen(false);
                  setShopFullOpen(true);
                }}
                className="flex items-center justify-center gap-1 rounded-xl bg-[#EC6D92] py-1.5 text-[10.5px] font-extrabold text-white shadow-sm transition-colors hover:bg-[#D9597F]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFurnitureTab('bag');
                  setFurnitureOpen(false);
                  setShopFullOpen(false);
                  setBagFullOpen(true);
                }}
                className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold transition-colors ${
                  furnitureTab === 'bag'
                    ? 'bg-[#4B3723] text-white shadow-sm'
                    : 'bg-white/75 text-[#5E4730] hover:bg-white'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                <span>Túi nội thất</span>
              </button>

              <button
                type="button"
                title="Sửa nhà: Sắp xếp, Xoay hướng & Sơn tường/sàn"
                onClick={() => {
                  setFurnitureTab('edit');
                  onChangeMode('build');
                }}
                className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[10.5px] font-extrabold transition-colors ${
                  furnitureTab === 'edit'
                    ? 'bg-[#2996CE] text-white shadow-sm'
                    : 'bg-white/75 text-[#5E4730] hover:bg-white'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                <span>Sửa nhà</span>
              </button>
            </div>

            <button
              type="button"
              aria-label="Đóng bảng nội thất"
              onClick={() => setFurnitureOpen(false)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E6D6B7] text-[#43311F] hover:bg-[#DAC59D]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
            {/* TAB: TÚI NỘI THẤT (Chỉ hiển thị món đã mua / đã cất vào túi) */}
            {furnitureTab === 'bag' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                  <button
                    type="button"
                    onClick={() => setBagCatTab('floor')}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      bagCatTab === 'floor'
                        ? 'bg-[#4B3723] text-white'
                        : 'text-[#5E4730]'
                    }`}
                  >
                    Đồ sàn
                  </button>
                  <button
                    type="button"
                    onClick={() => setBagCatTab('wall')}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      bagCatTab === 'wall'
                        ? 'bg-[#4B3723] text-white'
                        : 'text-[#5E4730]'
                    }`}
                  >
                    Đồ tường
                  </button>
                  <button
                    type="button"
                    onClick={() => setBagCatTab('decor')}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      bagCatTab === 'decor'
                        ? 'bg-[#4B3723] text-white'
                        : 'text-[#5E4730]'
                    }`}
                  >
                    Lặt vặt
                  </button>
                </div>

                {(() => {
                  const ownedList =
                    bagCatTab === 'floor'
                      ? ownedFloorItems
                      : bagCatTab === 'wall'
                      ? ownedWallItems
                      : ownedDecorItems;
                  if (ownedList.length === 0) {
                    return (
                      <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-[#CDB892] bg-white/75 p-4 text-center">
                        <Package className="h-7 w-7 text-[#9C8261]" />
                        <div className="text-[11px] font-bold text-[#6E5338]">
                          Túi đang trống ở mục này. Hãy vào Shop mua đồ bằng Xu hoặc cất bớt đồ từ phòng nhé!
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFurnitureOpen(false);
                            setShopFullOpen(true);
                          }}
                          className="flex items-center gap-1.5 rounded-xl bg-[#EC6D92] px-3.5 py-2 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#D9597F]"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>Mở Shop Nội Thất</span>
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div className="grid grid-cols-2 gap-2">
                      {ownedList.map((item) => {
                        const ownedCount = ownedFurniture[item.kind] ?? 0;
                        return (
                          <button
                            key={item.kind}
                            type="button"
                            onClick={() => {
                              onChangeMode('build');
                              onStartPlaceNew(item.kind);
                              setFurnitureOpen(false);
                            }}
                            className="flex flex-col items-start gap-1.5 rounded-xl border border-[#54B16B] bg-[#F3FCF5] p-1.5 text-left shadow-sm transition-colors hover:border-[#D67838] hover:bg-[#FFF5E8]"
                          >
                            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF5E9] to-[#EDE2CA] p-1">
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
                                    className="h-8 w-8 rounded-full border border-[#8E7655]"
                                    style={{ backgroundColor: item.defaultColor }}
                                  />
                                }
                              />
                              <span className="absolute top-1 right-1 rounded-md bg-[#2E8F46] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-sm">
                                x{ownedCount}
                              </span>
                            </div>
                            <span className="line-clamp-2 w-full px-0.5 text-[10.5px] font-bold leading-tight text-[#43311F]">
                              {item.name}
                            </span>
                            {item.supportZones.length > 0 && (
                              <span className="flex items-center gap-0.5 px-0.5 text-[9.5px] font-semibold text-[#8A6D4D]">
                                <Layers className="h-3 w-3" />
                                <span>Xếp đồ lên</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB: SỬA NHÀ (Icon 4 hướng: Sắp xếp / Xoay / Sơn tường & Sơn sàn) */}
            {furnitureTab === 'edit' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditSubTab('arrange');
                      onChangeMode('build');
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      editSubTab === 'arrange'
                        ? 'bg-[#2996CE] text-white shadow-sm'
                        : 'text-[#5E4730]'
                    }`}
                  >
                    <Move className="h-3.5 w-3.5" />
                    <span>Sắp xếp &amp; Xoay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditSubTab('paint');
                      onChangeMode('build');
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                      editSubTab === 'paint'
                        ? 'bg-[#4BB786] text-white shadow-sm'
                        : 'text-[#5E4730]'
                    }`}
                  >
                    <PaintBucket className="h-3.5 w-3.5" />
                    <span>Sơn tường / Sàn</span>
                  </button>
                </div>

                {editSubTab === 'arrange' ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-[#DCEBFA] bg-[#F2F8FE] p-2.5 text-[11px] font-semibold leading-relaxed text-[#2C5574]">
                      Chạm trực tiếp vào món đồ trong phòng để di chuyển, xoay hướng 45°, đổi màu hoặc cất vào túi nội thất.
                    </div>

                    {selectedItem && selectedCatalog && (
                      <div className="space-y-2 rounded-xl border border-[#C2DFF2] bg-white p-2.5 shadow-sm">
                        <div className="flex items-center gap-2">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF4E8] to-[#EFE2C6] p-0.5">
                            <ItemThumbnail3D
                              spec={{
                                kind: 'furniture',
                                furnitureKind: selectedCatalog.kind,
                                color: selectedItem.color,
                                category: selectedCatalog.category,
                                isRug: selectedCatalog.isRug,
                              }}
                              alt={selectedCatalog.name}
                              className="h-full w-full"
                              eager
                            />
                          </div>
                          <div className="text-[11px] font-extrabold text-[#43311F]">
                            Đang chọn: {selectedCatalog.name}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onStartMoveSelected();
                              setFurnitureOpen(false);
                            }}
                            className="flex items-center justify-center gap-1 rounded-lg bg-[#2996CE] py-1.5 text-[11px] font-bold text-white hover:bg-[#2284B6]"
                          >
                            <Move className="h-3.5 w-3.5" />
                            <span>Di chuyển</span>
                          </button>
                          {!selectedIsWall && (
                            <button
                              type="button"
                              onClick={onRotateSelected}
                              className="flex items-center justify-center gap-1 rounded-lg bg-[#EFE3C8] py-1.5 text-[11px] font-bold text-[#4B3723] hover:bg-[#E2D0AC]"
                            >
                              <RotateCw className="h-3.5 w-3.5" />
                              <span>Xoay 45°</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={onToggleGridSnap}
                      className={`flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3 py-2 font-bold transition-colors ${
                        gridSnap
                          ? 'border-[#36A652] bg-[#E3F5E7] text-[#246E36]'
                          : 'border-[#DFCFAF] bg-white text-[#4B3723]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Grid3X3 className="h-4 w-4" />
                        <span>Khớp lưới khi đặt đồ</span>
                      </span>
                      <span>{gridSnap ? 'Bật' : 'Tự do'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onChangeMode('play');
                        setFurnitureOpen(false);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#36A652] px-3 py-2 font-extrabold text-white shadow-sm hover:bg-[#2E8F46]"
                    >
                      <Check className="h-4 w-4" />
                      <span>Xong sửa nhà</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div>
                      <div className="mb-1.5 font-bold text-[#5E4730]">Sơn tường / Giấy dán</div>
                      <div className="grid grid-cols-2 gap-2">
                        {WALLPAPER_OPTIONS.map((opt) => {
                          const active = houseState.wallpaper === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChangeWallpaper(opt.id)}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center font-semibold transition-colors ${
                                active
                                  ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82]'
                                  : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1">
                                <ItemThumbnail3D
                                  spec={{
                                    kind: 'furniture',
                                    furnitureKind: `paint-wall-${opt.id}` as FurnitureKind,
                                    color: opt.preview,
                                    category: 'paint',
                                  }}
                                  alt={opt.label}
                                  className="h-full w-full"
                                  fallback={
                                    <span
                                      className="h-8 w-8 rounded-full border border-black/20"
                                      style={{ backgroundColor: opt.preview }}
                                    />
                                  }
                                />
                              </div>
                              <div className="flex w-full items-center justify-center gap-1 px-0.5">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: opt.preview }}
                                />
                                <span className="truncate text-[10px] font-bold">{opt.label}</span>
                              </div>
                              {active && (
                                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 font-bold text-[#5E4730]">Sơn sàn / Mặt sàn</div>
                      <div className="grid grid-cols-2 gap-2">
                        {FLOOR_OPTIONS.map((opt) => {
                          const active = houseState.floor === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChangeFloor(opt.id)}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center font-semibold transition-colors ${
                                active
                                  ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82]'
                                  : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1">
                                <ItemThumbnail3D
                                  spec={{
                                    kind: 'furniture',
                                    furnitureKind: `paint-floor-${opt.id}` as FurnitureKind,
                                    color: opt.preview,
                                    category: 'paint',
                                  }}
                                  alt={opt.label}
                                  className="h-full w-full"
                                  fallback={
                                    <span
                                      className="h-8 w-8 rounded-full border border-black/20"
                                      style={{ backgroundColor: opt.preview }}
                                    />
                                  }
                                />
                              </div>
                              <div className="flex w-full items-center justify-center gap-1 px-0.5">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: opt.preview }}
                                />
                                <span className="truncate text-[10px] font-bold">{opt.label}</span>
                              </div>
                              {active && (
                                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Center / Bottom-Left Clean Sims Controls */}
      <div className="flex items-end justify-between gap-2 pb-1">
        {/* Ultra-Compact Solo Needs & Cooking Micro Dock */}
        {((screen === 'house' && mode === 'play') || screen === 'town' || screen === 'yard') &&
        !phoneOpen ? (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#6B5038]/75 bg-[#FAF1DE]/90 px-1.5 py-1 shadow-md backdrop-blur-sm">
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
          </div>
        ) : (
          <div />
        )}

        {/* Building info banners removed — only functional buildings show front-door triangle portals */}

        {screen === 'house' && mode === 'play' && !phoneOpen && !shopFullOpen && !bagFullOpen && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            {/* Proximity Room Light Wall Switch + Color Swatches */}
            {nearWallSwitch && onToggleRoomLight && (
              <div className="flex items-center gap-1.5 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/96 p-1.5 shadow-lg backdrop-blur-sm">
                <button
                  type="button"
                  onClick={onToggleRoomLight}
                  className={`flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold transition-colors ${
                    roomLightOn
                      ? 'bg-[#EEA33A] text-white shadow-sm'
                      : 'bg-[#2C344D] text-[#E6ECFF]'
                  }`}
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>{roomLightOn ? 'Tắt đèn phòng' : 'Bật đèn phòng'}</span>
                </button>

                {onChangeRoomLightColor && (
                  <div className="flex items-center gap-1 px-1">
                    {ROOM_LIGHT_COLORS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        aria-label={`Đèn màu ${col.label}`}
                        title={`Màu đèn: ${col.label}`}
                        onClick={() => onChangeRoomLightColor(col.hex)}
                        className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                          roomLightColor.toLowerCase() === col.hex.toLowerCase() && roomLightOn
                            ? 'scale-110 border-[#4B3723] ring-2 ring-[#EEA33A]'
                            : 'border-[#B9A486]'
                        }`}
                        style={{ backgroundColor: col.hex }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Proximity Individual Lamp / Fan Toggle */}
            {nearLamp && onToggleItemLamp && (() => {
              const isFan = nearLamp.name.toLowerCase().includes('quạt');
              return (
                <button
                  type="button"
                  aria-label={nearLamp.isOn ? `Tắt ${nearLamp.name}` : `Bật ${nearLamp.name}`}
                  title={nearLamp.name}
                  onClick={() => onToggleItemLamp(nearLamp.uid)}
                  className={`flex h-11 items-center gap-1.5 rounded-2xl border-2 px-3 text-xs font-extrabold shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                    nearLamp.isOn
                      ? isFan
                        ? 'border-[#2E899E] bg-[#46AEC5] text-white'
                        : 'border-[#D17E19] bg-[#EEA33A] text-white'
                      : 'border-[#6B5038]/85 bg-[#FAF1DE]/95 text-[#4B3723]'
                  }`}
                >
                  {isFan ? <Wind className="h-4 w-4" /> : <Lightbulb className="h-4 w-4" />}
                  <span>
                    {nearLamp.isOn
                      ? isFan
                        ? 'Tắt quạt'
                        : 'Tắt đèn'
                      : isFan
                        ? 'Bật quạt'
                        : 'Bật đèn'}
                  </span>
                </button>
              );
            })()}

            {/* Proximity TV Toggle */}
            {nearTv && onToggleNearTv && (
              <button
                type="button"
                aria-label={nearTv.isOn ? 'Tắt tivi' : 'Bật tivi'}
                title={nearTv.isOn ? 'Tắt tivi' : 'Bật tivi'}
                onClick={() => onToggleNearTv(nearTv.uid)}
                className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                  nearTv.isOn
                    ? 'border-[#2B7C40] bg-[#36A652] text-white'
                    : 'border-[#6B5038]/85 bg-[#FAF1DE]/95 text-[#4B3723]'
                }`}
              >
                <Tv className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {screen === 'house' && mode === 'build' && placingItem && !phoneOpen && (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/95 p-1.5 shadow-lg backdrop-blur-sm">
            {!placingIsWall && (
              <button
                type="button"
                aria-label="Xoay 45 độ"
                title="Xoay hướng 45° (R)"
                onClick={onRotatePlacing}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-[#EFE3C8] px-3 text-xs font-extrabold text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
              >
                <RotateCw className="h-4 w-4" />
                <span>Xoay 45°</span>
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
                  aria-label="Cất đi"
                  title="Cất vào túi"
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

        {screen === 'yard' && yardMode === 'build' && yardHasPlacing && !phoneOpen && (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/95 p-1.5 shadow-lg backdrop-blur-sm">
            <button
              type="button"
              aria-label="Xoay 45 độ"
              title="Xoay hướng 45° (R)"
              onClick={onRotatePlacingYard}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-[#EFE3C8] px-3 text-xs font-extrabold text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
            >
              <RotateCw className="h-4 w-4" />
              <span>Xoay 45°</span>
            </button>
            <button
              type="button"
              aria-label="Hủy đặt"
              title="Hủy"
              onClick={onCancelYardPlacement}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D95D5D] text-white transition-colors hover:bg-[#C44D4D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {screen === 'yard' &&
          yardMode === 'build' &&
          !yardHasPlacing &&
          yardHasSelected &&
          !phoneOpen && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FAF1DE]/95 p-2 shadow-lg backdrop-blur-sm">
              <button
                type="button"
                aria-label="Di chuyển"
                title="Di chuyển"
                onClick={onStartMoveSelectedYard}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2996CE] text-white transition-colors hover:bg-[#2284B6]"
              >
                <Move className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Xoay 45 độ"
                title="Xoay 45°"
                onClick={onRotateSelectedYard}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#4B3723] transition-colors hover:bg-[#E2D0AC]"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Cất vào túi"
                title="Cất vào túi"
                onClick={onStoreSelectedYard}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4D6D6] text-[#A53434] transition-colors hover:bg-[#ECC0C0]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Bỏ chọn"
                title="Bỏ chọn"
                onClick={onDeselectYardItem}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFE3C8] text-[#55402A] transition-colors hover:bg-[#E2D0AC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
      </div>

      {/* Play Together Smartphone Modal / Drawer */}
      {phoneOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-2 sm:justify-end sm:p-4">
          <div className="pointer-events-auto relative flex h-[min(94vh,660px)] w-[min(94vw,356px)] flex-col overflow-hidden rounded-[30px] border-[4px] border-[#32263A] bg-[#FBF6EC] shadow-[0_20px_50px_rgba(24,15,8,0.45)]">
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

            {/* Horizontal Profile Bar at Top of Phone: Avatar + Name + Xu/Kim Cương + Small Settings */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5D7BE] bg-gradient-to-r from-[#FFF8EA] to-[#F3EAD6] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  aria-label="Đổi tên nhân vật"
                  onClick={handleOpenRename}
                  className="shrink-0 rounded-full ring-2 ring-transparent transition-all hover:scale-105 hover:ring-[#E39B1D] active:scale-95"
                >
                  <SimMiniAvatar simConfig={simConfig} />
                </button>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-extrabold leading-tight text-[#43311F]">
                    {controlledPerson.displayName}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10.5px] font-extrabold">
                    <span className="flex items-center gap-0.5 text-[#B86E0A]">
                      <Coins className="h-3 w-3 text-[#E39B1D]" />
                      <span className="tabular-nums">{coins}</span>
                    </span>
                    <span className="flex items-center gap-0.5 text-[#1F759E]">
                      <Gem className="h-3 w-3 text-[#37B2EC]" />
                      <span className="tabular-nums">{gems}</span>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Cài đặt"
                title="Cài đặt"
                onClick={() =>
                  onSetPhoneApp(phoneApp === 'settings' ? 'home' : 'settings')
                }
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  phoneApp === 'settings'
                    ? 'border-[#32263A] bg-[#4B3723] text-white'
                    : 'border-[#DCC9A7] bg-white/90 text-[#5E4730] hover:bg-white'
                }`}
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Rename Popover inside Phone (no extra hint text) */}
            {renameOpen && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#23180E]/45 p-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveRename();
                  }}
                  className="flex w-full max-w-[250px] flex-col items-center gap-3 rounded-2xl border-2 border-[#5E452E] bg-[#FAF3E4] p-4 shadow-2xl"
                >
                  <SimMiniAvatar simConfig={simConfig} />
                  <input
                    type="text"
                    autoFocus
                    maxLength={10}
                    value={renameDraft}
                    aria-label="Tên nhân vật"
                    onChange={(e) =>
                      setRenameDraft(
                        e.target.value.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 10)
                      )
                    }
                    className="w-full rounded-xl border-2 border-[#D5C09B] bg-white px-3 py-2 text-center text-sm font-black text-[#43311F] outline-none focus:border-[#36A652]"
                  />
                  <div className="flex w-full gap-2">
                    <button
                      type="button"
                      onClick={() => setRenameOpen(false)}
                      className="flex-1 rounded-xl bg-[#E4D6BA] py-1.5 text-xs font-extrabold text-[#4B3723] hover:bg-[#D5C39F]"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={!renameDraft.trim()}
                      className={`flex-1 rounded-xl py-1.5 text-xs font-black text-white shadow-sm ${
                        renameDraft.trim()
                          ? 'bg-[#36A652] hover:bg-[#2E8F46]'
                          : 'cursor-not-allowed bg-[#BEB29E]'
                      }`}
                    >
                      Lưu
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Phone Screen Content */}
            <div
              className={`chat-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto text-xs text-[#43311F] ${
                phoneApp === 'home'
                  ? 'bg-gradient-to-b from-[#E5F4FF] via-[#F7F3E9] to-[#FCEFD9] p-3.5'
                  : 'bg-[#FAF3E4] p-3.5'
              }`}
            >
              {/* PHONE HOME SCREEN: Map + Wardrobe + Core Life Apps (Đi ngủ, Nấu ăn, Năng lượng) */}
              {phoneApp === 'home' && (
                <div className="flex h-full flex-col justify-start gap-3 py-1">
                  <button
                    type="button"
                    onClick={() => openApp('map')}
                    className="flex items-center justify-between rounded-2xl border-b-4 border-[#1F7EA8] bg-gradient-to-br from-[#35A7DF] to-[#47C791] px-3 py-2.5 text-left text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/25">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[12px] font-extrabold leading-tight">Bản Đồ</div>
                        <div className="text-[10px] font-semibold text-white/90">
                          Di chuyển Nhà, Sân &amp; Thị trấn
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-white/25 px-2 py-0.5 text-[10px] font-extrabold">
                      {screen === 'town'
                        ? 'Ở Phố'
                        : screen === 'yard'
                        ? 'Sân Vườn'
                        : 'Ở Nhà'}
                    </span>
                  </button>

                  <div className="grid grid-cols-3 gap-x-2.5 gap-y-3 pt-1">
                    {/* 1. Tủ đồ */}
                    <button
                      type="button"
                      onClick={() => openApp('wardrobe')}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#A24379] bg-gradient-to-br from-[#DF65A4] to-[#EE8F72] text-white shadow-md">
                        <Shirt className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Tủ đồ
                      </span>
                    </button>

                    {/* 2. Đi ngủ */}
                    <button
                      type="button"
                      onClick={() => {
                        onQuickSleep();
                        onSetPhoneOpen(false);
                      }}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#435669] bg-[#5D768E] text-white shadow-md">
                        <BedDouble className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Đi ngủ
                      </span>
                    </button>

                    {/* 3. Năng lượng & Sinh hoạt */}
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

                    {/* 5. Tọa kỵ */}
                    <button
                      type="button"
                      onClick={() => {
                        onSetPhoneOpen(false);
                        onOpenMountBag?.();
                      }}
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105 active:scale-95"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-b-4 border-[#1D1714] bg-gradient-to-br from-[#43352C] to-[#2B231E] text-[#F5C451] shadow-md">
                        <Bike className="h-5 w-5" />
                      </div>
                      <span className="text-[10.5px] font-bold text-[#43311F] whitespace-nowrap">
                        Tọa kỵ
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* MAP APP (Nhà / Thị trấn / Sân / Đền Mèo Thần Tài) */}
              {phoneApp === 'map' && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeScreen('house');
                      onSetPhoneOpen(false);
                    }}
                    className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-center text-xs font-extrabold transition-transform active:scale-95 ${
                      screen === 'house'
                        ? 'border-[#2A7C40] bg-[#E3F5E7] text-[#216934]'
                        : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                    }`}
                  >
                    <Home className="h-6 w-6 text-[#36A652]" />
                    <span className="leading-tight">Nhà</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeScreen('town');
                      onSetPhoneOpen(false);
                    }}
                    className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-center text-xs font-extrabold transition-transform active:scale-95 ${
                      screen === 'town'
                        ? 'border-[#1F7EA8] bg-[#E5F4FF] text-[#1A5D85]'
                        : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                    }`}
                  >
                    <MapPin className="h-6 w-6 text-[#2996CE]" />
                    <span className="leading-tight">Thị trấn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeScreen('yard');
                      onSetPhoneOpen(false);
                    }}
                    className={`flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 text-center text-xs font-extrabold transition-transform active:scale-95 ${
                      screen === 'yard'
                        ? 'border-[#4B8A35] bg-[#EAF8E2] text-[#245A18]'
                        : 'border-[#DFCFAF] bg-white text-[#43311F] hover:bg-[#FFF5E8]'
                    }`}
                  >
                    <Trees className="h-6 w-6 text-[#58A63C]" />
                    <span className="leading-tight">Sân</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onTeleportToShrine) {
                        onTeleportToShrine();
                      } else {
                        onChangeScreen('town');
                      }
                      onSetPhoneOpen(false);
                    }}
                    className="flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E39A67] bg-[#FFF5EB] p-2 text-center text-xs font-extrabold text-[#9A3412] transition-transform hover:bg-[#FFEDD5] active:scale-95"
                  >
                    <Sparkles className="h-6 w-6 text-[#DC2626]" />
                    <span className="leading-tight">Đền Mèo Thần Tài</span>
                  </button>
                </div>
              )}

              {/* LEGACY PHONE CATALOG SHORTCUTS REDIRECTED SAFELY */}
              {(phoneApp === 'shop' ||
                phoneApp === 'floor-cat' ||
                phoneApp === 'wall-cat' ||
                phoneApp === 'decor-cat') && (
                <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                  <ShoppingBag className="h-9 w-9 text-[#EC6D92]" />
                  <div className="text-xs font-extrabold text-[#43311F]">
                    Shop Nội Thất &amp; Túi đồ đã chuyển ra giao diện toàn màn hình
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSetPhoneOpen(false);
                      setShopFullOpen(true);
                    }}
                    className="rounded-xl bg-[#EC6D92] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#D9597F]"
                  >
                    Mở Shop Nội Thất ngay
                  </button>
                </div>
              )}

              {/* WALLPAPER & FLOOR PAINT APP */}
              {phoneApp === 'paint' && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 font-bold text-[#5E4730]">Giấy dán tường</div>
                    <div className="grid grid-cols-2 gap-2">
                      {WALLPAPER_OPTIONS.map((opt) => {
                        const active = houseState.wallpaper === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (screen !== 'house') onChangeScreen('house');
                              onChangeWallpaper(opt.id);
                            }}
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center font-semibold transition-colors ${
                              active
                                ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82]'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'furniture',
                                  furnitureKind: `paint-wall-${opt.id}` as FurnitureKind,
                                  color: opt.preview,
                                  category: 'paint',
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                                fallback={
                                  <span
                                    className="h-8 w-8 rounded-full border border-black/20"
                                    style={{ backgroundColor: opt.preview }}
                                  />
                                }
                              />
                            </div>
                            <div className="flex w-full items-center justify-center gap-1 px-0.5">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                style={{ backgroundColor: opt.preview }}
                              />
                              <span className="truncate text-[10px] font-bold">{opt.label}</span>
                            </div>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 font-bold text-[#5E4730]">Mặt sàn nhà</div>
                    <div className="grid grid-cols-2 gap-2">
                      {FLOOR_OPTIONS.map((opt) => {
                        const active = houseState.floor === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              if (screen !== 'house') onChangeScreen('house');
                              onChangeFloor(opt.id);
                            }}
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center font-semibold transition-colors ${
                              active
                                ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82]'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'furniture',
                                  furnitureKind: `paint-floor-${opt.id}` as FurnitureKind,
                                  color: opt.preview,
                                  category: 'paint',
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                                fallback={
                                  <span
                                    className="h-8 w-8 rounded-full border border-black/20"
                                    style={{ backgroundColor: opt.preview }}
                                  />
                                }
                              />
                            </div>
                            <div className="flex w-full items-center justify-center gap-1 px-0.5">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                                style={{ backgroundColor: opt.preview }}
                              />
                              <span className="truncate text-[10px] font-bold">{opt.label}</span>
                            </div>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* WARDROBE APP (Bag / Character Customization, Mascot & Hand Items) */}
              {phoneApp === 'wardrobe' && (
                <div className="space-y-3">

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

                  {/* Wardrobe Sub-Tabs: balanced 4x2 grid (Set = outfit bundles, Mascots inside Set, dresses inside Quần/Váy) */}
                  <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                    {(
                      [
                        { id: 'preset', label: 'Set', Icon: LayoutGrid, activeBg: 'bg-[#7A4B9E]' },
                        { id: 'top', label: 'Áo', Icon: Shirt, activeBg: 'bg-[#4B3723]' },
                        { id: 'bottom', label: 'Quần/Váy', Icon: Layers, activeBg: 'bg-[#4B3723]' },
                        { id: 'shoe', label: 'Chân', Icon: Footprints, activeBg: 'bg-[#2996CE]' },
                        { id: 'appearance', label: 'Tóc & Mặt', Icon: User, activeBg: 'bg-[#4B3723]' },
                        { id: 'head', label: 'Đội đầu', Icon: Crown, activeBg: 'bg-[#C96B3B]' },
                        { id: 'back', label: 'Lưng', Icon: Backpack, activeBg: 'bg-[#5B6470]' },
                        { id: 'hand', label: 'Cầm tay', Icon: Hand, activeBg: 'bg-[#36A652]' },
                      ] as const
                    ).map(({ id, label, Icon, activeBg }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setWardrobeTab(id)}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[9.5px] font-extrabold leading-tight transition-colors ${
                          wardrobeTab === id
                            ? `${activeBg} text-white shadow-sm`
                            : 'text-[#5E4730] hover:bg-[#E7D8B6]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {wardrobeTab === 'appearance' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Màu tóc</div>
                        <div className="flex flex-wrap gap-1.5">
                          {MYSIM_HAIR_PALETTES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={sw.label}
                              onClick={() => onUpdateSimConfig({ hairColor: sw.hex })}
                              className={`h-6 w-6 rounded-full border-2 ${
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
                        <div className="mb-1.5 font-bold text-[#5E4730]">Kiểu tóc</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {MYSIM_HAIRSTYLE_OPTIONS.filter((opt) =>
                            isHairOwned(ownedWardrobe, opt.id)
                          ).map((opt) => {
                            const active =
                              simConfig.hairStyle === opt.id &&
                              (simConfig.mascot || 'none') === 'none';
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSimConfig({ hairStyle: opt.id, mascot: 'none' })
                                }
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1 transition-colors ${
                                  active
                                    ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'hair',
                                      hairStyle: opt.id,
                                      hairColor: simConfig.hairColor,
                                      hairTieColor: simConfig.hairTieColor,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                </div>
                                <span className="line-clamp-2 w-full px-0.5 text-center text-[9.5px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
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
                        <div className="mb-1.5 font-bold text-[#5E4730]">Biểu cảm mặt</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {MYSIM_EXPRESSION_OPTIONS.map((opt) => {
                            const active = simConfig.expression === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ expression: opt.id })}
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1 transition-colors ${
                                  active
                                    ? 'border-2 border-[#D6638E] bg-[#FCECF2] text-[#8F2851] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'expression',
                                      expression: opt.id,
                                      skinColor: simConfig.skinColor,
                                      eyeColor: simConfig.eyeColor,
                                      hairColor: simConfig.hairColor,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                </div>
                                <span className="line-clamp-2 w-full text-center text-[9.5px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D6638E] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : wardrobeTab === 'head' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="font-bold text-[#5E4730]">Mũ đội đầu</div>
                          {onOpenShoppingMall && (
                            <button
                              type="button"
                              onClick={() => onOpenShoppingMall('accessory')}
                              className="flex shrink-0 items-center gap-1 rounded-lg bg-[#2996CE] px-2 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-[#1F7FB2]"
                            >
                              <ShoppingBag className="h-3 w-3" />
                              <span>Shop phụ kiện</span>
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_HAT_OPTIONS.filter((opt) =>
                            isHatOwned(ownedWardrobe, opt.id)
                          ).map((opt) => {
                            const active =
                              (simConfig.hat || 'none') === opt.id &&
                              (simConfig.mascot || 'none') === 'none';
                            const accentBorder =
                              opt.id === 'noel-beanie' || opt.id === 'spider-cap'
                                ? 'border-[#C81E2B] bg-[#FDECEC] text-[#8E1620]'
                                : opt.id === 'chopper-hat'
                                ? 'border-[#29A8CB] bg-[#EAF8FC] text-[#14657C]'
                                : opt.id === 'straw-hat'
                                ? 'border-[#C99B1D] bg-[#FEF8E2] text-[#7D5B08]'
                                : 'border-[#C96B3B] bg-[#FDF1EA] text-[#7D3A1A]';
                            const activeBadgeBg =
                              opt.id === 'noel-beanie' || opt.id === 'spider-cap'
                                ? 'bg-[#C81E2B]'
                                : opt.id === 'chopper-hat'
                                ? 'bg-[#29A8CB]'
                                : opt.id === 'straw-hat'
                                ? 'bg-[#C99B1D]'
                                : 'bg-[#C96B3B]';
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ hat: opt.id, mascot: 'none' })}
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? `border-2 shadow-sm ${accentBorder}`
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1">
                                  {opt.id === 'none' ? (
                                    <Ban className="h-8 w-8 text-[#9F8866]" />
                                  ) : (
                                    <ItemThumbnail3D
                                      spec={{
                                        kind: 'hat',
                                        hat: opt.id,
                                        hairColor: simConfig.hairColor,
                                      }}
                                      alt={opt.label}
                                      className="h-full w-full"
                                    />
                                  )}
                                </div>
                                <span className="text-[10.5px] font-bold">{opt.label}</span>
                                {active && (
                                  <span
                                    className={`absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-white shadow-sm ${activeBadgeBg}`}
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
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
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_DECAL_OPTIONS.map((opt) => {
                            const active = simConfig.cheekDecal === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ cheekDecal: opt.id })}
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? 'border-2 border-[#C96B3B] bg-[#FDF1EA] text-[#7D3A1A] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'decal',
                                      cheekDecal: opt.id,
                                      skinColor: simConfig.skinColor,
                                      eyeColor: simConfig.eyeColor,
                                      hairColor: simConfig.hairColor,
                                      freckles: simConfig.freckles,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                </div>
                                <span className="text-[10px] font-bold">{opt.label}</span>
                                {active && (
                                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#C96B3B] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : wardrobeTab === 'preset' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-[#5E4730]">Set đã có (mặc trọn bộ hoặc tách lẻ)</div>
                        {onOpenShoppingMall && (
                          <button
                            type="button"
                            onClick={() => onOpenShoppingMall('set')}
                            className="flex shrink-0 items-center gap-1 rounded-lg bg-[#7A4B9E] px-2 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-[#663C87]"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            <span>Shopping</span>
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {MYSIM_PRESET_OUTFITS.filter(
                          (p) =>
                            isPresetOwned(ownedWardrobe, p.id) &&
                            p.patch.setOutfit !== 'fairy-dress' &&
                            p.patch.setOutfit !== 'maid-apron'
                        ).map((preset) => {
                          const pMascot = preset.patch.mascot ?? 'none';
                          const curMascot = simConfig.mascot || 'none';
                          const active =
                            pMascot !== 'none'
                              ? curMascot === pMascot
                              : curMascot === 'none' &&
                                (preset.patch.setOutfit !== undefined
                                  ? resolvedOutfitParts.setOutfit === preset.patch.setOutfit
                                  : true) &&
                                (preset.patch.top === undefined ||
                                  resolvedOutfitParts.top === preset.patch.top) &&
                                (preset.patch.bottom === undefined ||
                                  resolvedOutfitParts.bottom === preset.patch.bottom) &&
                                (preset.patch.shoeStyle === undefined ||
                                  resolvedOutfitParts.shoeStyle === preset.patch.shoeStyle) &&
                                (preset.patch.hairStyle === undefined ||
                                  simConfig.hairStyle === preset.patch.hairStyle) &&
                                (preset.patch.backItem === undefined ||
                                  (simConfig.backItem || 'none') === preset.patch.backItem);
                          const tagTone =
                            preset.tag === 'Mới'
                              ? 'bg-[#4E7A56] text-white'
                              : preset.tag === 'Đông'
                              ? 'bg-[#0E4337] text-[#F7E8C6]'
                              : preset.tag === 'Hogwarts'
                              ? 'bg-[#3D2E5E] text-[#FBE8A6]'
                              : preset.tag === 'Mascot'
                              ? 'bg-[#EA9A3E] text-white'
                              : 'bg-[#4B3723] text-[#FAF3E4]';
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => onUpdateSimConfig(preset.patch)}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                active
                                  ? 'border-2 border-[#7A4B9E] bg-[#F5EEFB] text-[#4C2869] shadow-sm'
                                  : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                <ItemThumbnail3D
                                  spec={{
                                    kind: 'preset',
                                    id: preset.id,
                                    patch: preset.patch,
                                    bodyType: simConfig.bodyType,
                                    skinColor: simConfig.skinColor,
                                    eyeColor: simConfig.eyeColor,
                                    hairColor: simConfig.hairColor,
                                    hairStyle: simConfig.hairStyle,
                                    hideHair: preset.id === 'sport-06',
                                  }}
                                  alt={preset.label}
                                  className="h-full w-full"
                                />
                                <div className="absolute bottom-1 left-1 flex flex-wrap gap-0.5">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none shadow-sm ${tagTone}`}
                                  >
                                    {preset.tag === 'Mascot' ? 'Mascot liền' : preset.tag}
                                  </span>
                                  {preset.bonusLabel && (
                                    <span className="rounded bg-[#2996CE] px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none text-white shadow-sm">
                                      {preset.bonusLabel}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="line-clamp-2 w-full px-0.5 text-center text-[10px] font-bold leading-tight">
                                {preset.label}
                              </span>
                              {active && (
                                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#7A4B9E] text-white shadow-sm">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : wardrobeTab === 'top' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Áo lẻ (Hogwarts &amp; Hằng ngày)</div>
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_TOP_OPTIONS.filter((opt) =>
                            isTopOwned(ownedWardrobe, opt.id)
                          ).map((opt) => {
                            const active =
                              (simConfig.mascot || 'none') === 'none' &&
                              resolvedOutfitParts.setOutfit === 'none' &&
                              resolvedOutfitParts.top === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSimConfig({
                                    top: opt.id,
                                    setOutfit: 'none',
                                    mascot: 'none',
                                    topColor: opt.defaultTopColor,
                                  })
                                }
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'top',
                                      top: opt.id,
                                      topColor: opt.defaultTopColor,
                                      bodyType: simConfig.bodyType,
                                      bowColor: simConfig.bowColor,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                  {opt.tag && (
                                    <span
                                      className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none ${
                                        opt.tag === 'Mới'
                                          ? 'bg-[#4E7A56] text-white'
                                          : 'bg-[#3D2E5E] text-[#FBE8A6]'
                                      }`}
                                    >
                                      {opt.tag}
                                    </span>
                                  )}
                                </div>
                                <span className="line-clamp-2 w-full px-0.5 text-center text-[10px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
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
                    </div>
                  ) : wardrobeTab === 'bottom' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Quần / Váy lẻ</div>
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_BOTTOM_OPTIONS.filter((opt) =>
                            isBottomOwned(ownedWardrobe, opt.id)
                          ).map((opt) => {
                            const active =
                              (simConfig.mascot || 'none') === 'none' &&
                              resolvedOutfitParts.setOutfit === 'none' &&
                              resolvedOutfitParts.bottom === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSimConfig({
                                    bottom: opt.id,
                                    setOutfit: 'none',
                                    mascot: 'none',
                                    bottomColor: opt.defaultBottomColor,
                                  })
                                }
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'bottom',
                                      bottom: opt.id,
                                      bottomColor: opt.defaultBottomColor,
                                      bodyType: simConfig.bodyType,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                  {opt.tag && (
                                    <span
                                      className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none ${
                                        opt.tag === 'Mới'
                                          ? 'bg-[#4E7A56] text-white'
                                          : 'bg-[#3D2E5E] text-[#FBE8A6]'
                                      }`}
                                    >
                                      {opt.tag}
                                    </span>
                                  )}
                                </div>
                                <span className="line-clamp-2 w-full px-0.5 text-center text-[10px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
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
                        <div className="mb-1.5 font-bold text-[#5E4730]">Váy liền (có sẵn)</div>
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_SET_OPTIONS.map((opt) => {
                            const active =
                              (simConfig.mascot || 'none') === 'none' &&
                              resolvedOutfitParts.setOutfit === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSimConfig({
                                    setOutfit: opt.id,
                                    mascot: 'none',
                                    topColor: opt.defaultTopColor,
                                    bottomColor: opt.defaultBottomColor,
                                    shoeStyle: opt.defaultShoeStyle,
                                  })
                                }
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? 'border-2 border-[#D6638E] bg-[#FCECF2] text-[#8F2851] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'set',
                                      setOutfit: opt.id,
                                      shoeStyle: opt.defaultShoeStyle,
                                      bodyType: simConfig.bodyType,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                </div>
                                <span className="line-clamp-2 w-full px-0.5 text-center text-[10px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#D6638E] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : wardrobeTab === 'shoe' ? (
                    <div className="space-y-3.5">
                      <div>
                        <div className="mb-1.5 font-bold text-[#5E4730]">Kiểu tất</div>
                        <div className="flex flex-wrap gap-1.5">
                          {MYSIM_SOCK_OPTIONS.map((sk) => {
                            const active = (simConfig.sockStyle || 'auto') === sk.id;
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() => onUpdateSimConfig({ sockStyle: sk.id })}
                                className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                                  active
                                    ? 'bg-[#2996CE] text-white shadow-sm'
                                    : 'bg-[#EFE3C8] text-[#5E4730] hover:bg-[#E4D3AF]'
                                }`}
                              >
                                {sk.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="font-bold text-[#5E4730]">Giày &amp; Dép</div>
                          {onOpenShoppingMall && (
                            <button
                              type="button"
                              onClick={() => onOpenShoppingMall('accessory')}
                              className="flex shrink-0 items-center gap-1 rounded-lg bg-[#2996CE] px-2 py-1 text-[10px] font-extrabold text-white shadow-sm hover:bg-[#1F7FB2]"
                            >
                              <ShoppingBag className="h-3 w-3" />
                              <span>Shop phụ kiện</span>
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {MYSIM_SHOE_OPTIONS.filter((opt) =>
                            isShoeOwned(ownedWardrobe, opt.id)
                          ).map((opt) => {
                            const active =
                              (simConfig.mascot || 'none') === 'none' &&
                              resolvedOutfitParts.shoeStyle === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSimConfig({
                                    shoeStyle: opt.id,
                                    shoeColor: opt.defaultColor,
                                    mascot: 'none',
                                  })
                                }
                                className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                  active
                                    ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                    : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                                }`}
                              >
                                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                  <ItemThumbnail3D
                                    spec={{
                                      kind: 'shoe',
                                      shoeStyle: opt.id,
                                      sockStyle: simConfig.sockStyle || 'auto',
                                      skinColor: simConfig.skinColor,
                                    }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                  />
                                </div>
                                <span className="line-clamp-2 w-full px-0.5 text-center text-[10px] font-bold leading-tight">
                                  {opt.label}
                                </span>
                                {active && (
                                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                    <Check className="h-2.5 w-2.5" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : wardrobeTab === 'back' ? (
                    <div className="space-y-3">
                      <div className="font-bold text-[#5E4730]">Phụ kiện Lưng</div>
                      <div className="grid grid-cols-2 gap-2">
                        {MYSIM_BACK_ITEM_OPTIONS.filter((opt) =>
                          isBackItemOwned(ownedWardrobe, opt.id)
                        ).map((opt) => {
                          const active = (simConfig.backItem || 'none') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateSimConfig({ backItem: opt.id })}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                active
                                  ? 'border-2 border-[#5B6470] bg-[#EEF1F5] text-[#2F3640] shadow-sm'
                                  : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1.5">
                                {opt.id === 'none' ? (
                                  <Ban className="h-8 w-8 text-[#9F8866]" />
                                ) : (
                                  <ItemThumbnail3D
                                    spec={{ kind: 'backItem', backItem: opt.id }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                    eager
                                  />
                                )}
                                {opt.tag && (
                                  <span
                                    className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none ${
                                      opt.tag === 'Mới'
                                        ? 'bg-[#4E7A56] text-white'
                                        : 'bg-[#3D2E5E] text-[#FBE8A6]'
                                    }`}
                                  >
                                    {opt.tag}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] font-bold">{opt.label}</span>
                              {active && (
                                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#5B6470] text-white shadow-sm">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="font-bold text-[#5E4730]">Phụ kiện Cầm Tay</div>
                      <div className="grid grid-cols-2 gap-2">
                        {MYSIM_HAND_ITEM_OPTIONS.map((opt) => {
                          const active = (simConfig.handItem || 'none') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateSimConfig({ handItem: opt.id })}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                active
                                  ? 'border-2 border-[#36A652] bg-[#E8F7EC] text-[#1D6B31] shadow-sm'
                                  : 'border-[#E2D3B5] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-1.5">
                                {opt.id === 'none' ? (
                                  <Ban className="h-8 w-8 text-[#9F8866]" />
                                ) : (
                                  <ItemThumbnail3D
                                    spec={{ kind: 'handItem', handItem: opt.id }}
                                    alt={opt.label}
                                    className="h-full w-full"
                                    eager
                                  />
                                )}
                              </div>
                              <span className="text-[10.5px] font-bold">{opt.label}</span>
                              {active && (
                                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#36A652] text-white shadow-sm">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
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

              {/* SIMS NEEDS APP */}
              {phoneApp === 'needs' && (
                <div className="space-y-3">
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
                          { label: 'Tinh thần', value: activeNeeds.social },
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
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-[#DFCFAF] bg-white px-2.5 py-2 font-bold text-[#43311F] hover:bg-[#EFE3C8]"
                    >
                      <BedDouble className="h-4 w-4 text-[#5D768E]" />
                      <span>Đi ngủ nghỉ</span>
                    </button>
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

                  <div className="rounded-xl border border-[#DFCFAF] bg-white p-2.5">
                    <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#4B3723]">
                      <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" />
                      <span>Chất lượng đồ họa</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#F5EFE2] p-1">
                      {(
                        [
                          { id: 'low', label: 'Mượt' },
                          { id: 'auto', label: 'Tự động' },
                          { id: 'high', label: 'Đẹp' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeQualityPref?.(opt.id)}
                          className={`rounded-md py-1.5 text-[11px] font-extrabold transition ${
                            qualityPref === opt.id
                              ? 'bg-[#2563EB] text-white shadow-sm'
                              : 'text-[#5C4936] hover:bg-white/70'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#DFCFAF] bg-white p-2.5">
                    <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-[#4B3723]">
                      <Gift className="h-4 w-4 text-[#E11D48]" />
                      <span>Mã quà tặng</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={giftCodeInput}
                        onChange={(e) => {
                          setGiftCodeInput(e.target.value);
                          if (giftCodeMsg) setGiftCodeMsg(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRedeemGiftCode();
                        }}
                        placeholder="Nhập mã..."
                        className="min-w-0 flex-1 rounded-lg border border-[#DFCFAF] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-bold text-[#4B3723] outline-none placeholder:text-[#A89882] focus:border-[#E11D48]"
                      />
                      <button
                        type="button"
                        onClick={handleRedeemGiftCode}
                        className="shrink-0 rounded-lg bg-[#E11D48] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#BE123C]"
                      >
                        Nhận
                      </button>
                    </div>
                    {giftCodeMsg && (
                      <div
                        className={`mt-1.5 text-[11px] font-bold ${
                          giftCodeMsg.ok ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {giftCodeMsg.text}
                      </div>
                    )}
                  </div>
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

      {/* Full-Screen Furniture Shop Modal (Tất cả / Sàn / Tường / Lặt vặt / Sơn — NO P1-P5 filter) */}
      {shopFullOpen && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col bg-[#FAF3E4] text-[#43311F]">
          {/* Header Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2D3B5] bg-[#F2E7D2] px-3 py-1.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EC6D92] text-white shadow-sm">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 items-baseline gap-2">
                <h1 className="truncate text-sm font-extrabold leading-tight sm:text-base">
                  Shop Nội Thất
                </h1>
                <p className="hidden truncate text-[10px] font-semibold text-[#7A5E42] sm:inline">
                  Nội thất, trang trí &amp; sơn tường/sàn
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-2.5 rounded-lg border border-[#DFCFAF] bg-white px-2.5 py-1 shadow-sm">
                <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#43311F]">
                  <Coins className="h-3.5 w-3.5 text-[#E39B1D]" />
                  <span className="tabular-nums">{coins}</span>
                </span>
                <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#236D94]">
                  <Gem className="h-3.5 w-3.5 text-[#37B2EC]" />
                  <span className="tabular-nums">{gems}</span>
                </span>
              </div>

              <button
                type="button"
                aria-label="Đóng Shop nội thất"
                onClick={() => setShopFullOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#43311F] shadow-sm hover:bg-[#EFE1C4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 4 Category Tabs: Tất cả | Sàn | Tường | Lặt vặt */}
          <div className="shrink-0 border-b border-[#E5D7BE] bg-[#F7EFE0] px-3 py-1.5 sm:px-5">
            <div className="mx-auto grid max-w-md grid-cols-4 gap-1 rounded-xl bg-[#EAE0C8] p-0.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'furniture', label: 'Sàn' },
                  { id: 'wall', label: 'Tường' },
                  { id: 'decor', label: 'Lặt vặt' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShopTypeFilter(t.id)}
                  className={`rounded-lg py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                    shopTypeFilter === t.id
                      ? 'bg-[#EC6D92] text-white shadow-sm'
                      : 'text-[#5E4730] hover:bg-white/70'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Full-Screen Item Grid (6 items/row even on split preview) */}
          <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
            <div className="mx-auto grid w-full max-w-[1440px] grid-cols-3 gap-1.5 min-[560px]:grid-cols-6 sm:gap-2">
              {shopItems.map((item) => {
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
                          {item.category === 'paint'
                            ? item.paintTarget?.kind === 'wallpaper'
                              ? 'Sơn tường'
                              : 'Sơn sàn'
                            : item.category === 'wall'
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
                      onClick={() => {
                        if (onBuyAndPlace(item.kind)) {
                          if (screen !== 'house') onChangeScreen('house');
                          onChangeMode('build');
                          setShopFullOpen(false);
                        }
                      }}
                      className={`flex items-center justify-center gap-0.5 rounded-md py-1 text-[10px] font-extrabold transition-colors ${
                        canAfford
                          ? 'bg-[#EC6D92] text-white hover:bg-[#D9597F] active:scale-95'
                          : 'bg-[#EAE2D3] text-[#9A8B77]'
                      }`}
                    >
                      <Coins className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{canAfford ? `${item.price}` : `${item.price}`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Furniture Bag Modal (exact same 6-column layout & compact header as Shop!) */}
      {bagFullOpen && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col bg-[#FAF3E4] text-[#43311F]">
          {/* Header Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2D3B5] bg-[#F2E7D2] px-3 py-1.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4B3723] text-white shadow-sm">
                <Package className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 items-baseline gap-2">
                <h1 className="truncate text-sm font-extrabold leading-tight sm:text-base">
                  Túi Nội Thất
                </h1>
                <p className="hidden truncate text-[10px] font-semibold text-[#7A5E42] sm:inline">
                  Đồ đã mua &amp; đã cất ({ownedAllItems.length} loại)
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setBagFullOpen(false);
                  setShopFullOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-[#EC6D92] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#D9597F]"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBagFullOpen(false);
                  setFurnitureTab('edit');
                  setFurnitureOpen(true);
                  onChangeMode('build');
                }}
                className="flex items-center gap-1 rounded-lg bg-[#2996CE] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#1F83B8]"
              >
                <Move className="h-3.5 w-3.5" />
                <span>Sửa nhà</span>
              </button>

              <button
                type="button"
                aria-label="Đóng Túi nội thất"
                onClick={() => setBagFullOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#43311F] shadow-sm hover:bg-[#EFE1C4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 4 Category Tabs: Tất cả | Sàn | Tường | Lặt vặt */}
          <div className="shrink-0 border-b border-[#E5D7BE] bg-[#F7EFE0] px-3 py-1.5 sm:px-5">
            <div className="mx-auto grid max-w-md grid-cols-4 gap-1 rounded-xl bg-[#EAE0C8] p-0.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'furniture', label: 'Sàn' },
                  { id: 'wall', label: 'Tường' },
                  { id: 'decor', label: 'Lặt vặt' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBagTypeFilter(t.id)}
                  className={`rounded-lg py-1 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                    bagTypeFilter === t.id
                      ? 'bg-[#4B3723] text-white shadow-sm'
                      : 'text-[#5E4730] hover:bg-white/70'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Full-Screen Item Grid (identical 6 items/row layout to Shop!) */}
          <div className="chat-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
            {bagItems.length === 0 ? (
              <div className="mx-auto mt-10 flex max-w-sm flex-col items-center gap-3 rounded-2xl border border-dashed border-[#CDB892] bg-white/85 p-6 text-center shadow-sm">
                <Package className="h-8 w-8 text-[#9C8261]" />
                <div className="text-xs font-bold text-[#6E5338]">
                  Túi đang trống ở mục này. Hãy vào Shop mua đồ bằng Xu hoặc cất bớt đồ từ phòng nhé!
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBagFullOpen(false);
                    setShopFullOpen(true);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#EC6D92] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#D9597F]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Mở Shop Nội Thất</span>
                </button>
              </div>
            ) : (
              <div className="mx-auto grid w-full max-w-[1440px] grid-cols-3 gap-1.5 min-[560px]:grid-cols-6 sm:gap-2">
                {bagItems.map((item) => {
                  const ownedCount = ownedFurniture[item.kind] ?? 0;
                  return (
                    <div
                      key={item.kind}
                      className="flex min-w-0 flex-col justify-between gap-1 rounded-lg border border-[#54B16B]/70 bg-white p-1.5 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="relative aspect-square w-full overflow-hidden rounded-md bg-gradient-to-b from-[#FAF4E8] to-[#EFE3CC] p-0.5">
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
                          <span className="absolute top-1 right-1 rounded bg-[#2E8F46] px-1 py-0.5 text-[9px] font-extrabold leading-none text-white shadow-sm">
                            x{ownedCount}
                          </span>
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
                          {item.supportZones.length > 0 && (
                            <span className="rounded bg-[#F5ECD9] px-1 py-0.5 text-[#7A5E3B]">
                              Xếp đồ
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (screen !== 'house') onChangeScreen('house');
                          onChangeMode('build');
                          onStartPlaceNew(item.kind);
                          setBagFullOpen(false);
                        }}
                        className="flex items-center justify-center gap-0.5 rounded-md bg-[#2E8F46] py-1 text-[10px] font-extrabold text-white transition-colors hover:bg-[#247738] active:scale-95"
                      >
                        <span>Đặt</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
