import { api } from './client';
import type { Food, Movie, Room, Session, TicketType, TicketWithSession } from '../types';

export interface MovieInput {
  title: string;
  description: string;
  duration: number;
  genre: string;
  rating: string;
  startDate: string;
  endDate: string;
}

export interface RoomInput {
  number: number;
  capacity: number;
  name?: string;
}

export interface SessionInput {
  movieId: number;
  roomId: number;
  date: string; // ISO
  price: number;
}

export interface TicketInput {
  sessionId: number;
  seatNumber: number;
  type: TicketType;
}

/** Na edição de ingresso só dá para trocar assento e tipo. */
export interface TicketUpdateInput {
  seatNumber?: number;
  type?: TicketType;
}

export interface FoodInput {
  name: string;
  category: string;
  price: number;
  description?: string;
  available: boolean;
}

export const moviesApi = {
  list: () => api.get<Movie[]>('/movies'),
  create: (data: MovieInput) => api.post<Movie>('/movies', data),
  update: (id: number, data: Partial<MovieInput>) => api.patch<Movie>(`/movies/${id}`, data),
  remove: (id: number) => api.delete<Movie>(`/movies/${id}`),
};

export const roomsApi = {
  list: () => api.get<Room[]>('/rooms'),
  create: (data: RoomInput) => api.post<Room>('/rooms', data),
  update: (id: number, data: Partial<RoomInput>) => api.patch<Room>(`/rooms/${id}`, data),
  remove: (id: number) => api.delete<Room>(`/rooms/${id}`),
};

export const sessionsApi = {
  list: () => api.get<Session[]>('/sessions'),
  get: (id: number) => api.get<Session>(`/sessions/${id}`),
  create: (data: SessionInput) => api.post<Session>('/sessions', data),
  update: (id: number, data: Partial<SessionInput>) => api.patch<Session>(`/sessions/${id}`, data),
  remove: (id: number) => api.delete<Session>(`/sessions/${id}`),
};

export const ticketsApi = {
  list: () => api.get<TicketWithSession[]>('/tickets'),
  create: (data: TicketInput) => api.post<TicketWithSession>('/tickets', data),
  update: (id: number, data: TicketUpdateInput) => api.patch<TicketWithSession>(`/tickets/${id}`, data),
  remove: (id: number) => api.delete<TicketWithSession>(`/tickets/${id}`),
};

export const foodsApi = {
  list: () => api.get<Food[]>('/foods'),
  create: (data: FoodInput) => api.post<Food>('/foods', data),
  update: (id: number, data: Partial<FoodInput>) => api.patch<Food>(`/foods/${id}`, data),
  remove: (id: number) => api.delete<Food>(`/foods/${id}`),
};

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ access_token: string }>('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    api.post<{ id: number }>('/users', { name, email, password }),
};
