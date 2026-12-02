/** Персонажи-тренеры (как на Chess.com): у каждого свой стиль игры. */
export type CoachStyle = 'solid' | 'aggressive' | 'defensive' | 'tricky';

export interface Coach {
  id: string;
  name: string;
  title: string;
  icon: string;
  /** уровень Stockfish по умолчанию для этого тренера */
  level: number;
  style: CoachStyle;
  bio: string;
  quote: string;
}

export const COACHES: Coach[] = [
  {
    id: 'sofia',
    name: 'София',
    title: '«Тактик»',
    icon: '⚔️',
    level: 8,
    style: 'aggressive',
    bio: 'Атакующие манёвры, взятия и шахи — если оценка позволяет.',
    quote: 'Давайте атаковать!',
  },
  {
    id: 'maxim',
    name: 'Максим',
    title: '«Защитник»',
    icon: '🛡️',
    level: 5,
    style: 'defensive',
    bio: 'Спокойная позиционная игра без лишнего риска.',
    quote: 'Сначала думайте о безопасности.',
  },
  {
    id: 'garry',
    name: 'Гарри',
    title: '«Хитрец»',
    icon: '🎭',
    level: 6,
    style: 'tricky',
    bio: 'Неожиданные ходы и дебютные ловушки.',
    quote: 'Попробуем что-нибудь нестандартное.',
  },
  {
    id: 'elvira',
    name: 'Эльвира',
    title: '«Мастер»',
    icon: '👑',
    level: 10,
    style: 'solid',
    bio: 'Максимальная сила Stockfish для самых сильных.',
    quote: 'Покажу высший класс.',
  },
  {
    id: 'pavel',
    name: 'Павел',
    title: '«Наставник»',
    icon: '🎓',
    level: 2,
    style: 'solid',
    bio: 'Тренер для тех, кто только начинает.',
    quote: 'Начнём с простого.',
  },
];

export function findCoach(id: string | undefined): Coach | undefined {
  return COACHES.find((c) => c.id === id);
}
