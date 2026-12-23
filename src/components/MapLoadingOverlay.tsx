import { Home, MapPin, Music, Shirt, Sparkles, Sprout } from 'lucide-react';
import { MySimScreen } from './MySimsHouseHUD';

export type LoadingDestination = MySimScreen | 'shrine';

export interface MapLoadingState {
  destination: LoadingDestination;
  progress: number;
  closing: boolean;
  tip: string;
}

const DESTINATION_THEME: Record<
  LoadingDestination,
  {
    title: string;
    subtitle: string;
    bg: string;
    cardBg: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    titleColor: string;
    subColor: string;
    barTrack: string;
    barFill: string;
    tipBg: string;
    tipText: string;
  }
> = {
  house: {
    title: 'Đang về Nhà...',
    subtitle: 'Không gian ấm áp & phòng ngủ của bạn',
    bg: 'from-[#3B2A1E] via-[#4D3726] to-[#2F2117]',
    cardBg: 'bg-[#FFF9EF]',
    border: 'border-[#E6D2B2]',
    badgeBg: 'bg-[#7A5130]',
    badgeText: 'text-[#FFE9C2]',
    titleColor: 'text-[#3F2A1A]',
    subColor: 'text-[#7B5D42]',
    barTrack: 'bg-[#EFE0C7]',
    barFill: 'bg-gradient-to-r from-[#C88437] to-[#E9A94F]',
    tipBg: 'bg-[#F8EDDB]',
    tipText: 'text-[#6A4A2E]',
  },
  yard: {
    title: 'Đang ra Sân & Nông Trại...',
    subtitle: 'Vườn cây, chuồng nuôi & bếp củi đang chờ',
    bg: 'from-[#8FD0F5] via-[#BCE8D0] to-[#74BF64]',
    cardBg: 'bg-[#F9FFF5]',
    border: 'border-[#C5E4B8]',
    badgeBg: 'bg-[#368C45]',
    badgeText: 'text-[#F2FFE9]',
    titleColor: 'text-[#214B28]',
    subColor: 'text-[#4E7A53]',
    barTrack: 'bg-[#E1F1DA]',
    barFill: 'bg-gradient-to-r from-[#3FA14E] to-[#74CC58]',
    tipBg: 'bg-[#EDF8E8]',
    tipText: 'text-[#35623A]',
  },
  town: {
    title: 'Đang tới Thị Trấn...',
    subtitle: 'Dạo phố, cửa hàng, Showroom & công viên',
    bg: 'from-[#7FC3F5] via-[#CFE9FC] to-[#87C975]',
    cardBg: 'bg-[#FFFDF8]',
    border: 'border-[#D7E6F4]',
    badgeBg: 'bg-[#2C72B8]',
    badgeText: 'text-[#EEF8FF]',
    titleColor: 'text-[#1F3F63]',
    subColor: 'text-[#517499]',
    barTrack: 'bg-[#E0EEF9]',
    barFill: 'bg-gradient-to-r from-[#3285D4] to-[#65B9F5]',
    tipBg: 'bg-[#EEF6FD]',
    tipText: 'text-[#2C5682]',
  },
  shrine: {
    title: 'Đang tới Đền Mèo Thần Tài...',
    subtitle: 'Đồi hoa anh đào nằm ngay phía trên Thị Trấn',
    bg: 'from-[#F9CFD4] via-[#FFE9E2] to-[#B5372E]',
    cardBg: 'bg-[#FFF8F5]',
    border: 'border-[#F0C8BE]',
    badgeBg: 'bg-[#B53027]',
    badgeText: 'text-[#FDE68A]',
    titleColor: 'text-[#5E1D19]',
    subColor: 'text-[#8F4A42]',
    barTrack: 'bg-[#F8E0DA]',
    barFill: 'bg-gradient-to-r from-[#C83B2E] to-[#F5B041]',
    tipBg: 'bg-[#FDF0EB]',
    tipText: 'text-[#7F322B]',
  },
  dance: {
    title: 'Đang vào Phòng Nhảy...',
    subtitle: 'Sân khấu âm nhạc & đèn pha sẵn sàng!',
    bg: 'from-[#314E9A] via-[#5C89DC] to-[#E68BB6]',
    cardBg: 'bg-[#F8FAFF]',
    border: 'border-[#CFD9F8]',
    badgeBg: 'bg-[#4652C4]',
    badgeText: 'text-[#FDE68A]',
    titleColor: 'text-[#242C6E]',
    subColor: 'text-[#5863A8]',
    barTrack: 'bg-[#E2E8FA]',
    barFill: 'bg-gradient-to-r from-[#4C62DF] to-[#EC6BA8]',
    tipBg: 'bg-[#EEF2FD]',
    tipText: 'text-[#364192]',
  },
  wardrobe: {
    title: 'Đang mở Phòng Thay Đồ...',
    subtitle: 'Phối tóc, trang phục & phụ kiện xinh',
    bg: 'from-[#6B5642] via-[#8F765D] to-[#4A3B2C]',
    cardBg: 'bg-[#FFF9F0]',
    border: 'border-[#E7D8C0]',
    badgeBg: 'bg-[#6F5036]',
    badgeText: 'text-[#FFE9C7]',
    titleColor: 'text-[#3D2C1E]',
    subColor: 'text-[#785E46]',
    barTrack: 'bg-[#EFE3D0]',
    barFill: 'bg-gradient-to-r from-[#A97442] to-[#DEAB62]',
    tipBg: 'bg-[#F7EFE2]',
    tipText: 'text-[#5F452D]',
  },
};

export const MAP_LOADING_TIPS: string[] = [
  'Đền Mèo Thần Tài nằm ngay trên đồi hoa anh đào của Thị Trấn.',
  'Trồng cây và nấu ăn ở bếp củi ngoài sân là cách kiếm Xu ổn định nhất.',
  'Chạm vào tam giác vàng trước cửa để vào Shopping, Showroom hay Phòng Nhảy.',
  'Bạn có thể triệu hồi thú cưỡi từ Túi Tọa Kỵ để dạo Thị Trấn thật nhanh.',
  'Ghé Showroom Tọa Kỵ xem thử Tuần Lộc Mùa Đông bậc S lấp lánh!',
  'Nhấp vào cư dân trên phố để chào hỏi và xem họ dạo chơi.',
];

function renderDestinationIcon(dest: LoadingDestination) {
  const cls = 'h-8 w-8';
  switch (dest) {
    case 'house':
      return <Home className={cls} />;
    case 'yard':
      return <Sprout className={cls} />;
    case 'town':
      return <MapPin className={cls} />;
    case 'shrine':
      return <Sparkles className={cls} />;
    case 'dance':
      return <Music className={cls} />;
    case 'wardrobe':
      return <Shirt className={cls} />;
  }
}

export function MapLoadingOverlay({ state }: { state: MapLoadingState | null }) {
  if (!state) return null;
  const theme = DESTINATION_THEME[state.destination];
  const pct = Math.max(8, Math.min(100, Math.round(state.progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-gradient-to-br p-4 transition-opacity duration-300 ${theme.bg} ${
        state.closing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`w-full max-w-[340px] rounded-3xl border-2 p-6 text-center shadow-2xl transition-transform duration-300 ${theme.cardBg} ${theme.border} ${
          state.closing ? 'scale-95' : 'scale-100'
        }`}
      >
        <div className="mb-4 flex justify-center">
          <div
            className={`flex h-16 w-16 animate-bounce items-center justify-center rounded-2xl shadow-lg ${theme.badgeBg} ${theme.badgeText}`}
          >
            {renderDestinationIcon(state.destination)}
          </div>
        </div>

        <h2 className={`text-lg font-extrabold tracking-tight ${theme.titleColor}`}>
          {theme.title}
        </h2>
        <p className={`mt-1 text-xs font-semibold ${theme.subColor}`}>
          {theme.subtitle}
        </p>

        <div className={`mt-5 h-3 w-full overflow-hidden rounded-full ${theme.barTrack}`}>
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${theme.barFill}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className={`mt-1.5 flex items-center justify-between text-[11px] font-bold ${theme.subColor}`}>
          <span className="animate-pulse">Đang chuẩn bị bản đồ 3D...</span>
          <span className="tabular-nums">{pct}%</span>
        </div>

        <div className={`mt-4 rounded-xl px-3 py-2 text-[11px] font-semibold leading-snug ${theme.tipBg} ${theme.tipText}`}>
          Mẹo: {state.tip}
        </div>
      </div>
    </div>
  );
}
