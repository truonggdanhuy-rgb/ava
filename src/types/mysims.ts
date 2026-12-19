export type MySimBodyType = 'girl' | 'boy';
export type MySimHairStyle =
  | 'pigtails'
  | 'spiky'
  | 'union-spiky'
  | 'spiky-star'
  | 'emo-spiky'
  | 'side-part'
  | 'blunt-bob'
  | 'bob'
  | 'long-part'
  | 'ponytail'
  | 'afro'
  | 'space-buns'
  | 'hime-cut'
  | 'curly-wolf'
  | 'sasuke'
  | 'spiky-cool'
  | 'zigzag-crop'
  | 'flower-puffs'
  | 'fluffy-wave'
  | 'shaggy-anime'
  | 'curly-afro';
export type MySimHat = 'none' | 'noel-beanie';
export type MySimOutfit =
  | 'preppy-bow'
  | 'hoodie-jeans'
  | 'skater-shorts'
  | 'cafe-vest'
  | 'sporty-tee'
  | 'street-jacket'
  | 'union-jack';
export type MySimMascot = 'none' | 'puppy-overalls';
export type MySimHandItem =
  | 'none'
  | 'watering-can'
  | 'bouquet'
  | 'coffee-cup'
  | 'ice-cream'
  | 'star-wand';
export type MySimCheekDecal = 'lightning' | 'star' | 'heart' | 'none';
export type MySimExpression = 'happy' | 'smirk' | 'wink' | 'cool' | 'surprised';
export type MySimAction = 'idle' | 'wave' | 'cheer' | 'walk' | 'sit';
export type MySimCameraView = 'full' | 'face' | 'back';

export interface MySimConfig {
  id: 'girl-slot' | 'boy-slot';
  displayName: string;
  bodyType: MySimBodyType;
  skinColor: string;
  hairStyle: MySimHairStyle;
  hairColor: string;
  hairTieColor: string;
  eyeColor: string;
  freckles: boolean;
  cheekDecal: MySimCheekDecal;
  expression: MySimExpression;
  outfit: MySimOutfit;
  hat?: MySimHat;
  mascot?: MySimMascot;
  handItem?: MySimHandItem;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  bowColor: string;
}

export interface MySimColorSwatch {
  id: string;
  label: string;
  hex: string;
}

export const MYSIM_SKIN_PALETTES: MySimColorSwatch[] = [
  { id: 'warm-tan', label: 'Nâu mật ong', hex: '#C68964' },
  { id: 'peach', label: 'Đào sáng', hex: '#F2C5A5' },
  { id: 'ivory', label: 'Trắng sứ', hex: '#F9DFCD' },
  { id: 'caramel', label: 'Caramel', hex: '#A56A46' },
];

export const MYSIM_HAIR_PALETTES: MySimColorSwatch[] = [
  { id: 'obsidian', label: 'Đen tuyền', hex: '#232632' },
  { id: 'burgundy', label: 'Nâu đỏ rượu', hex: '#6E261B' },
  { id: 'chestnut', label: 'Nâu hạt dẻ', hex: '#5D482A' },
  { id: 'espresso', label: 'Nâu sậm', hex: '#382B22' },
  { id: 'honey-blonde', label: 'Vàng nắng', hex: '#E0BA45' },
  { id: 'auburn', label: 'Nâu đồng', hex: '#8F4423' },
  { id: 'cobalt', label: 'Xanh dương', hex: '#2894D8' },
  { id: 'lavender', label: 'Tím mộng', hex: '#B56BE0' },
  { id: 'mint', label: 'Xanh lá', hex: '#3FA85B' },
  { id: 'strawberry', label: 'Hồng dâu', hex: '#D86A84' },
];

export const MYSIM_EYE_PALETTES: MySimColorSwatch[] = [
  { id: 'leaf-green', label: 'Xanh lá', hex: '#4B9E24' },
  { id: 'sky-blue', label: 'Xanh trời', hex: '#2F83D6' },
  { id: 'amber-brown', label: 'Nâu hổ phách', hex: '#7A4924' },
  { id: 'violet', label: 'Tím nho', hex: '#7B4EC4' },
  { id: 'charcoal', label: 'Xám đen', hex: '#3D3E47' },
];

export const MYSIM_TOP_PALETTES: MySimColorSwatch[] = [
  { id: 'butter-yellow', label: 'Vàng bơ', hex: '#EAD784' },
  { id: 'sakura-pink', label: 'Hồng phấn', hex: '#ED9DB8' },
  { id: 'sky-cyan', label: 'Xanh da trời', hex: '#63B8E8' },
  { id: 'mint-tea', label: 'Xanh cốm', hex: '#88C98E' },
  { id: 'crimson', label: 'Đỏ dâu', hex: '#D8525E' },
  { id: 'cream', label: 'Trắng kem', hex: '#F3EEE1' },
  { id: 'navy-british', label: 'Xanh navy Anh', hex: '#223B61' },
];

export const MYSIM_BOTTOM_PALETTES: MySimColorSwatch[] = [
  { id: 'plaid-pink', label: 'Caro hồng', hex: '#DE7C9D' },
  { id: 'denim-blue', label: 'Xanh denim', hex: '#4970A8' },
  { id: 'khaki', label: 'Nâu kaki', hex: '#B4956B' },
  { id: 'charcoal', label: 'Xám than', hex: '#424856' },
  { id: 'plaid-mint', label: 'Caro xanh', hex: '#64A88B' },
  { id: 'mod-brown', label: 'Nâu sọc kem', hex: '#6B472D' },
];

export const MYSIM_SHOE_PALETTES: MySimColorSwatch[] = [
  { id: 'mysims-cyan', label: 'Xanh ngọc', hex: '#29A6DF' },
  { id: 'cherry-red', label: 'Đỏ anh đào', hex: '#DC4C5C' },
  { id: 'sun-yellow', label: 'Vàng nắng', hex: '#E8B738' },
  { id: 'grape', label: 'Tím mộng', hex: '#8B62C9' },
  { id: 'espresso', label: 'Nâu da', hex: '#5E4233' },
  { id: 'leather-brown', label: 'Nâu bò', hex: '#8A4E22' },
];

export const MYSIM_HAIRSTYLE_OPTIONS: Array<{ id: MySimHairStyle; label: string }> = [
  { id: 'sasuke', label: 'Tóc Sasuke (Mới)' },
  { id: 'spiky-cool', label: 'Vuốt ngược cool (Mới)' },
  { id: 'zigzag-crop', label: 'Cắt răng cưa (Mới)' },
  { id: 'flower-puffs', label: 'Búi hoa hai bên (Mới)' },
  { id: 'fluffy-wave', label: 'Xoăn bồng bềnh (Mới)' },
  { id: 'shaggy-anime', label: 'Tỉa layer anime (Mới)' },
  { id: 'curly-afro', label: 'Xoăn ngắn gọn (Mới)' },
  { id: 'union-spiky', label: 'Tóc vuốt gai vàng (Mẫu Anh)' },
  { id: 'pigtails', label: 'Hai bím buộc cao' },
  { id: 'space-buns', label: 'Búi Na Tra dễ thương' },
  { id: 'hime-cut', label: 'Tóc công chúa Hime' },
  { id: 'curly-wolf', label: 'Tóc sói xoăn' },
  { id: 'spiky', label: 'Nam vuốt dựng (Mẫu 1)' },
  { id: 'spiky-star', label: 'Nam chĩa gai (Mẫu 2)' },
  { id: 'emo-spiky', label: 'Nam mái chéo gai' },
  { id: 'side-part', label: 'Nam rẽ mái gọn' },
  { id: 'blunt-bob', label: 'Bob mái bằng' },
  { id: 'bob', label: 'Bob gợn sóng' },
  { id: 'long-part', label: 'Tóc dài rẽ ngôi' },
  { id: 'ponytail', label: 'Đuôi ngựa' },
  { id: 'afro', label: 'Tóc xù Afro' },
];

export const MYSIM_HAT_OPTIONS: Array<{ id: MySimHat; label: string }> = [
  { id: 'none', label: 'Không đội mũ' },
  { id: 'noel-beanie', label: 'Mũ len Noel' },
];

export const MYSIM_OUTFIT_OPTIONS: Array<{ id: MySimOutfit; label: string }> = [
  { id: 'union-jack', label: 'Áo cờ Anh + Vòng cổ + Quần nâu' },
  { id: 'preppy-bow', label: 'Áo len nơ + Váy caro' },
  { id: 'sporty-tee', label: 'Áo thun sọc nam + Quần dài' },
  { id: 'street-jacket', label: 'Áo khoác bóng chày + Jogger' },
  { id: 'skater-shorts', label: 'Áo thun + Quần sọt' },
  { id: 'hoodie-jeans', label: 'Hoodie + Quần jean' },
  { id: 'cafe-vest', label: 'Ghi-lê gọn + Quần dài' },
];

export const MYSIM_MASCOT_OPTIONS: Array<{ id: MySimMascot; label: string; desc: string }> = [
  {
    id: 'none',
    label: 'Mặc đồ thường',
    desc: 'Hiển thị tóc & trang phục tự chọn',
  },
  {
    id: 'puppy-overalls',
    label: 'Mascot Cún Yếm',
    desc: 'Full bộ trùm đầu cún & quần yếm, giữ biểu cảm mặt',
  },
];

export const MYSIM_HAND_ITEM_OPTIONS: Array<{ id: MySimHandItem; label: string }> = [
  { id: 'none', label: 'Tay không' },
  { id: 'watering-can', label: 'Bình tưới hoa' },
  { id: 'bouquet', label: 'Bó hoa tươi' },
  { id: 'coffee-cup', label: 'Ly cà phê ấm' },
  { id: 'ice-cream', label: 'Kem ốc quế' },
  { id: 'star-wand', label: 'Gậy ngôi sao' },
];

export const MYSIM_DECAL_OPTIONS: Array<{ id: MySimCheekDecal; label: string }> = [
  { id: 'lightning', label: 'Tia sét vàng' },
  { id: 'star', label: 'Ngôi sao' },
  { id: 'heart', label: 'Trái tim' },
  { id: 'none', label: 'Không dán má' },
];

export const MYSIM_EXPRESSION_OPTIONS: Array<{ id: MySimExpression; label: string }> = [
  { id: 'smirk', label: 'Cười nhếch tinh nghịch' },
  { id: 'happy', label: 'Vui tươi' },
  { id: 'wink', label: 'Nháy mắt' },
  { id: 'cool', label: 'Tự tin' },
  { id: 'surprised', label: 'Ngạc nhiên' },
];

export const DEFAULT_MYSIM_GIRL: MySimConfig = {
  id: 'girl-slot',
  displayName: 'Bé gái MySims',
  bodyType: 'girl',
  skinColor: '#C68964',
  hairStyle: 'pigtails',
  hairColor: '#5D482A',
  hairTieColor: '#2F889B',
  eyeColor: '#4B9E24',
  freckles: true,
  cheekDecal: 'lightning',
  expression: 'happy',
  outfit: 'preppy-bow',
  mascot: 'none',
  handItem: 'none',
  topColor: '#EAD784',
  bottomColor: '#DE7C9D',
  shoeColor: '#29A6DF',
  bowColor: '#D6638E',
};

export const DEFAULT_MYSIM_BOY: MySimConfig = {
  id: 'boy-slot',
  displayName: 'Bé trai MySims',
  bodyType: 'boy',
  skinColor: '#F2C5A5',
  hairStyle: 'union-spiky',
  hairColor: '#E0BA45',
  hairTieColor: '#3D6BB3',
  eyeColor: '#2F83D6',
  freckles: false,
  cheekDecal: 'none',
  expression: 'smirk',
  outfit: 'union-jack',
  mascot: 'none',
  handItem: 'none',
  topColor: '#223B61',
  bottomColor: '#6B472D',
  shoeColor: '#8A4E22',
  bowColor: '#D8525E',
};
