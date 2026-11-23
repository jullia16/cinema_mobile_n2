// Tipos espelhando os modelos do Prisma (Backend/prisma/schema.prisma)

export interface Movie {
  id: number;
  title: string;
  description: string | null;
  duration: number;
  genre: string;
  rating: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
}

export interface Room {
  id: number;
  number: number;
  name: string | null;
  capacity: number;
  createdAt: string;
}

export type TicketType = 'INTEIRA' | 'MEIA';

export interface Ticket {
  id: number;
  seatNumber: number;
  type: TicketType;
  price: number;
  sessionId: number;
  userId: number | null;
  createdAt: string;
}

export interface Session {
  id: number;
  date: string;
  price: number;
  movieId: number;
  roomId: number;
  movie: Movie;
  room: Room;
  tickets: Ticket[];
  createdAt: string;
}

export interface TicketWithSession extends Ticket {
  session: Omit<Session, 'tickets'>;
}

export interface Food {
  id: number;
  name: string;
  description: string | null;
  category: string;
  price: number;
  available: boolean;
  createdAt: string;
}

export const FOOD_CATEGORIES = ['Pipoca', 'Bebida', 'Doce', 'Salgado', 'Combo'] as const;

export const RATINGS = ['L', '10', '12', '14', '16', '18'] as const;

export const GENRES = [
  'Ação',
  'Animação',
  'Aventura',
  'Comédia',
  'Documentário',
  'Drama',
  'Fantasia',
  'Ficção Científica',
  'Musical',
  'Romance',
  'Suspense',
  'Terror',
] as const;
