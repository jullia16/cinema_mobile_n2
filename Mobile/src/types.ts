// Formatos devolvidos pela API (Backend NestJS). Datas chegam como string ISO.

export interface User {
  id: number;
  name: string | null;
  email: string;
}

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
}

export interface FoodOrderItem {
  id: number;
  foodId: number | null;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface FoodOrder {
  id: number;
  total: number;
  createdAt: string;
  items: FoodOrderItem[];
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  movieId: number | null;
  createdAt: string;
}
