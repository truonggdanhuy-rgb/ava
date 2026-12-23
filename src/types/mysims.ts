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
  | 'curly-afro'
  | 'braid-back'
  | 'bowl-cut'
  | 'comma-part'
  | 'sleek-long'
  | 'textured-crop'
  | 'high-pony-bangs'
  | 'curtain-part'
  | 'samurai-topknot'
  | 'fluffy-low-bob'
  | 'swept-pomp'
  | 'side-ponytail'
  | 'slick-back'
  | 'anime-messy'
  | 'widows-short'
  | 'winter-reindeer-boy'
  | 'winter-reindeer-girl'
  | 'red-nose-reindeer'
  | 'handsome-boy';
export type MySimHat = 'none' | 'noel-beanie' | 'spider-cap' | 'straw-hat' | 'chopper-hat';
export type MySimBackItem = 'none' | 'penguin-backpack';

/** Legacy outfit identifier kept for backward compatibility with existing saves/NPCs */
export type MySimOutfit =
  | 'preppy-bow'
  | 'hoodie-jeans'
  | 'skater-shorts'
  | 'cafe-vest'
  | 'sporty-tee'
  | 'street-jacket'
  | 'union-jack'
  | 'striped-polo'
  | 'fairy-dress'
  | 'star-tee'
  | 'maid-apron';

export type HogwartsHouse = 'gryffindor' | 'slytherin' | 'ravenclaw' | 'hufflepuff';

export type MySimTop =
  | 'preppy-bow'
  | 'hoodie'
  | 'skater-tee'
  | 'cafe-vest'
  | 'sporty-tee'
  | 'street-jacket'
  | 'union-jack'
  | 'striped-polo'
  | 'star-tee'
  | 'hp-gryffindor-vest'
  | 'hp-gryffindor-scarf'
  | 'hp-slytherin-vest'
  | 'hp-slytherin-scarf'
  | 'hp-ravenclaw-vest'
  | 'hp-ravenclaw-scarf'
  | 'hp-hufflepuff-vest'
  | 'hp-hufflepuff-scarf'
  | 'winter-argyle'
  | 'winter-sweater-v1'
  | 'winter-sweater-v2'
  | 'handsome-sage-vest'
  | 'sport-jersey-06'
  | 'frog-knit-sweater'
  | 'squid-jacket'
  | 'seal-tee'
  | 'spider-hoodie'
  | 'luffy-vest'
  | 'chopper-top'
  | 'akatsuki-cloak';

export type MySimBottom =
  | 'pleated-skirt'
  | 'shorts'
  | 'jeans'
  | 'chinos'
  | 'jogger'
  | 'mod-trousers'
  | 'hp-skirt-charcoal'
  | 'hp-skirt-ravenclaw'
  | 'hp-pants-charcoal'
  | 'hp-pants-ravenclaw'
  | 'winter-cord-pants'
  | 'winter-pleat-skirt'
  | 'pleated-cream-shorts'
  | 'sport-shorts-06'
  | 'squid-pants'
  | 'luffy-shorts'
  | 'chopper-shorts';

export type MySimSet = 'none' | 'fairy-dress' | 'maid-apron';

export type MySimShoeStyle =
  | 'mary-jane-black'
  | 'mary-jane-red'
  | 'mary-jane-cream'
  | 'sneaker-white'
  | 'sneaker-bw'
  | 'sneaker-pink'
  | 'sneaker-yellow'
  | 'sneaker-mint'
  | 'sneaker-strap'
  | 'slipon-plaid'
  | 'slide-black'
  | 'slide-red'
  | 'loafer-brown'
  | 'chelsea-boot'
  | 'winter-cream-sneaker'
  | 'winter-ruffle-slide'
  | 'bata-sage'
  | 'sneaker-sport-06'
  | 'flip-flop';

export type MySimSockStyle = 'auto' | 'white-crew' | 'cream-rib' | 'black-crew' | 'barefoot';

export type MySimMascot = 'none' | 'puppy-overalls' | 'polar-bear' | 'green-frog';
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
  top?: MySimTop;
  bottom?: MySimBottom;
  setOutfit?: MySimSet;
  shoeStyle?: MySimShoeStyle;
  sockStyle?: MySimSockStyle;
  hat?: MySimHat;
  backItem?: MySimBackItem;
  mascot?: MySimMascot;
  handItem?: MySimHandItem;
  topColor: string;
  bottomColor: string;
  shoeColor: string;
  bowColor: string;
}

export interface ResolvedSimOutfitParts {
  top: MySimTop;
  bottom: MySimBottom;
  setOutfit: MySimSet;
  shoeStyle: MySimShoeStyle;
  sockStyle: MySimSockStyle;
  isSkirt: boolean;
  isShorts: boolean;
  isBarefoot: boolean;
  resolvedSockColor: string | null;
  effectiveTopColor: string;
  effectiveBottomColor: string;
  effectiveShoeColor: string;
}

export function getHogwartsMeta(
  top: MySimTop
): { house: HogwartsHouse; withScarf: boolean } | null {
  switch (top) {
    case 'hp-gryffindor-vest':
      return { house: 'gryffindor', withScarf: false };
    case 'hp-gryffindor-scarf':
      return { house: 'gryffindor', withScarf: true };
    case 'hp-slytherin-vest':
      return { house: 'slytherin', withScarf: false };
    case 'hp-slytherin-scarf':
      return { house: 'slytherin', withScarf: true };
    case 'hp-ravenclaw-vest':
      return { house: 'ravenclaw', withScarf: false };
    case 'hp-ravenclaw-scarf':
      return { house: 'ravenclaw', withScarf: true };
    case 'hp-hufflepuff-vest':
      return { house: 'hufflepuff', withScarf: false };
    case 'hp-hufflepuff-scarf':
      return { house: 'hufflepuff', withScarf: true };
    default:
      return null;
  }
}

export const HOGWARTS_HOUSE_COLORS: Record<
  HogwartsHouse,
  { primary: string; secondary: string; tieDark: string; skirtTrim: string; label: string }
> = {
  gryffindor: {
    primary: '#B02A2E',
    secondary: '#E8B838',
    tieDark: '#7C1A1E',
    skirtTrim: '#9E2A2E',
    label: 'Gryffindor',
  },
  slytherin: {
    primary: '#2E7E52',
    secondary: '#DCE2E4',
    tieDark: '#1C5336',
    skirtTrim: '#2D6E48',
    label: 'Slytherin',
  },
  ravenclaw: {
    primary: '#2A63AE',
    secondary: '#C8D8EC',
    tieDark: '#1D4479',
    skirtTrim: '#26528E',
    label: 'Ravenclaw',
  },
  hufflepuff: {
    primary: '#E6B836',
    secondary: '#2E3036',
    tieDark: '#9A7818',
    skirtTrim: '#CFA22C',
    label: 'Hufflepuff',
  },
};

export function resolveSimOutfitParts(config: MySimConfig): ResolvedSimOutfitParts {
  // Derive defaults from legacy `outfit` when new separated fields are unset
  let fallbackTop: MySimTop = 'preppy-bow';
  let fallbackBottom: MySimBottom = 'pleated-skirt';
  let fallbackSet: MySimSet = 'none';
  let fallbackShoe: MySimShoeStyle = 'mary-jane-black';

  switch (config.outfit) {
    case 'fairy-dress':
      fallbackTop = 'preppy-bow';
      fallbackBottom = 'pleated-skirt';
      fallbackSet = 'fairy-dress';
      fallbackShoe = 'mary-jane-cream';
      break;
    case 'maid-apron':
      fallbackTop = 'preppy-bow';
      fallbackBottom = 'pleated-skirt';
      fallbackSet = 'maid-apron';
      fallbackShoe = 'mary-jane-black';
      break;
    case 'preppy-bow':
      fallbackTop = 'preppy-bow';
      fallbackBottom = 'pleated-skirt';
      fallbackShoe = 'mary-jane-red';
      break;
    case 'hoodie-jeans':
      fallbackTop = 'hoodie';
      fallbackBottom = 'jeans';
      fallbackShoe = 'sneaker-bw';
      break;
    case 'skater-shorts':
      fallbackTop = 'skater-tee';
      fallbackBottom = 'shorts';
      fallbackShoe = 'slide-black';
      break;
    case 'cafe-vest':
      fallbackTop = 'cafe-vest';
      fallbackBottom = 'chinos';
      fallbackShoe = 'loafer-brown';
      break;
    case 'sporty-tee':
      fallbackTop = 'sporty-tee';
      fallbackBottom = 'jeans';
      fallbackShoe = 'sneaker-white';
      break;
    case 'street-jacket':
      fallbackTop = 'street-jacket';
      fallbackBottom = 'jogger';
      fallbackShoe = 'sneaker-strap';
      break;
    case 'union-jack':
      fallbackTop = 'union-jack';
      fallbackBottom = 'mod-trousers';
      fallbackShoe = 'loafer-brown';
      break;
    case 'striped-polo':
      fallbackTop = 'striped-polo';
      fallbackBottom = 'chinos';
      fallbackShoe = 'chelsea-boot';
      break;
    case 'star-tee':
      fallbackTop = 'star-tee';
      fallbackBottom = 'jeans';
      fallbackShoe = 'sneaker-pink';
      break;
  }

  const setOutfit: MySimSet = config.setOutfit !== undefined ? config.setOutfit : fallbackSet;
  const top: MySimTop = config.top ?? fallbackTop;
  const bottom: MySimBottom = config.bottom ?? fallbackBottom;
  const shoeStyle: MySimShoeStyle = config.shoeStyle ?? fallbackShoe;
  const sockStyle: MySimSockStyle = config.sockStyle ?? 'auto';

  const isSkirt =
    setOutfit !== 'none' ||
    bottom === 'pleated-skirt' ||
    bottom === 'hp-skirt-charcoal' ||
    bottom === 'hp-skirt-ravenclaw' ||
    bottom === 'winter-pleat-skirt';
  const isShorts =
    setOutfit === 'none' &&
    (bottom === 'shorts' ||
      bottom === 'pleated-cream-shorts' ||
      bottom === 'sport-shorts-06' ||
      bottom === 'luffy-shorts' ||
      bottom === 'chopper-shorts');
  const isSlide =
    shoeStyle === 'slide-black' || shoeStyle === 'slide-red' || shoeStyle === 'flip-flop';

  let resolvedSockColor: string | null = null;
  if (sockStyle === 'barefoot') {
    resolvedSockColor = null;
  } else if (sockStyle === 'white-crew') {
    resolvedSockColor = '#F5F6F9';
  } else if (sockStyle === 'cream-rib') {
    resolvedSockColor = '#F6F0E4';
  } else if (sockStyle === 'black-crew') {
    resolvedSockColor = '#2E3138';
  } else {
    // 'auto' — clean natural pairing just like Heartopia!
    if (isSlide) {
      resolvedSockColor = null;
    } else if (shoeStyle === 'winter-ruffle-slide') {
      resolvedSockColor = '#F6F0E4';
    } else if (isSkirt || isShorts) {
      resolvedSockColor =
        setOutfit === 'fairy-dress' ||
        shoeStyle === 'mary-jane-cream' ||
        bottom === 'winter-pleat-skirt'
          ? '#F6F0E4'
          : '#F5F6F9';
    }
  }

  const effectiveTopColor =
    setOutfit === 'fairy-dress'
      ? '#A2C982'
      : setOutfit === 'maid-apron'
      ? '#F2A9B0'
      : config.topColor;
  const effectiveBottomColor =
    setOutfit === 'fairy-dress'
      ? '#A2C982'
      : setOutfit === 'maid-apron'
      ? '#F2A9B0'
      : bottom === 'hp-skirt-charcoal' || bottom === 'hp-pants-charcoal'
      ? '#4A4E57'
      : bottom === 'hp-skirt-ravenclaw' || bottom === 'hp-pants-ravenclaw'
      ? '#5B708C'
      : config.bottomColor;

  const shoeMeta = MYSIM_SHOE_OPTIONS.find((s) => s.id === shoeStyle);
  const effectiveShoeColor = shoeMeta?.defaultColor ?? config.shoeColor;

  return {
    top,
    bottom,
    setOutfit,
    shoeStyle,
    sockStyle,
    isSkirt,
    isShorts,
    isBarefoot: resolvedSockColor === null,
    resolvedSockColor,
    effectiveTopColor,
    effectiveBottomColor,
    effectiveShoeColor,
  };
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
  { id: 'slate-ash', label: 'Xám khói', hex: '#5C646F' },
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
  { id: 'sage', label: 'Xanh xô thơm', hex: '#7D9E4A' },
  { id: 'sage-pastel', label: 'Xanh bơ pastel', hex: '#A6BDA3' },
  { id: 'charcoal-black', label: 'Đen thể thao', hex: '#26282C' },
  { id: 'frog-lime', label: 'Xanh ếch ộp', hex: '#B8D646' },
];

export const MYSIM_BOTTOM_PALETTES: MySimColorSwatch[] = [
  { id: 'plaid-pink', label: 'Caro hồng', hex: '#DE7C9D' },
  { id: 'denim-blue', label: 'Xanh denim', hex: '#4970A8' },
  { id: 'khaki', label: 'Nâu kaki', hex: '#B4956B' },
  { id: 'cream-ivory', label: 'Kem sáng', hex: '#EAE5DA' },
  { id: 'sport-slate', label: 'Xám thể thao', hex: '#7D828C' },
  { id: 'charcoal', label: 'Xám than', hex: '#4A4E57' },
  { id: 'raven-slate', label: 'Xanh xám', hex: '#5B708C' },
  { id: 'plaid-mint', label: 'Caro xanh', hex: '#64A88B' },
  { id: 'mod-brown', label: 'Nâu sọc kem', hex: '#6B472D' },
  { id: 'light-jean', label: 'Jean sáng', hex: '#8CBDD8' },
];

export const MYSIM_SHOE_PALETTES: MySimColorSwatch[] = [
  { id: 'obsidian', label: 'Đen bóng', hex: '#22242A' },
  { id: 'cherry-red', label: 'Đỏ anh đào', hex: '#C82F38' },
  { id: 'cream', label: 'Trắng kem', hex: '#F2EDE2' },
  { id: 'pastel-pink', label: 'Hồng phấn', hex: '#EC9CB0' },
  { id: 'sun-yellow', label: 'Vàng bơ', hex: '#E6B838' },
  { id: 'mint', label: 'Xanh mint', hex: '#7BB888' },
  { id: 'espresso', label: 'Nâu da', hex: '#5E402B' },
  { id: 'mysims-cyan', label: 'Xanh ngọc', hex: '#29A6DF' },
];

export const MYSIM_HAIRSTYLE_OPTIONS: Array<{ id: MySimHairStyle; label: string }> = [
  { id: 'handsome-boy', label: 'Boy điển trai' },
  { id: 'red-nose-reindeer', label: 'Tuần lộc mũi đỏ' },
  { id: 'winter-reindeer-boy', label: 'Đông Tuần Lộc (Nam)' },
  { id: 'winter-reindeer-girl', label: 'Đông Tuần Lộc (Nữ)' },
  { id: 'hime-cut', label: 'Tóc công chúa Hime' },
  { id: 'braid-back', label: 'Tết bím sau mái bằng' },
  { id: 'bowl-cut', label: 'Tóc nấm mái bằng' },
  { id: 'comma-part', label: 'Rẽ mái lệch gọn' },
  { id: 'sleek-long', label: 'Tóc thẳng dài rẽ ngôi' },
  { id: 'textured-crop', label: 'Tóc tỉa mái so le' },
  { id: 'high-pony-bangs', label: 'Đuôi ngựa cao mái bằng' },
  { id: 'curtain-part', label: 'Tóc 2 mái bổ luống' },
  { id: 'samurai-topknot', label: 'Búi củ tỏi gai' },
  { id: 'fluffy-low-bob', label: 'Bob uốn cụp phồng' },
  { id: 'swept-pomp', label: 'Tóc vuốt lệch bồng' },
  { id: 'side-ponytail', label: 'Tóc buộc lệch vai' },
  { id: 'slick-back', label: 'Tóc vuốt ngược gọn' },
  { id: 'anime-messy', label: 'Tóc anime xù gió' },
  { id: 'widows-short', label: 'Tóc ngắn gọn trán M' },
  { id: 'sasuke', label: 'Tóc Sasuke' },
  { id: 'spiky-cool', label: 'Vuốt ngược cool' },
  { id: 'zigzag-crop', label: 'Cắt răng cưa' },
  { id: 'flower-puffs', label: 'Búi hoa hai bên' },
  { id: 'fluffy-wave', label: 'Xoăn bồng bềnh' },
  { id: 'shaggy-anime', label: 'Tỉa layer anime' },
  { id: 'curly-afro', label: 'Xoăn ngắn gọn' },
  { id: 'union-spiky', label: 'Tóc vuốt gai vàng' },
  { id: 'pigtails', label: 'Hai bím buộc cao' },
  { id: 'space-buns', label: 'Búi Na Tra' },
  { id: 'curly-wolf', label: 'Tóc sói xoăn' },
  { id: 'spiky', label: 'Nam vuốt dựng' },
  { id: 'spiky-star', label: 'Nam chĩa gai' },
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
  { id: 'spider-cap', label: 'Mũ nhện' },
  { id: 'straw-hat', label: 'Mũ rơm Luffy' },
  { id: 'chopper-hat', label: 'Mũ Chopper' },
  { id: 'noel-beanie', label: 'Mũ len Noel' },
];

export const MYSIM_TOP_OPTIONS: Array<{
  id: MySimTop;
  label: string;
  tag?: 'Nữ' | 'Nam' | 'Hogwarts' | 'Đông' | 'Mới';
  defaultTopColor: string;
}> = [
  { id: 'squid-jacket', label: 'Áo Squidgame', tag: 'Mới', defaultTopColor: '#00A99D' },
  { id: 'seal-tee', label: 'Áo phong ấn', tag: 'Mới', defaultTopColor: '#3A3D43' },
  { id: 'spider-hoodie', label: 'Áo hoodie nhện', tag: 'Mới', defaultTopColor: '#C9252B' },
  { id: 'luffy-vest', label: 'Áo Luffy', tag: 'Mới', defaultTopColor: '#D92828' },
  { id: 'chopper-top', label: 'Áo Chopper', tag: 'Mới', defaultTopColor: '#F3DC4A' },
  { id: 'akatsuki-cloak', label: 'Áo choàng Akatsuki', tag: 'Mới', defaultTopColor: '#15161A' },
  { id: 'frog-knit-sweater', label: 'Áo len ếch ộp', tag: 'Mới', defaultTopColor: '#B8D646' },
  { id: 'handsome-sage-vest', label: 'Gile xanh bơ', tag: 'Mới', defaultTopColor: '#A6BDA3' },
  { id: 'sport-jersey-06', label: 'Áo Thể thao 06', tag: 'Mới', defaultTopColor: '#26282C' },
  { id: 'winter-argyle', label: 'Áo len Đông an lành', tag: 'Đông', defaultTopColor: '#E7D9BE' },
  { id: 'winter-sweater-v1', label: 'Áo len đông v1', tag: 'Đông', defaultTopColor: '#F6F6F8' },
  { id: 'winter-sweater-v2', label: 'Áo len đông v2', tag: 'Đông', defaultTopColor: '#FFFFFF' },
  // 4 Hogwarts Houses x 2 versions (Vest & Vest + Scarf!)
  { id: 'hp-gryffindor-vest', label: 'Gile Gryffindor', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-gryffindor-scarf', label: 'Gryffindor + Khăn', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-slytherin-vest', label: 'Gile Slytherin', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-slytherin-scarf', label: 'Slytherin + Khăn', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-ravenclaw-vest', label: 'Gile Ravenclaw', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-ravenclaw-scarf', label: 'Ravenclaw + Khăn', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-hufflepuff-vest', label: 'Gile Hufflepuff', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  { id: 'hp-hufflepuff-scarf', label: 'Hufflepuff + Khăn', tag: 'Hogwarts', defaultTopColor: '#989CA3' },
  // Everyday separate tops
  { id: 'preppy-bow', label: 'Áo len nơ cổ', defaultTopColor: '#EAD784' },
  { id: 'union-jack', label: 'Áo sơ mi cờ Anh', defaultTopColor: '#223B61' },
  { id: 'striped-polo', label: 'Polo sọc xanh', defaultTopColor: '#7D9E4A' },
  { id: 'star-tee', label: 'Áo thun sao băng', defaultTopColor: '#DCE87A' },
  { id: 'cafe-vest', label: 'Ghi-lê cà phê', defaultTopColor: '#9C7B5C' },
  { id: 'street-jacket', label: 'Khoác bóng chày', defaultTopColor: '#2F3644' },
  { id: 'sporty-tee', label: 'Áo thun thể thao', defaultTopColor: '#63B8E8' },
  { id: 'hoodie', label: 'Áo Hoodie ấm', defaultTopColor: '#ED9DB8' },
  { id: 'skater-tee', label: 'Áo thun cơ bản', defaultTopColor: '#F3EEE1' },
];

export const MYSIM_BOTTOM_OPTIONS: Array<{
  id: MySimBottom;
  label: string;
  tag?: 'Nữ' | 'Nam' | 'Hogwarts' | 'Đông' | 'Mới';
  defaultBottomColor: string;
}> = [
  { id: 'squid-pants', label: 'Quần Squidgame', tag: 'Mới', defaultBottomColor: '#00A99D' },
  { id: 'luffy-shorts', label: 'Quần Luffy', tag: 'Mới', defaultBottomColor: '#2C5AA0' },
  { id: 'chopper-shorts', label: 'Quần Chopper', tag: 'Mới', defaultBottomColor: '#EEB9C6' },
  { id: 'pleated-cream-shorts', label: 'Short kem xếp ly', tag: 'Mới', defaultBottomColor: '#EAE5DA' },
  { id: 'sport-shorts-06', label: 'Short Thể thao 06', tag: 'Mới', defaultBottomColor: '#7D828C' },
  { id: 'winter-cord-pants', label: 'Quần nhung nâu Đông', tag: 'Đông', defaultBottomColor: '#634432' },
  { id: 'winter-pleat-skirt', label: 'Váy xếp ly nâu Đông', tag: 'Đông', defaultBottomColor: '#7C5A43' },
  { id: 'hp-skirt-charcoal', label: 'Váy xếp ly xám (Nữ)', tag: 'Hogwarts', defaultBottomColor: '#4A4E57' },
  { id: 'hp-pants-charcoal', label: 'Quần tây xám (Nam)', tag: 'Hogwarts', defaultBottomColor: '#4A4E57' },
  { id: 'hp-skirt-ravenclaw', label: 'Váy xanh Ravenclaw', tag: 'Hogwarts', defaultBottomColor: '#5B708C' },
  { id: 'hp-pants-ravenclaw', label: 'Quần xanh Ravenclaw', tag: 'Hogwarts', defaultBottomColor: '#5B708C' },
  { id: 'pleated-skirt', label: 'Chân váy xếp ly caro', defaultBottomColor: '#DE7C9D' },
  { id: 'jeans', label: 'Quần jean ống đứng', defaultBottomColor: '#4970A8' },
  { id: 'chinos', label: 'Quần tây nâu kem', defaultBottomColor: '#6D4927' },
  { id: 'mod-trousers', label: 'Quần nâu sọc kem', defaultBottomColor: '#6B472D' },
  { id: 'jogger', label: 'Quần jogger bo gấu', defaultBottomColor: '#424856' },
  { id: 'shorts', label: 'Quần sọt năng động', defaultBottomColor: '#4970A8' },
];

export const MYSIM_SET_OPTIONS: Array<{
  id: Exclude<MySimSet, 'none'>;
  label: string;
  defaultTopColor: string;
  defaultBottomColor: string;
  defaultShoeStyle: MySimShoeStyle;
}> = [
  {
    id: 'fairy-dress',
    label: 'Váy xanh dây đan',
    defaultTopColor: '#A2C982',
    defaultBottomColor: '#A2C982',
    defaultShoeStyle: 'mary-jane-cream',
  },
  {
    id: 'maid-apron',
    label: 'Váy hồng tạp dề',
    defaultTopColor: '#F2A9B0',
    defaultBottomColor: '#F2A9B0',
    defaultShoeStyle: 'mary-jane-black',
  },
];

export const MYSIM_SHOE_OPTIONS: Array<{
  id: MySimShoeStyle;
  label: string;
  category: 'mary-jane' | 'sneaker' | 'slide' | 'classic';
  defaultColor: string;
  accentColor: string;
}> = [
  { id: 'mary-jane-black', label: 'Mary-Jane Đen', category: 'mary-jane', defaultColor: '#22242A', accentColor: '#E8C258' },
  { id: 'mary-jane-red', label: 'Mary-Jane Đỏ nơ', category: 'mary-jane', defaultColor: '#C82F38', accentColor: '#D63842' },
  { id: 'mary-jane-cream', label: 'Búp bê Kem', category: 'mary-jane', defaultColor: '#F0EAE0', accentColor: '#C5A982' },
  { id: 'sneaker-white', label: 'Sneaker Trắng', category: 'sneaker', defaultColor: '#F5F6F8', accentColor: '#E2E4E8' },
  { id: 'sneaker-bw', label: 'Sneaker Đen-Trắng', category: 'sneaker', defaultColor: '#2B2E34', accentColor: '#F5F6F8' },
  { id: 'sneaker-pink', label: 'Sneaker Hồng', category: 'sneaker', defaultColor: '#EC9CB0', accentColor: '#FFFFFF' },
  { id: 'sneaker-yellow', label: 'Sneaker Vàng bơ', category: 'sneaker', defaultColor: '#EAC046', accentColor: '#FFFFFF' },
  { id: 'sneaker-mint', label: 'Sneaker Xanh mint', category: 'sneaker', defaultColor: '#88C496', accentColor: '#FFFFFF' },
  { id: 'sneaker-strap', label: 'Sneaker Quai dán', category: 'sneaker', defaultColor: '#F2F3F5', accentColor: '#25272E' },
  { id: 'slipon-plaid', label: 'Slip-on Caro Be', category: 'sneaker', defaultColor: '#E6DCCE', accentColor: '#B8A48E' },
  { id: 'slide-black', label: 'Dép Đen sọc trắng', category: 'slide', defaultColor: '#282A30', accentColor: '#F6F7FA' },
  { id: 'slide-red', label: 'Dép Đỏ sọc trắng', category: 'slide', defaultColor: '#C93842', accentColor: '#F6F7FA' },
  { id: 'loafer-brown', label: 'Oxford Nâu học đường', category: 'classic', defaultColor: '#5D3C27', accentColor: '#3D2415' },
  { id: 'chelsea-boot', label: 'Bốt cổ ngắn Nâu', category: 'classic', defaultColor: '#6D482E', accentColor: '#2F2722' },
  { id: 'winter-cream-sneaker', label: 'Sneaker Kem Đông', category: 'sneaker', defaultColor: '#ECE7DE', accentColor: '#C9A354' },
  { id: 'winter-ruffle-slide', label: 'Dép Ruffle Nâu Đông', category: 'slide', defaultColor: '#C2A88F', accentColor: '#B8D0EC' },
  { id: 'bata-sage', label: 'Bata xanh bơ', category: 'sneaker', defaultColor: '#A3BCA0', accentColor: '#F7F8FA' },
  { id: 'sneaker-sport-06', label: 'Sneaker Thể thao 06', category: 'sneaker', defaultColor: '#23252A', accentColor: '#C9D66A' },
  { id: 'flip-flop', label: 'Dép lào', category: 'slide', defaultColor: '#E5CFA5', accentColor: '#9C734B' },
];

export const MYSIM_BACK_ITEM_OPTIONS: Array<{
  id: MySimBackItem;
  label: string;
  tag?: string;
}> = [
  { id: 'none', label: 'Không đeo' },
  { id: 'penguin-backpack', label: 'Balo cánh cụt', tag: 'Mới' },
];

export const MYSIM_SOCK_OPTIONS: Array<{ id: MySimSockStyle; label: string }> = [
  { id: 'auto', label: 'Tự động' },
  { id: 'white-crew', label: 'Tất trắng' },
  { id: 'cream-rib', label: 'Tất kem' },
  { id: 'black-crew', label: 'Tất đen' },
  { id: 'barefoot', label: 'Chân trần' },
];

export interface MySimOutfitPreset {
  id: string;
  label: string;
  tag: string;
  patch: Partial<MySimConfig>;
  /** Small bonus pill shown on set cards (e.g. "+tóc", "+balo") */
  bonusLabel?: string;
}

export const MYSIM_PRESET_OUTFITS: MySimOutfitPreset[] = [
  {
    id: 'squid-game',
    label: 'Set Squidgame',
    tag: 'Mới',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      top: 'squid-jacket',
      bottom: 'squid-pants',
      shoeStyle: 'sneaker-white',
      sockStyle: 'white-crew',
      topColor: '#00A99D',
      bottomColor: '#00A99D',
      shoeColor: '#F5F6F8',
    },
  },
  {
    id: 'spider-set',
    label: 'Set Nhện',
    tag: 'Mới',
    bonusLabel: '+mũ',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'spider-cap',
      backItem: 'none',
      top: 'spider-hoodie',
      bottom: 'jeans',
      shoeStyle: 'sneaker-bw',
      sockStyle: 'white-crew',
      topColor: '#C9252B',
      bottomColor: '#284B8C',
      shoeColor: '#2B2E34',
    },
  },
  {
    id: 'luffy-set',
    label: 'Set Luffy',
    tag: 'Mới',
    bonusLabel: '+mũ',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'straw-hat',
      backItem: 'none',
      top: 'luffy-vest',
      bottom: 'luffy-shorts',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#D92828',
      bottomColor: '#2C5AA0',
      shoeColor: '#E5CFA5',
    },
  },
  {
    id: 'chopper-set',
    label: 'Set Chopper',
    tag: 'Mới',
    bonusLabel: '+mũ',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'chopper-hat',
      backItem: 'none',
      top: 'chopper-top',
      bottom: 'chopper-shorts',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#F3DC4A',
      bottomColor: '#EEB9C6',
      shoeColor: '#E5CFA5',
    },
  },
  {
    id: 'akatsuki-set',
    label: 'Set Akatsuki',
    tag: 'Mới',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      top: 'akatsuki-cloak',
      bottom: 'jogger',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#15161A',
      bottomColor: '#1E2028',
      shoeColor: '#2D303A',
    },
  },
  {
    id: 'handsome-boy',
    label: 'Set Boy điển trai',
    tag: 'Mới',
    bonusLabel: '+tóc',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      hairStyle: 'handsome-boy',
      hairColor: '#5C646F',
      top: 'handsome-sage-vest',
      bottom: 'pleated-cream-shorts',
      shoeStyle: 'bata-sage',
      sockStyle: 'white-crew',
      topColor: '#A6BDA3',
      bottomColor: '#EAE5DA',
      shoeColor: '#A3BCA0',
    },
  },
  {
    id: 'sport-06',
    label: 'Set Thể thao 06',
    tag: 'Mới',
    bonusLabel: '+balo',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'penguin-backpack',
      top: 'sport-jersey-06',
      bottom: 'sport-shorts-06',
      shoeStyle: 'sneaker-sport-06',
      sockStyle: 'white-crew',
      topColor: '#26282C',
      bottomColor: '#7D828C',
      shoeColor: '#23252A',
    },
  },
  {
    id: 'winter-boy',
    label: 'Đông an lành (Nam)',
    tag: 'Đông',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      hairStyle: 'winter-reindeer-boy',
      hairColor: '#81654B',
      top: 'winter-argyle',
      bottom: 'winter-cord-pants',
      shoeStyle: 'winter-cream-sneaker',
      sockStyle: 'auto',
      topColor: '#E7D9BE',
      bottomColor: '#634432',
      shoeColor: '#ECE7DE',
    },
  },
  {
    id: 'winter-girl',
    label: 'Đông an lành (Nữ)',
    tag: 'Đông',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      hairStyle: 'winter-reindeer-girl',
      hairColor: '#E8D8BE',
      top: 'winter-argyle',
      bottom: 'winter-pleat-skirt',
      shoeStyle: 'winter-ruffle-slide',
      sockStyle: 'cream-rib',
      topColor: '#E7D9BE',
      bottomColor: '#7C5A43',
      shoeColor: '#C2A88F',
    },
  },
  {
    id: 'hp-gryff-girl',
    label: 'Gryffindor Nữ',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-gryffindor-vest',
      bottom: 'hp-skirt-charcoal',
      shoeStyle: 'mary-jane-black',
      sockStyle: 'white-crew',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#22242A',
    },
  },
  {
    id: 'hp-gryff-boy',
    label: 'Gryffindor Nam',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-gryffindor-scarf',
      bottom: 'hp-pants-charcoal',
      shoeStyle: 'loafer-brown',
      sockStyle: 'auto',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#5D3C27',
    },
  },
  {
    id: 'hp-slyth-girl',
    label: 'Slytherin Nữ',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-slytherin-vest',
      bottom: 'hp-skirt-charcoal',
      shoeStyle: 'mary-jane-black',
      sockStyle: 'white-crew',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#22242A',
    },
  },
  {
    id: 'hp-slyth-boy',
    label: 'Slytherin Nam',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-slytherin-scarf',
      bottom: 'hp-pants-charcoal',
      shoeStyle: 'loafer-brown',
      sockStyle: 'auto',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#5D3C27',
    },
  },
  {
    id: 'hp-raven-girl',
    label: 'Ravenclaw Nữ',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-ravenclaw-vest',
      bottom: 'hp-skirt-ravenclaw',
      shoeStyle: 'mary-jane-black',
      sockStyle: 'white-crew',
      topColor: '#989CA3',
      bottomColor: '#5B708C',
      shoeColor: '#22242A',
    },
  },
  {
    id: 'hp-raven-boy',
    label: 'Ravenclaw Nam',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-ravenclaw-scarf',
      bottom: 'hp-pants-ravenclaw',
      shoeStyle: 'loafer-brown',
      sockStyle: 'auto',
      topColor: '#989CA3',
      bottomColor: '#5B708C',
      shoeColor: '#5D3C27',
    },
  },
  {
    id: 'hp-huff-girl',
    label: 'Hufflepuff Nữ',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-hufflepuff-vest',
      bottom: 'hp-skirt-charcoal',
      shoeStyle: 'mary-jane-black',
      sockStyle: 'white-crew',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#22242A',
    },
  },
  {
    id: 'hp-huff-boy',
    label: 'Hufflepuff Nam',
    tag: 'Hogwarts',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'hp-hufflepuff-scarf',
      bottom: 'hp-pants-charcoal',
      shoeStyle: 'loafer-brown',
      sockStyle: 'auto',
      topColor: '#989CA3',
      bottomColor: '#4A4E57',
      shoeColor: '#5D3C27',
    },
  },
  {
    id: 'preppy-pink',
    label: 'Nơ hồng tiểu thư',
    tag: 'Hằng ngày',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'preppy-bow',
      bottom: 'pleated-skirt',
      shoeStyle: 'mary-jane-red',
      sockStyle: 'white-crew',
      topColor: '#EAD784',
      bottomColor: '#DE7C9D',
      bowColor: '#D6638E',
      shoeColor: '#C82F38',
    },
  },
  {
    id: 'british-mod',
    label: 'Hoàng gia Anh',
    tag: 'Hằng ngày',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'union-jack',
      bottom: 'mod-trousers',
      shoeStyle: 'sneaker-bw',
      sockStyle: 'auto',
      topColor: '#223B61',
      bottomColor: '#6B472D',
      shoeColor: '#2B2E34',
    },
  },
  {
    id: 'street-varsity',
    label: 'Bóng chày Street',
    tag: 'Hằng ngày',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'street-jacket',
      bottom: 'jogger',
      shoeStyle: 'sneaker-strap',
      sockStyle: 'auto',
      topColor: '#2F3644',
      bottomColor: '#424856',
      shoeColor: '#F2F3F5',
    },
  },
  {
    id: 'summer-slides',
    label: 'Dạo phố hè mát',
    tag: 'Hằng ngày',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      top: 'striped-polo',
      bottom: 'shorts',
      shoeStyle: 'slide-black',
      sockStyle: 'barefoot',
      topColor: '#7D9E4A',
      bottomColor: '#4970A8',
      shoeColor: '#282A30',
    },
  },
  {
    id: 'set-fairy',
    label: 'Váy xanh dây đan',
    tag: 'Váy liền',
    patch: {
      mascot: 'none',
      setOutfit: 'fairy-dress',
      shoeStyle: 'mary-jane-cream',
      sockStyle: 'cream-rib',
      topColor: '#A2C982',
      bottomColor: '#A2C982',
      shoeColor: '#F0EAE0',
    },
  },
  {
    id: 'set-maid',
    label: 'Váy hồng tạp dề',
    tag: 'Váy liền',
    patch: {
      mascot: 'none',
      setOutfit: 'maid-apron',
      shoeStyle: 'mary-jane-black',
      sockStyle: 'white-crew',
      topColor: '#F2A9B0',
      bottomColor: '#F2A9B0',
      shoeColor: '#22242A',
    },
  },
  {
    id: 'mascot-bear',
    label: 'Mascot Gấu Trắng',
    tag: 'Mascot',
    patch: { mascot: 'polar-bear' },
  },
  {
    id: 'mascot-frog',
    label: 'Mascot Ếch Xanh',
    tag: 'Mascot',
    patch: { mascot: 'green-frog' },
  },
  {
    id: 'mascot-puppy',
    label: 'Mascot Cún Yếm',
    tag: 'Mascot',
    patch: { mascot: 'puppy-overalls' },
  },
];

export interface MySimOutfitOption {
  id: MySimOutfit;
  label: string;
  defaultColors?: {
    topColor: string;
    bottomColor: string;
    shoeColor: string;
  };
}

export const MYSIM_OUTFIT_OPTIONS: MySimOutfitOption[] = [
  {
    id: 'striped-polo',
    label: 'Polo sọc xanh + Quần nâu',
    defaultColors: { topColor: '#7D9E4A', bottomColor: '#6D4927', shoeColor: '#6D482E' },
  },
  {
    id: 'fairy-dress',
    label: 'Váy xanh dây đan',
    defaultColors: { topColor: '#A2C982', bottomColor: '#A2C982', shoeColor: '#F0EAE0' },
  },
  {
    id: 'star-tee',
    label: 'Áo sao băng + Jean sáng',
    defaultColors: { topColor: '#DCE87A', bottomColor: '#98CBE0', shoeColor: '#EC9CB0' },
  },
  {
    id: 'maid-apron',
    label: 'Váy hồng tạp dề tim',
    defaultColors: { topColor: '#F2A9B0', bottomColor: '#F2A9B0', shoeColor: '#22242A' },
  },
  { id: 'union-jack', label: 'Áo cờ Anh + Quần nâu' },
  { id: 'preppy-bow', label: 'Áo len nơ + Váy caro' },
  { id: 'sporty-tee', label: 'Áo thun sọc + Quần dài' },
  { id: 'street-jacket', label: 'Khoác bóng chày + Jogger' },
  { id: 'skater-shorts', label: 'Áo thun + Quần sọt' },
  { id: 'hoodie-jeans', label: 'Hoodie + Quần jean' },
  { id: 'cafe-vest', label: 'Ghi-lê gọn + Quần dài' },
];

export const MYSIM_MASCOT_OPTIONS: Array<{ id: MySimMascot; label: string; desc: string }> = [
  {
    id: 'none',
    label: 'Mặc đồ thường',
    desc: 'Hiện tóc & trang phục tự chọn',
  },
  {
    id: 'polar-bear',
    label: 'Mascot Gấu Trắng Hồng',
    desc: 'Bộ gấu liền thân mũ tai tròn, chỉ giữ khuôn mặt',
  },
  {
    id: 'green-frog',
    label: 'Mascot Ếch Xanh',
    desc: 'Bộ ếch xanh mắt to liền thân, chỉ giữ khuôn mặt',
  },
  {
    id: 'puppy-overalls',
    label: 'Mascot Cún Yếm',
    desc: 'Bộ trùm đầu cún & quần yếm, chỉ giữ khuôn mặt',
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
  top: 'preppy-bow',
  bottom: 'pleated-skirt',
  setOutfit: 'none',
  shoeStyle: 'mary-jane-black',
  sockStyle: 'white-crew',
  mascot: 'none',
  backItem: 'none',
  handItem: 'none',
  topColor: '#EAD784',
  bottomColor: '#DE7C9D',
  shoeColor: '#22242A',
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
  top: 'union-jack',
  bottom: 'mod-trousers',
  setOutfit: 'none',
  shoeStyle: 'sneaker-bw',
  sockStyle: 'auto',
  mascot: 'none',
  backItem: 'none',
  handItem: 'none',
  topColor: '#223B61',
  bottomColor: '#6B472D',
  shoeColor: '#2B2E34',
  bowColor: '#D8525E',
};

// ---------------- SHOPPING MALL CATALOG & OWNERSHIP ----------------
// Starter players automatically own all original day-1 outfits & items.
// New sets/items are bought inside Trung Tâm Shopping (Set / Áo / Quần) and unlock into the bag
// as SEPARATE mix-and-match pieces (only Mascots remain fused together!).

export const SHOP_LOCKED_TOPS = new Set<MySimTop>([
  'handsome-sage-vest',
  'sport-jersey-06',
  'frog-knit-sweater',
  'squid-jacket',
  'seal-tee',
  'spider-hoodie',
  'luffy-vest',
  'chopper-top',
  'akatsuki-cloak',
]);

export const SHOP_LOCKED_BOTTOMS = new Set<MySimBottom>([
  'pleated-cream-shorts',
  'sport-shorts-06',
  'squid-pants',
  'luffy-shorts',
  'chopper-shorts',
]);

export const SHOP_LOCKED_SHOES = new Set<MySimShoeStyle>([
  'bata-sage',
  'sneaker-sport-06',
  'flip-flop',
]);

export const SHOP_LOCKED_HATS = new Set<MySimHat>([
  'spider-cap',
  'straw-hat',
  'chopper-hat',
]);

export const SHOP_LOCKED_HAIRS = new Set<MySimHairStyle>(['handsome-boy']);

export const SHOP_LOCKED_BACK_ITEMS = new Set<MySimBackItem>(['penguin-backpack']);

export const SHOP_LOCKED_PRESETS = new Set<string>([
  'handsome-boy',
  'sport-06',
  'squid-game',
  'spider-set',
  'luffy-set',
  'chopper-set',
  'akatsuki-set',
]);

export interface OwnedWardrobe {
  sets: string[];
  tops: MySimTop[];
  bottoms: MySimBottom[];
  shoes: MySimShoeStyle[];
  hats: MySimHat[];
  hairs: MySimHairStyle[];
  backItems: MySimBackItem[];
}

export const DEFAULT_OWNED_WARDROBE: OwnedWardrobe = {
  sets: [],
  tops: [],
  bottoms: [],
  shoes: [],
  hats: [],
  hairs: [],
  backItems: [],
};

export function normalizeOwnedWardrobe(raw: unknown): OwnedWardrobe {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OWNED_WARDROBE };
  const r = raw as Partial<OwnedWardrobe>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? Array.from(new Set(v as T[])) : []);
  return {
    sets: arr<string>(r.sets),
    tops: arr<MySimTop>(r.tops),
    bottoms: arr<MySimBottom>(r.bottoms),
    shoes: arr<MySimShoeStyle>(r.shoes),
    hats: arr<MySimHat>(r.hats),
    hairs: arr<MySimHairStyle>(r.hairs),
    backItems: arr<MySimBackItem>(r.backItems),
  };
}

export const isTopOwned = (owned: OwnedWardrobe, id: MySimTop): boolean =>
  !SHOP_LOCKED_TOPS.has(id) || owned.tops.includes(id);

export const isBottomOwned = (owned: OwnedWardrobe, id: MySimBottom): boolean =>
  !SHOP_LOCKED_BOTTOMS.has(id) || owned.bottoms.includes(id);

export const isShoeOwned = (owned: OwnedWardrobe, id: MySimShoeStyle): boolean =>
  !SHOP_LOCKED_SHOES.has(id) || owned.shoes.includes(id);

export const isHatOwned = (owned: OwnedWardrobe, id: MySimHat): boolean =>
  id === 'none' || !SHOP_LOCKED_HATS.has(id) || (owned.hats ?? []).includes(id);

export const isHairOwned = (owned: OwnedWardrobe, id: MySimHairStyle): boolean =>
  !SHOP_LOCKED_HAIRS.has(id) || owned.hairs.includes(id);

export const isBackItemOwned = (owned: OwnedWardrobe, id: MySimBackItem): boolean =>
  id === 'none' || !SHOP_LOCKED_BACK_ITEMS.has(id) || owned.backItems.includes(id);

export const isPresetOwned = (owned: OwnedWardrobe, id: string): boolean =>
  !SHOP_LOCKED_PRESETS.has(id) || owned.sets.includes(id);

export interface ShopSetListing {
  id: string;
  label: string;
  price: number;
  includesHair: boolean;
  /** Short badge(s) like "+tóc", "+balo" */
  bonusBadges: string[];
  /** Concise item summary inside the bundle */
  contentsLabel: string;
  patch: Partial<MySimConfig>;
  unlocks: {
    tops: MySimTop[];
    bottoms: MySimBottom[];
    shoes: MySimShoeStyle[];
    hats?: MySimHat[];
    hairs: MySimHairStyle[];
    backItems: MySimBackItem[];
  };
}

export interface ShopTopListing {
  id: MySimTop;
  label: string;
  price: number;
  defaultTopColor: string;
}

export interface ShopBottomListing {
  id: MySimBottom;
  label: string;
  price: number;
  defaultBottomColor: string;
}

export interface ShopHatListing {
  id: Exclude<MySimHat, 'none'>;
  label: string;
  price: number;
}

export interface ShopShoeListing {
  id: MySimShoeStyle;
  label: string;
  price: number;
  defaultColor: string;
}

// Economy benchmark: Dance (~1,000 xu/hr casual) + Yard Farm (~500 xu/hr) ≈ 1,500 xu/hr.
// Pricing rule:
// - Set base (áo + quần + giày): ~530–580 xu
// - + tóc/mũ/balo phụ kiện: +200–250 xu
// - Áo lẻ mới: ~290–480 xu
export const SHOP_CLOTHING_SETS: ShopSetListing[] = [
  {
    id: 'squid-game',
    label: 'Set Squidgame',
    price: 520,
    includesHair: false,
    bonusBadges: [],
    contentsLabel: 'Áo khoác 001 · Quần sọc trắng · Sneaker trắng',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      top: 'squid-jacket',
      bottom: 'squid-pants',
      shoeStyle: 'sneaker-white',
      sockStyle: 'white-crew',
      topColor: '#00A99D',
      bottomColor: '#00A99D',
      shoeColor: '#F5F6F8',
    },
    unlocks: {
      tops: ['squid-jacket'],
      bottoms: ['squid-pants'],
      shoes: [],
      hats: [],
      hairs: [],
      backItems: [],
    },
  },
  {
    id: 'spider-set',
    label: 'Set Nhện',
    price: 560,
    includesHair: false,
    bonusBadges: ['+mũ'],
    contentsLabel: 'Hoodie nhện · Mũ nhện · Jean xanh',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'spider-cap',
      backItem: 'none',
      top: 'spider-hoodie',
      bottom: 'jeans',
      shoeStyle: 'sneaker-bw',
      sockStyle: 'white-crew',
      topColor: '#C9252B',
      bottomColor: '#284B8C',
      shoeColor: '#2B2E34',
    },
    unlocks: {
      tops: ['spider-hoodie'],
      bottoms: [],
      shoes: [],
      hats: ['spider-cap'],
      hairs: [],
      backItems: [],
    },
  },
  {
    id: 'luffy-set',
    label: 'Set Luffy',
    price: 820,
    includesHair: false,
    bonusBadges: ['+mũ'],
    contentsLabel: 'Áo Luffy · Quần Luffy · Dép lào · Mũ rơm',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'straw-hat',
      backItem: 'none',
      top: 'luffy-vest',
      bottom: 'luffy-shorts',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#D92828',
      bottomColor: '#2C5AA0',
      shoeColor: '#E5CFA5',
    },
    unlocks: {
      tops: ['luffy-vest'],
      bottoms: ['luffy-shorts'],
      shoes: ['flip-flop'],
      hats: ['straw-hat'],
      hairs: [],
      backItems: [],
    },
  },
  {
    id: 'chopper-set',
    label: 'Set Chopper',
    price: 790,
    includesHair: false,
    bonusBadges: ['+mũ'],
    contentsLabel: 'Áo Chopper · Quần Chopper · Dép lào · Mũ Chopper',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'chopper-hat',
      backItem: 'none',
      top: 'chopper-top',
      bottom: 'chopper-shorts',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#F3DC4A',
      bottomColor: '#EEB9C6',
      shoeColor: '#E5CFA5',
    },
    unlocks: {
      tops: ['chopper-top'],
      bottoms: ['chopper-shorts'],
      shoes: ['flip-flop'],
      hats: ['chopper-hat'],
      hairs: [],
      backItems: [],
    },
  },
  {
    id: 'akatsuki-set',
    label: 'Set Akatsuki',
    price: 540,
    includesHair: false,
    bonusBadges: [],
    contentsLabel: 'Áo choàng Akatsuki · Jogger đen · Dép lào',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      top: 'akatsuki-cloak',
      bottom: 'jogger',
      shoeStyle: 'flip-flop',
      sockStyle: 'barefoot',
      topColor: '#15161A',
      bottomColor: '#1E2028',
      shoeColor: '#2D303A',
    },
    unlocks: {
      tops: ['akatsuki-cloak'],
      bottoms: [],
      shoes: ['flip-flop'],
      hats: [],
      hairs: [],
      backItems: [],
    },
  },
  {
    id: 'handsome-boy',
    label: 'Set Boy điển trai',
    price: 820,
    includesHair: true,
    bonusBadges: ['+tóc'],
    contentsLabel: 'Gile xanh bơ · Short kem · Bata · Tóc',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'none',
      hairStyle: 'handsome-boy',
      hairColor: '#5C646F',
      top: 'handsome-sage-vest',
      bottom: 'pleated-cream-shorts',
      shoeStyle: 'bata-sage',
      sockStyle: 'white-crew',
      topColor: '#A6BDA3',
      bottomColor: '#EAE5DA',
      shoeColor: '#A3BCA0',
    },
    unlocks: {
      tops: ['handsome-sage-vest'],
      bottoms: ['pleated-cream-shorts'],
      shoes: ['bata-sage'],
      hairs: ['handsome-boy'],
      backItems: [],
    },
  },
  {
    id: 'sport-06',
    label: 'Set Thể thao 06',
    price: 780,
    includesHair: false,
    bonusBadges: ['+balo'],
    contentsLabel: 'Áo 06 · Short xám · Sneaker · Balo cánh cụt',
    patch: {
      mascot: 'none',
      setOutfit: 'none',
      hat: 'none',
      backItem: 'penguin-backpack',
      top: 'sport-jersey-06',
      bottom: 'sport-shorts-06',
      shoeStyle: 'sneaker-sport-06',
      sockStyle: 'white-crew',
      topColor: '#26282C',
      bottomColor: '#7D828C',
      shoeColor: '#23252A',
    },
    unlocks: {
      tops: ['sport-jersey-06'],
      bottoms: ['sport-shorts-06'],
      shoes: ['sneaker-sport-06'],
      hairs: [],
      backItems: ['penguin-backpack'],
    },
  },
];

export const SHOP_CLOTHING_TOPS: ShopTopListing[] = [
  {
    id: 'seal-tee',
    label: 'Áo phong ấn',
    price: 290,
    defaultTopColor: '#3A3D43',
  },
  {
    id: 'squid-jacket',
    label: 'Áo Squidgame',
    price: 340,
    defaultTopColor: '#00A99D',
  },
  {
    id: 'spider-hoodie',
    label: 'Áo hoodie nhện',
    price: 380,
    defaultTopColor: '#C9252B',
  },
  {
    id: 'luffy-vest',
    label: 'Áo Luffy',
    price: 340,
    defaultTopColor: '#D92828',
  },
  {
    id: 'chopper-top',
    label: 'Áo Chopper',
    price: 320,
    defaultTopColor: '#F3DC4A',
  },
  {
    id: 'akatsuki-cloak',
    label: 'Áo choàng Akatsuki',
    price: 480,
    defaultTopColor: '#15161A',
  },
  {
    id: 'frog-knit-sweater',
    label: 'Áo len ếch ộp',
    price: 320,
    defaultTopColor: '#B8D646',
  },
];

export const SHOP_CLOTHING_BOTTOMS: ShopBottomListing[] = [
  {
    id: 'squid-pants',
    label: 'Quần Squidgame',
    price: 280,
    defaultBottomColor: '#00A99D',
  },
  {
    id: 'luffy-shorts',
    label: 'Quần Luffy',
    price: 260,
    defaultBottomColor: '#2C5AA0',
  },
  {
    id: 'chopper-shorts',
    label: 'Quần Chopper',
    price: 250,
    defaultBottomColor: '#EEB9C6',
  },
];

export const SHOP_ACCESSORY_HATS: ShopHatListing[] = [
  {
    id: 'spider-cap',
    label: 'Mũ nhện',
    price: 280,
  },
  {
    id: 'straw-hat',
    label: 'Mũ rơm Luffy',
    price: 300,
  },
  {
    id: 'chopper-hat',
    label: 'Mũ Chopper',
    price: 320,
  },
];

export const SHOP_ACCESSORY_SHOES: ShopShoeListing[] = [
  {
    id: 'flip-flop',
    label: 'Dép lào',
    price: 160,
    defaultColor: '#E5CFA5',
  },
];

export interface ShopSetPurchaseInfo {
  /** True when the player owns the set OR already owns every single item unlocked by it */
  fullyOwned: boolean;
  /** True when the player owns some unlocked individual items and receives a discount */
  hasDiscount: boolean;
  /** Total coin value of already-owned individually listed pieces */
  ownedCredit: number;
  /** Final discounted price to pay for the remaining items in the set */
  effectivePrice: number;
}

export function getShopSetPurchaseInfo(
  listing: ShopSetListing,
  owned: OwnedWardrobe
): ShopSetPurchaseInfo {
  const ownedHats = owned.hats ?? [];
  const allTopsOwned = listing.unlocks.tops.every((id) => owned.tops.includes(id));
  const allBottomsOwned = listing.unlocks.bottoms.every((id) => owned.bottoms.includes(id));
  const allShoesOwned = listing.unlocks.shoes.every((id) => owned.shoes.includes(id));
  const allHatsOwned = (listing.unlocks.hats ?? []).every((id) => ownedHats.includes(id));
  const allHairsOwned = listing.unlocks.hairs.every((id) => owned.hairs.includes(id));
  const allBackOwned = listing.unlocks.backItems.every((id) => owned.backItems.includes(id));

  const hasAnyUnlock =
    listing.unlocks.tops.length > 0 ||
    listing.unlocks.bottoms.length > 0 ||
    listing.unlocks.shoes.length > 0 ||
    (listing.unlocks.hats?.length ?? 0) > 0 ||
    listing.unlocks.hairs.length > 0 ||
    listing.unlocks.backItems.length > 0;

  const fullyOwned =
    owned.sets.includes(listing.id) ||
    (hasAnyUnlock &&
      allTopsOwned &&
      allBottomsOwned &&
      allShoesOwned &&
      allHatsOwned &&
      allHairsOwned &&
      allBackOwned);

  if (fullyOwned) {
    return {
      fullyOwned: true,
      hasDiscount: false,
      ownedCredit: 0,
      effectivePrice: 0,
    };
  }

  let ownedCredit = 0;
  let totalListedValue = 0;
  let unownedListedValue = 0;

  for (const id of listing.unlocks.tops) {
    const p = SHOP_CLOTHING_TOPS.find((x) => x.id === id)?.price ?? 0;
    totalListedValue += p;
    if (owned.tops.includes(id)) ownedCredit += p;
    else unownedListedValue += p;
  }
  for (const id of listing.unlocks.bottoms) {
    const p = SHOP_CLOTHING_BOTTOMS.find((x) => x.id === id)?.price ?? 0;
    totalListedValue += p;
    if (owned.bottoms.includes(id)) ownedCredit += p;
    else unownedListedValue += p;
  }
  for (const id of listing.unlocks.hats ?? []) {
    const p = SHOP_ACCESSORY_HATS.find((x) => x.id === id)?.price ?? 0;
    totalListedValue += p;
    if (ownedHats.includes(id)) ownedCredit += p;
    else unownedListedValue += p;
  }
  for (const id of listing.unlocks.shoes) {
    const p = SHOP_ACCESSORY_SHOES.find((x) => x.id === id)?.price ?? 0;
    totalListedValue += p;
    if (owned.shoes.includes(id)) ownedCredit += p;
    else unownedListedValue += p;
  }

  // Discount proportionally so bundle savings stay fair and remaining price never exceeds individual prices
  if (ownedCredit <= 0) {
    return {
      fullyOwned: false,
      hasDiscount: false,
      ownedCredit: 0,
      effectivePrice: listing.price,
    };
  }

  const ratio =
    totalListedValue > 0 ? Math.min(1, listing.price / totalListedValue) : 1;
  const rawDiscounted =
    unownedListedValue > 0
      ? Math.round((unownedListedValue * ratio) / 10) * 10
      : Math.max(0, listing.price - ownedCredit);
  const capped = unownedListedValue > 0 ? Math.min(rawDiscounted, unownedListedValue) : rawDiscounted;
  const effectivePrice = Math.max(0, Math.min(listing.price, capped));

  return {
    fullyOwned: false,
    hasDiscount: effectivePrice < listing.price,
    ownedCredit,
    effectivePrice,
  };
}

export function unlockShopSet(prev: OwnedWardrobe, listing: ShopSetListing): OwnedWardrobe {
  return {
    sets: Array.from(new Set([...prev.sets, listing.id])),
    tops: Array.from(new Set([...prev.tops, ...listing.unlocks.tops])),
    bottoms: Array.from(new Set([...prev.bottoms, ...listing.unlocks.bottoms])),
    shoes: Array.from(new Set([...prev.shoes, ...listing.unlocks.shoes])),
    hats: Array.from(new Set([...(prev.hats ?? []), ...(listing.unlocks.hats ?? [])])),
    hairs: Array.from(new Set([...prev.hairs, ...listing.unlocks.hairs])),
    backItems: Array.from(new Set([...prev.backItems, ...listing.unlocks.backItems])),
  };
}

