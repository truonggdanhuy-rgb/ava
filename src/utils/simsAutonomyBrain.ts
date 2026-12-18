import { SimActivityKind } from '../components/MySimsHouseViewport3D';
import {
  FurnitureKind,
  HouseRoomId,
  MySimsHouseState,
  PlacedItem,
} from '../types/mysimsHouse';
import {
  CompanionMode,
  getPetNoun,
  getRoomVietnameseName,
  PuppyConfig,
  PuppyNeeds,
  SimBubbleIconId,
  SimNeeds,
  SimPersonality,
} from '../types/simsLife';

export interface AutonomousPlan {
  room: HouseRoomId;
  activity: SimActivityKind | null;
  activityLabel: string;
  thoughtIcon?: SimBubbleIconId;
  durationMs: number;
  visitLover?: boolean;
}

export interface PetAutonomousPlan {
  room: HouseRoomId;
  activityLabel: string;
  thoughtIcon?: SimBubbleIconId;
  durationMs: number;
}

const ALL_ROOMS: HouseRoomId[] = ['living', 'bedroom', 'dining', 'bathroom', 'studio'];

const EDIBLE_FURNITURE = new Set<FurnitureKind>([
  'banana-cake',
  'fruit-bowl',
  'tea-mug',
  'dinner-plates',
  'soup-pot',
  'espresso-maker',
]);

function findRoomWithKind(
  rooms: Record<HouseRoomId, MySimsHouseState>,
  preferredRoom: HouseRoomId,
  kinds: FurnitureKind[]
): { room: HouseRoomId; item: PlacedItem } | null {
  const orderedRooms: HouseRoomId[] = [
    preferredRoom,
    ...ALL_ROOMS.filter((r) => r !== preferredRoom),
  ];
  for (const r of orderedRooms) {
    const items = rooms[r]?.items || [];
    for (const k of kinds) {
      const found = items.find((it) => it.kind === k);
      if (found) return { room: r, item: found };
    }
  }
  return null;
}

function findRoomWithEdible(
  rooms: Record<HouseRoomId, MySimsHouseState>,
  preferredRoom: HouseRoomId
): { room: HouseRoomId; item: PlacedItem } | null {
  const orderedRooms: HouseRoomId[] = [
    preferredRoom,
    ...ALL_ROOMS.filter((r) => r !== preferredRoom),
  ];
  for (const r of orderedRooms) {
    const found = (rooms[r]?.items || []).find((it) => EDIBLE_FURNITURE.has(it.kind));
    if (found) return { room: r, item: found };
  }
  return null;
}

interface CandidateAction {
  score: number;
  plan: AutonomousPlan;
}

/**
 * Superior Cross-Room Utility AI (inspired by The Sims Mobile & Adorable Home).
 * Evaluates needs, time of day, personality, room continuity, actual placed furniture across all 5 rooms,
 * and romantic desire without robotically teleporting behind the player on room switches.
 */
export function evaluateMultiRoomDecision(params: {
  selfName: string;
  loverName: string;
  selfRoom: HouseRoomId;
  loverRoom: HouseRoomId;
  petRoom: HouseRoomId;
  pet: PuppyConfig;
  needs: SimNeeds;
  loverNeeds: SimNeeds;
  personality: SimPersonality;
  companionMode: CompanionMode;
  gameMinutes: number;
  rooms: Record<HouseRoomId, MySimsHouseState>;
}): AutonomousPlan {
  const {
    loverName,
    selfRoom,
    loverRoom,
    petRoom,
    pet,
    needs,
    loverNeeds,
    personality,
    companionMode,
    gameMinutes,
    rooms,
  } = params;

  const hh = Math.floor(gameMinutes / 60) % 24;
  const isMorning = hh >= 6 && hh < 11;
  const isNoon = hh >= 11 && hh < 14;
  const isEvening = hh >= 18 && hh < 22;
  const isNight = hh >= 22 || hh < 6;
  const petName = pet.name || 'Mochi';
  const petNoun = getPetNoun(pet);
  const candidates: CandidateAction[] = [];

  const pushCandidate = (score: number, plan: AutonomousPlan) => {
    const continuityBonus = plan.room === selfRoom ? 8 : 0;
    candidates.push({
      score: score + continuityBonus + Math.random() * 11,
      plan,
    });
  };

  // 1. BLADDER (WC)
  const toiletSpot = findRoomWithKind(rooms, selfRoom, ['toilet-cute']);
  if (toiletSpot && needs.bladder < 55) {
    const urgency = (100 - needs.bladder) * 1.45;
    pushCandidate(urgency, {
      room: toiletSpot.room,
      activity: 'toilet',
      activityLabel: `đang đi vệ sinh ở ${getRoomVietnameseName(toiletSpot.room)}`,
      durationMs: 12000,
    });
  }

  // 2. HYGIENE (Bath / Shower)
  const bathSpot = findRoomWithKind(rooms, selfRoom, ['cozy-bathtub', 'glass-shower']);
  if (bathSpot && (needs.hygiene < 58 || (isEvening && needs.hygiene < 78))) {
    const urgency = (100 - needs.hygiene) * 1.2 + (isEvening ? 14 : 0);
    const isTub = bathSpot.item.kind === 'cozy-bathtub';
    pushCandidate(urgency, {
      room: bathSpot.room,
      activity: isTub ? 'bathtub' : 'shower',
      activityLabel: isTub
        ? `đang ngâm mình thư giãn trong bồn tắm ở ${getRoomVietnameseName(bathSpot.room)}`
        : `đang tắm vòi sen nước ấm ở ${getRoomVietnameseName(bathSpot.room)}`,
      thoughtIcon: 'bath',
      durationMs: 22000,
    });
  }

  // 3. HUNGER (Eat existing dishes or cook)
  if (needs.hunger < 66 || (isMorning && needs.hunger < 82) || (isNoon && needs.hunger < 80)) {
    const edible = findRoomWithEdible(rooms, 'dining');
    const stove = findRoomWithKind(rooms, 'dining', [
      'stove-retro',
      'kitchen-counter',
      'coffee-bar',
    ]);
    const hungerUrgency = (100 - needs.hunger) * 1.25 + (isMorning || isNoon || isEvening ? 15 : 0);

    if (edible) {
      pushCandidate(hungerUrgency + 6, {
        room: edible.room,
        activity: 'eat',
        activityLabel: `đang nhâm nhi đồ ăn ngon ở ${getRoomVietnameseName(edible.room)}`,
        thoughtIcon: edible.item.kind === 'tea-mug' || edible.item.kind === 'espresso-maker' ? 'coffee' : 'food',
        durationMs: 18000,
      });
    }
    if (stove) {
      const cookingForLover = loverNeeds.hunger < 55 || personality === 'warm' || personality === 'caring';
      pushCandidate(hungerUrgency + (personality === 'warm' ? 14 : 4), {
        room: stove.room,
        activity: 'cook',
        activityLabel: cookingForLover
          ? `đang nấu bữa ấm áp cho cả hai ở ${getRoomVietnameseName(stove.room)}`
          : `đang tự pha đồ uống và nấu ăn ở ${getRoomVietnameseName(stove.room)}`,
        thoughtIcon: 'cook',
        durationMs: 24000,
      });
    }
  }

  // 4. ENERGY (Sleep in bed at night or nap on sofa)
  const bedSpot = findRoomWithKind(rooms, 'bedroom', ['cozy-bed']);
  if (bedSpot && (needs.energy < 52 || (isNight && needs.energy < 80))) {
    const sleepUrgency = (100 - needs.energy) * 1.3 + (isNight ? 32 : 0);
    pushCandidate(sleepUrgency, {
      room: bedSpot.room,
      activity: 'bed',
      activityLabel: isNight
        ? `đang nằm ngủ ngon giấc ở ${getRoomVietnameseName(bedSpot.room)}`
        : `đang chợp mắt nghỉ ngơi ở ${getRoomVietnameseName(bedSpot.room)}`,
      thoughtIcon: 'sleep',
      durationMs: isNight ? 32000 : 22000,
    });
  }

  // 5. PERSONALITY & LEISURE HOBBIES ACROSS ROOMS (Adorable Home snapshots!)
  const pianoSpot = findRoomWithKind(rooms, 'studio', ['upright-piano', 'guitar-stand']);
  if (pianoSpot) {
    const score =
      (100 - needs.fun) * 0.85 +
      (personality === 'artistic' ? 28 : 14) +
      (!isNight ? 8 : 0);
    pushCandidate(score, {
      room: pianoSpot.room,
      activity: 'piano',
      activityLabel: `đang say sưa chơi nhạc ở ${getRoomVietnameseName(pianoSpot.room)}`,
      thoughtIcon: 'music',
      durationMs: 25000,
    });
  }

  const tvSpot = findRoomWithKind(rooms, 'living', ['cozy-tv']);
  const sofaSpot = findRoomWithKind(rooms, 'living', ['cozy-sofa', 'cozy-armchair']);
  if (sofaSpot) {
    const score =
      (100 - needs.fun) * 0.7 +
      (100 - needs.energy) * 0.4 +
      (isEvening ? 20 : 12);
    pushCandidate(score, {
      room: sofaSpot.room,
      activity: 'seat',
      activityLabel: tvSpot?.room === sofaSpot.room
        ? `đang ngồi thư giãn trên sofa ở ${getRoomVietnameseName(sofaSpot.room)}`
        : `đang ngồi đọc sách trên ghế êm ở ${getRoomVietnameseName(sofaSpot.room)}`,
      thoughtIcon: tvSpot?.room === sofaSpot.room ? 'tv' : 'coffee',
      durationMs: 24000,
    });
  }

  const pcSpot = findRoomWithKind(rooms, 'studio', ['desktop-pc']);
  if (pcSpot) {
    const score =
      (100 - needs.fun) * 0.75 +
      (personality === 'funny' || personality === 'active' ? 18 : 8);
    pushCandidate(score, {
      room: pcSpot.room,
      activity: 'pc',
      activityLabel: `đang lướt máy tính ở ${getRoomVietnameseName(pcSpot.room)}`,
      thoughtIcon: 'sparkles',
      durationMs: 22000,
    });
  }

  // 6. CARING FOR PET (Go to wherever Mochi currently is!)
  if (petRoom) {
    const petScore =
      22 +
      (personality === 'caring' || personality === 'active' ? 18 : 6) +
      (petRoom === selfRoom ? 8 : 0);
    pushCandidate(petScore, {
      room: petRoom,
      activity: 'pet-sit',
      activityLabel: `đang ngồi cưng nựng bé ${petNoun} ${petName} ở ${getRoomVietnameseName(petRoom)}`,
      thoughtIcon: 'pet',
      durationMs: 20000,
    });
  }

  // 7. AFFECTIONATE LOVER VISIT (Only when emotionally motivated or in 'together' preference)
  const socialNeedBoost = (100 - needs.social) * 0.85;
  const togetherBoost = companionMode === 'together' ? 28 : 0;
  if (selfRoom !== loverRoom) {
    const visitScore = socialNeedBoost + togetherBoost + (personality === 'warm' ? 10 : 2);
    pushCandidate(visitScore, {
      room: loverRoom,
      activity: null,
      activityLabel: `vừa sang ${getRoomVietnameseName(loverRoom)} tìm bạn vì nhớ`,
      thoughtIcon: 'heart',
      durationMs: 18000,
      visitLover: true,
    });
  } else {
    // Already in the same room -> sweet lover check-in
    pushCandidate(18 + togetherBoost * 0.5, {
      room: selfRoom,
      activity: null,
      activityLabel: `đang ở bên cạnh ${loverName} trong ${getRoomVietnameseName(selfRoom)}`,
      thoughtIcon: 'double-heart',
      durationMs: 16000,
      visitLover: true,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return (
    candidates[0]?.plan || {
      room: selfRoom,
      activity: null,
      activityLabel: `đang dạo quanh ${getRoomVietnameseName(selfRoom)}`,
      durationMs: 18000,
    }
  );
}

/**
 * Independent multi-room AI for the household Pet (Cat or Dog).
 * Wanders rooms autonomously like Adorable Home cats: seeks kitchen when hungry, bedroom at night,
 * cozy rugs or visits one of the lovers!
 */
export function evaluatePetMultiRoomDecision(params: {
  pet: PuppyConfig;
  petRoom: HouseRoomId;
  puppyNeeds: PuppyNeeds;
  playerRoom: HouseRoomId;
  partnerRoom: HouseRoomId;
  gameMinutes: number;
  rooms: Record<HouseRoomId, MySimsHouseState>;
}): PetAutonomousPlan {
  const { petRoom, puppyNeeds, playerRoom, partnerRoom, gameMinutes, rooms } = params;
  const hh = Math.floor(gameMinutes / 60) % 24;
  const isNight = hh >= 22 || hh < 6;
  const candidates: Array<{ score: number; plan: PetAutonomousPlan }> = [];

  // Hungry -> go to dining / kitchen
  if (puppyNeeds.hunger < 65) {
    candidates.push({
      score: (100 - puppyNeeds.hunger) * 1.4 + Math.random() * 10,
      plan: {
        room: 'dining',
        activityLabel: 'đang quanh quẩn trong bếp chờ đồ ăn ngon',
        thoughtIcon: 'food',
        durationMs: 22000,
      },
    });
  }

  // Night -> cozy bedroom nap
  if (isNight) {
    candidates.push({
      score: 48 + Math.random() * 12,
      plan: {
        room: 'bedroom',
        activityLabel: 'đang cuộn tròn ngủ khò ở phòng ngủ',
        thoughtIcon: 'sleep',
        durationMs: 28000,
      },
    });
  }

  // Sunbathe on living rug
  const rugRoom =
    ALL_ROOMS.find((r) => rooms[r]?.items.some((i) => i.kind === 'cozy-rug')) || 'living';
  candidates.push({
    score: 26 + (petRoom === rugRoom ? 10 : 0) + Math.random() * 14,
    plan: {
      room: rugRoom,
      activityLabel: `đang nằm phơi nắng trên thảm ở ${getRoomVietnameseName(rugRoom)}`,
      thoughtIcon: 'heart',
      durationMs: 24000,
    },
  });

  // Visit either lover when playful/social
  const targetLoverRoom = Math.random() < 0.5 ? playerRoom : partnerRoom;
  candidates.push({
    score: (100 - puppyNeeds.fun) * 0.7 + 22 + Math.random() * 14,
    plan: {
      room: targetLoverRoom,
      activityLabel: `đang lon ton quấn chân ở ${getRoomVietnameseName(targetLoverRoom)}`,
      thoughtIcon: 'sparkles',
      durationMs: 20000,
    },
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].plan;
}
