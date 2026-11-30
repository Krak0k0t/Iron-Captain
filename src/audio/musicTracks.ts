export interface MusicTrackMeta {
  id: string;
  fileName: string;
  titleRu: string;
  titleEn: string;
  situationRu: string;
  situationEn: string;
  repoUrl: string;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'will',
    fileName: "Iron Captain's Will.ogg",
    titleRu: 'Воля Железного Капитана',
    titleEn: "Iron Captain's Will",
    situationRu: 'Стартовый причал и заход на смену',
    situationEn: 'Harbor Launch & Shift Entry',
    repoUrl: "https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/Iron%20Captain's%20Will.ogg",
  },
  {
    id: 'swamps',
    fileName: 'The Swamps are Always Watching.ogg',
    titleRu: 'Болота Сектора Твин-4 не спят',
    titleEn: 'The Swamps Are Watching',
    situationRu: 'Разведка в тумане и поиск реле',
    situationEn: 'Fog Patrol & Relay Recon',
    repoUrl: 'https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/The%20Swamps%20are%20Always%20Watching.ogg',
  },
  {
    id: 'yaga',
    fileName: "Baba Yaga's Forest.ogg",
    titleRu: 'Тропа Яги: Лог под стальной кроной',
    titleEn: "Yaga's Iron Canopy",
    situationRu: 'Совет экипажа и чёрные ящики',
    situationEn: 'Crew Briefing & Black-Box Lore',
    repoUrl: "https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/Baba%20Yaga's%20Forest.ogg",
  },
  {
    id: 'badabum',
    fileName: 'Badabum.ogg',
    titleRu: 'Бадабум! Сброс сорокатонника',
    titleEn: 'Badabum · 40-Ton Drop',
    situationRu: 'Штурм, кран-момент и перегрузка',
    situationEn: 'Assault, Crane Drop & Overcharge',
    repoUrl: 'https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/Badabum.ogg',
  },
  {
    id: 'survive',
    fileName: 'I, Captain Iron, Shall Survive.ogg',
    titleRu: 'Я, Капитан Железо, выстою',
    titleEn: 'I Shall Survive · Last Mooring',
    situationRu: 'Финальный рубеж и оборона «Полины Л.»',
    situationEn: 'Final Stand & Polina L. Defense',
    repoUrl: 'https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/I,%20Captain%20Iron,%20Shall%20Survive.ogg',
  },
  {
    id: 'rest',
    fileName: "Iron Captain's Rest.ogg",
    titleRu: 'Тихая гавань Капитана',
    titleEn: "Captain's Harbor Rest",
    situationRu: 'Пауза, медпункт и торги на бирже',
    situationEn: 'Pause, Clinic & Exchange Deck',
    repoUrl: "https://raw.githubusercontent.com/Krak0k0t/Iron-Captain/main/Iron%20Captain's%20Rest.ogg",
  },
];

export function getNextCarouselTrackIndex(currentIndex: number, total: number, delta = 1): number {
  if (total <= 0) return 0;
  return ((currentIndex + delta) % total + total) % total;
}
