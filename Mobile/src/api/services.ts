import { api } from './client';
import type {
  AppNotification,
  Food,
  FoodOrder,
  Movie,
  Session,
  TicketType,
  TicketWithSession,
  User,
} from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ access_token: string; user: User }>('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) => api.post<User>('/users', { name, email, password }),
  me: () => api.get<User>('/auth/me'),
};

export const moviesApi = {
  list: () => api.get<Movie[]>('/movies'),
  get: (id: number) => api.get<Movie>(`/movies/${id}`),
};

export const sessionsApi = {
  list: () => api.get<Session[]>('/sessions'),
  get: (id: number) => api.get<Session>(`/sessions/${id}`),
};

export interface SeatChoice {
  seatNumber: number;
  type: TicketType;
}

export const ticketsApi = {
  buy: (sessionId: number, seats: SeatChoice[]) =>
    api.post<TicketWithSession[]>('/tickets/me', { sessionId, seats }),
  mine: () => api.get<TicketWithSession[]>('/tickets/me'),
};

export const foodsApi = {
  list: () => api.get<Food[]>('/foods'),
};

export const ordersApi = {
  create: (items: { foodId: number; quantity: number }[]) => api.post<FoodOrder>('/orders', { items }),
  mine: () => api.get<FoodOrder[]>('/orders/me'),
};

export const notificationsApi = {
  list: (afterId = 0) => api.get<AppNotification[]>(`/notifications?afterId=${afterId}`),
  remove: (id: number) => api.delete(`/notifications/${id}`),
  removeAll: () => api.delete<{ deleted: number }>('/notifications'),
};
