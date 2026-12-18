import { DEFAULT_MYSIM_BOY, DEFAULT_MYSIM_GIRL, MySimConfig } from './mysims';
import { FurnitureKind, HouseRoomId } from './mysimsHouse';

export type SimPersonality = 'warm' | 'funny' | 'caring' | 'artistic' | 'active';
export type PetSpecies = 'cat' | 'dog';
export type ControlledSim = 'player' | 'partner';
export type CompanionMode = 'free' | 'together';

export interface SimPersonalityOption {
  id: SimPersonality;
  label: string;
  desc: string;
}

export const SIM_PERSONALITY_OPTIONS: SimPersonalityOption[] = [
  { id: 'warm', label: 'Ấm áp', desc: 'Hay quan tâm, thích nấu ăn và chăm sóc nhà cửa' },
  { id: 'funny', label: 'Hài hước', desc: 'Luôn pha trò, nói chuyện dí dỏm khiến bạn vui' },
  { id: 'caring', label: 'Chu đáo', desc: 'Nhớ giờ ăn ngủ, thích chăm thú cưng và lắng nghe' },
  { id: 'artistic', label: 'Nghệ sĩ', desc: 'Yêu âm nhạc, trang trí nhà và góc cà phê' },
  { id: 'active', label: 'Năng động', desc: 'Thích vận động, chơi đùa cùng mèo/cún cả ngày' },
];

export interface SimNeeds {
  hunger: number;   // No bụng (0-100)
  energy: number;   // Năng lượng (0-100)
  hygiene: number;  // Vệ sinh (0-100)
  bladder: number;  // Đi vệ sinh (0-100)
  fun: number;      // Vui vẻ (0-100)
  social: number;   // Giao tiếp (0-100)
}

export interface PuppyNeeds {
  hunger: number;   // Độ no (0-100)
  fun: number;      // Vui vẻ (0-100)
  hygiene: number;  // Sạch sẽ (0-100)
}

export interface PuppyConfig {
  species?: PetSpecies;
  name: string;
  coatColor: string;
  collarColor: string;
}

export const PUPPY_COAT_PALETTES: Array<{ id: string; label: string; hex: string }> = [
  { id: 'golden-cream', label: 'Kem Vàng', hex: '#E8B878' },
  { id: 'latte', label: 'Mướp Nâu Sữa', hex: '#C68B59' },
  { id: 'snow-puff', label: 'Trắng Bông', hex: '#F3EDE2' },
  { id: 'silver-mist', label: 'Xám Xanh Anh', hex: '#9EA8B4' },
  { id: 'corgi-fox', label: 'Cam Vàng', hex: '#DA7E44' },
  { id: 'choco', label: 'Nâu Sôcôla', hex: '#7A4E34' },
];

export const PUPPY_COLLAR_PALETTES: Array<{ id: string; label: string; hex: string }> = [
  { id: 'sky', label: 'Xanh trời', hex: '#49A6E8' },
  { id: 'rose', label: 'Hồng dâu', hex: '#E57094' },
  { id: 'mint', label: 'Xanh bạc hà', hex: '#52B888' },
  { id: 'amber', label: 'Vàng nắng', hex: '#E9B13D' },
];

export interface CookingRecipe {
  id: string;
  name: string;
  minLevel: number;
  cost: number;
  durationSec: number;
  hungerRestore: number;
  funRestore: number;
  xpReward: number;
  coinBonus: number;
  servedKind: FurnitureKind;
  servedColor: string;
  accentColor: string;
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'fried-eggs',
    name: 'Bánh mì trứng ốp la',
    minLevel: 1,
    cost: 0,
    durationSec: 4,
    hungerRestore: 34,
    funRestore: 8,
    xpReward: 20,
    coinBonus: 18,
    servedKind: 'dinner-plates',
    servedColor: '#6EB5CE',
    accentColor: '#F3B842',
  },
  {
    id: 'tomato-pasta',
    name: 'Mì Ý sốt cà chua',
    minLevel: 1,
    cost: 12,
    durationSec: 5,
    hungerRestore: 44,
    funRestore: 12,
    xpReward: 28,
    coinBonus: 26,
    servedKind: 'dinner-plates',
    servedColor: '#E88DA4',
    accentColor: '#DF5B4E',
  },
  {
    id: 'pumpkin-soup',
    name: 'Súp bí đỏ kem ấm',
    minLevel: 2,
    cost: 18,
    durationSec: 5.5,
    hungerRestore: 52,
    funRestore: 15,
    xpReward: 34,
    coinBonus: 34,
    servedKind: 'soup-pot',
    servedColor: '#E86E5C',
    accentColor: '#F29A3E',
  },
  {
    id: 'seafood-fried-rice',
    name: 'Cơm chiên hải sản',
    minLevel: 2,
    cost: 24,
    durationSec: 6,
    hungerRestore: 60,
    funRestore: 16,
    xpReward: 40,
    coinBonus: 42,
    servedKind: 'dinner-plates',
    servedColor: '#86C296',
    accentColor: '#F0AF52',
  },
  {
    id: 'banana-honey-cake',
    name: 'Bánh chuối nướng mật ong',
    minLevel: 3,
    cost: 28,
    durationSec: 6,
    hungerRestore: 48,
    funRestore: 28,
    xpReward: 45,
    coinBonus: 50,
    servedKind: 'banana-cake',
    servedColor: '#ECC740',
    accentColor: '#ECC740',
  },
  {
    id: 'garlic-butter-steak',
    name: 'Bít tết bơ tỏi đặc biệt',
    minLevel: 4,
    cost: 40,
    durationSec: 7,
    hungerRestore: 80,
    funRestore: 26,
    xpReward: 60,
    coinBonus: 68,
    servedKind: 'dinner-plates',
    servedColor: '#F0C76B',
    accentColor: '#9C4B38',
  },
];

export type SocialActionId =
  | 'chat'
  | 'compliment'
  | 'joke'
  | 'hold-hands'
  | 'hug'
  | 'sofa-lean'
  | 'kiss'
  | 'slow-dance'
  | 'whisper'
  | 'cook-together'
  | 'pet-puppy-together';

export interface SocialActionDef {
  id: SocialActionId;
  label: string;
  minAffection: number;
  affectionGain: number;
  socialGain: number;
  funGain: number;
}

export const SOCIAL_ACTIONS: SocialActionDef[] = [
  {
    id: 'hold-hands',
    label: 'Nắm tay',
    minAffection: 0,
    affectionGain: 7,
    socialGain: 18,
    funGain: 12,
  },
  {
    id: 'hug',
    label: 'Ôm thật chặt',
    minAffection: 0,
    affectionGain: 10,
    socialGain: 24,
    funGain: 14,
  },
  {
    id: 'kiss',
    label: 'Hôn ngọt ngào',
    minAffection: 0,
    affectionGain: 13,
    socialGain: 28,
    funGain: 18,
  },
  {
    id: 'sofa-lean',
    label: 'Tựa vai sofa',
    minAffection: 0,
    affectionGain: 11,
    socialGain: 24,
    funGain: 18,
  },
  {
    id: 'slow-dance',
    label: 'Khiêu vũ chậm',
    minAffection: 0,
    affectionGain: 12,
    socialGain: 26,
    funGain: 22,
  },
  {
    id: 'whisper',
    label: 'Thì thầm lời yêu',
    minAffection: 0,
    affectionGain: 9,
    socialGain: 22,
    funGain: 12,
  },
  {
    id: 'compliment',
    label: 'Khen người yêu',
    minAffection: 0,
    affectionGain: 7,
    socialGain: 16,
    funGain: 10,
  },
  {
    id: 'chat',
    label: 'Tâm sự sâu lắng',
    minAffection: 0,
    affectionGain: 6,
    socialGain: 20,
    funGain: 8,
  },
  {
    id: 'joke',
    label: 'Trêu đùa ngọt',
    minAffection: 0,
    affectionGain: 6,
    socialGain: 16,
    funGain: 18,
  },
  {
    id: 'pet-puppy-together',
    label: 'Cùng chăm bé',
    minAffection: 0,
    affectionGain: 8,
    socialGain: 20,
    funGain: 22,
  },
  {
    id: 'cook-together',
    label: 'Nấu bữa đôi',
    minAffection: 0,
    affectionGain: 9,
    socialGain: 22,
    funGain: 14,
  },
];

export type PuppyActionId = 'pet' | 'feed' | 'play' | 'bath' | 'sit-beside';

export interface ChatMessage {
  id: string;
  sender: 'player' | 'partner' | 'system';
  text: string;
  timestamp: string;
}

export interface StoryMemory {
  activeArcId: string | null;
  arcStep: number;
  completedArcIds: string[];
  recentReplyIds: string[];
  lastCookedDish: string | null;
  favoriteTopic: string | null;
  preferenceTags: string[];
  promisedPlan: string | null;
  turnsCount: number;
}

export const DEFAULT_STORY_MEMORY: StoryMemory = {
  activeArcId: null,
  arcStep: 0,
  completedArcIds: [],
  recentReplyIds: [],
  lastCookedDish: null,
  favoriteTopic: null,
  preferenceTags: [],
  promisedPlan: null,
  turnsCount: 0,
};

export interface SimRoomsMap {
  player: HouseRoomId;
  partner: HouseRoomId;
  pet: HouseRoomId;
}

export interface HouseholdState {
  initialized: boolean;
  player: MySimConfig;
  playerPersonality: SimPersonality;
  partner: MySimConfig;
  partnerPersonality: SimPersonality;
  puppy: PuppyConfig;
  playerNeeds: SimNeeds;
  partnerNeeds: SimNeeds;
  puppyNeeds: PuppyNeeds;
  controlledSim: ControlledSim;
  companionMode: CompanionMode;
  partnerRoom: HouseRoomId;
  simRooms: SimRoomsMap;
  partnerActivityLabel: string;
  playerActivityLabel: string;
  petActivityLabel: string;
  affection: number; // 0-100 relationship bond
  cookingLevel: number;
  cookingXp: number;
  cookedMealsCount: number;
  dayCount: number;
  gameMinutes: number; // 0..1439 (starts 08:30 = 510)
  soundOn: boolean;
  storyMemory: StoryMemory;
}

export type SimBubbleIconId =
  | 'heart'
  | 'double-heart'
  | 'chat'
  | 'smile'
  | 'laugh'
  | 'music'
  | 'coffee'
  | 'food'
  | 'cook'
  | 'pet'
  | 'sleep'
  | 'bath'
  | 'sparkles'
  | 'star'
  | 'dance'
  | 'tv';

export interface ActiveCookingJob {
  recipeId: string;
  forBoth: boolean;
  serveOnTable: boolean;
  startedAt: number;
  durationMs: number;
}

export interface SpeechBubbleState {
  playerIcon: SimBubbleIconId | null;
  playerUntil: number;
  partnerIcon: SimBubbleIconId | null;
  partnerUntil: number;
  puppyIcon: SimBubbleIconId | null;
  puppyUntil: number;
}

export const DEFAULT_SIM_NEEDS: SimNeeds = {
  hunger: 82,
  energy: 88,
  hygiene: 86,
  bladder: 85,
  fun: 80,
  social: 76,
};

export const DEFAULT_PUPPY_NEEDS: PuppyNeeds = {
  hunger: 82,
  fun: 84,
  hygiene: 86,
};

export const DEFAULT_HOUSEHOLD_STATE: HouseholdState = {
  initialized: false,
  player: {
    ...DEFAULT_MYSIM_GIRL,
    displayName: 'An',
  },
  playerPersonality: 'warm',
  partner: {
    ...DEFAULT_MYSIM_BOY,
    displayName: 'Minh',
  },
  partnerPersonality: 'caring',
  puppy: {
    species: 'cat',
    name: 'Mochi',
    coatColor: '#E8B878',
    collarColor: '#49A6E8',
  },
  playerNeeds: { ...DEFAULT_SIM_NEEDS },
  partnerNeeds: { ...DEFAULT_SIM_NEEDS },
  puppyNeeds: { ...DEFAULT_PUPPY_NEEDS },
  controlledSim: 'player',
  companionMode: 'free',
  partnerRoom: 'dining',
  simRooms: {
    player: 'living',
    partner: 'dining',
    pet: 'living',
  },
  partnerActivityLabel: 'đang pha trà buổi sáng trong bếp',
  playerActivityLabel: 'đang thư giãn ở phòng khách',
  petActivityLabel: 'đang nằm cuộn tròn trên thảm',
  affection: 72,
  cookingLevel: 1,
  cookingXp: 0,
  cookedMealsCount: 0,
  dayCount: 1,
  gameMinutes: 8 * 60 + 30,
  soundOn: true,
  storyMemory: { ...DEFAULT_STORY_MEMORY },
};

export function createPresetSim(
  slot: 'girl-slot' | 'boy-slot',
  body: 'boy' | 'girl',
  customName?: string
): MySimConfig {
  if (body === 'boy') {
    return {
      ...DEFAULT_MYSIM_BOY,
      id: slot,
      bodyType: 'boy',
      displayName: customName || (slot === 'girl-slot' ? 'Minh' : 'Khải'),
      hairStyle: slot === 'girl-slot' ? 'side-part' : 'spiky',
      hairColor: slot === 'girl-slot' ? '#382B22' : '#5D482A',
      outfit: slot === 'girl-slot' ? 'cafe-vest' : 'street-jacket',
      topColor: slot === 'girl-slot' ? '#F3EEE1' : '#63B8E8',
      bottomColor: slot === 'girl-slot' ? '#B4956B' : '#424856',
      shoeColor: slot === 'girl-slot' ? '#5E4233' : '#29A6DF',
    };
  }
  return {
    ...DEFAULT_MYSIM_GIRL,
    id: slot,
    bodyType: 'girl',
    displayName: customName || (slot === 'girl-slot' ? 'Linh' : 'Vy'),
    hairStyle: slot === 'girl-slot' ? 'pigtails' : 'bob',
    hairColor: slot === 'girl-slot' ? '#5D482A' : '#8F4423',
    outfit: slot === 'girl-slot' ? 'preppy-bow' : 'hoodie-jeans',
    topColor: slot === 'girl-slot' ? '#EAD784' : '#ED9DB8',
    bottomColor: slot === 'girl-slot' ? '#DE7C9D' : '#4970A8',
  };
}

export function getPetSpecies(pet: PuppyConfig): PetSpecies {
  return pet.species === 'dog' ? 'dog' : 'cat';
}

export function getPetNoun(pet: PuppyConfig): string {
  return getPetSpecies(pet) === 'cat' ? 'mèo' : 'cún';
}

export function getPetSound(pet: PuppyConfig): string {
  return getPetSpecies(pet) === 'cat' ? 'Meo meo!' : 'Gâu gâu!';
}

export function getRelationshipStage(affection: number): string {
  if (affection >= 90) return 'Tri kỷ trọn đời';
  if (affection >= 75) return 'Yêu thương say đắm';
  if (affection >= 55) return 'Người yêu ngọt ngào';
  return 'Đôi tình nhân mới';
}

export function formatGameClock(gameMinutes: number): { timeText: string; periodLabel: string } {
  const mins = Math.floor(gameMinutes) % 1440;
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const timeText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  let periodLabel = 'Sáng';
  if (hh >= 11 && hh < 14) periodLabel = 'Trưa';
  else if (hh >= 14 && hh < 18) periodLabel = 'Chiều';
  else if (hh >= 18 && hh < 22) periodLabel = 'Tối';
  else if (hh >= 22 || hh < 5) periodLabel = 'Đêm';
  return { timeText, periodLabel };
}

export function getRoomVietnameseName(roomId: HouseRoomId): string {
  switch (roomId) {
    case 'living':
      return 'phòng khách';
    case 'bedroom':
      return 'phòng ngủ';
    case 'dining':
      return 'bếp';
    case 'bathroom':
      return 'phòng tắm';
    case 'studio':
      return 'phòng giải trí';
  }
}

export function getOverallMoodLabel(needs: SimNeeds): { label: string; tone: 'great' | 'good' | 'warn' | 'low' } {
  const avg = (needs.hunger + needs.energy + needs.hygiene + needs.bladder + needs.fun + needs.social) / 6;
  const minVal = Math.min(needs.hunger, needs.energy, needs.hygiene, needs.bladder, needs.fun, needs.social);
  if (minVal < 22) {
    if (needs.hunger < 22) return { label: 'Đang đói bụng', tone: 'low' };
    if (needs.energy < 22) return { label: 'Rất buồn ngủ', tone: 'low' };
    if (needs.bladder < 22) return { label: 'Cần đi WC', tone: 'low' };
    if (needs.hygiene < 22) return { label: 'Cần tắm rửa', tone: 'low' };
    if (needs.fun < 22) return { label: 'Hơi chán', tone: 'warn' };
    return { label: 'Muốn trò chuyện', tone: 'warn' };
  }
  if (avg >= 76) return { label: 'Rất hạnh phúc', tone: 'great' };
  if (avg >= 54) return { label: 'Thoải mái', tone: 'good' };
  return { label: 'Hơi mệt nhẹ', tone: 'warn' };
}
