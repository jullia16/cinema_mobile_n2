import { z } from 'zod';
import { FOOD_CATEGORIES, RATINGS } from './types';

/** Converte o resultado do Zod em { campo: mensagem } para exibir nos inputs. */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown,
): { data: z.infer<S>; errors: null } | { data: null; errors: FieldErrors<z.input<S>> } {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? '_');
    errors[key] ??= issue.message;
  }
  return { data: null, errors: errors as FieldErrors<z.input<S>> };
}

// ---------- Filmes ----------
export const movieSchema = z
  .object({
    title: z.string().trim().min(1, 'O título é obrigatório'),
    description: z.string().trim().min(10, 'A sinopse deve ter no mínimo 10 caracteres'),
    rating: z.enum(RATINGS, 'Selecione a classificação'),
    duration: z.coerce
      .number('Informe a duração')
      .int('Use minutos inteiros')
      .positive('A duração deve ser maior que 0'),
    genre: z.string().min(1, 'Selecione o gênero'),
    startDate: z.string().min(1, 'Informe a data inicial de exibição'),
    endDate: z.string().min(1, 'Informe a data final de exibição'),
  })
  .refine((m) => !m.startDate || !m.endDate || m.endDate >= m.startDate, {
    path: ['endDate'],
    message: 'A data final deve ser igual ou posterior à inicial',
  });

export type MovieForm = z.input<typeof movieSchema>;

// ---------- Salas ----------
export const roomSchema = z.object({
  number: z.coerce
    .number('Informe o número da sala')
    .int('Número inválido')
    .positive('O número deve ser maior que 0'),
  capacity: z.coerce
    .number('Informe a capacidade')
    .int('Capacidade inválida')
    .positive('A capacidade deve ser maior que 0')
    .max(500, 'Capacidade máxima de 500 lugares'),
  name: z.string().trim().optional(),
});

export type RoomForm = z.input<typeof roomSchema>;

// ---------- Sessões ----------
/**
 * Na edição, `originalDate` é a data atual da sessão (formato datetime-local):
 * se ela não for alterada, não bloqueamos por ser retroativa (ex.: só ajustar o preço).
 */
export const makeSessionSchema = (originalDate?: string) =>
  z.object({
    movieId: z.coerce.number().int().positive('Selecione um filme'),
    roomId: z.coerce.number().int().positive('Selecione uma sala'),
    date: z
      .string()
      .min(1, 'Informe a data e o horário')
      .refine(
        (v) => v === originalDate || new Date(v).getTime() >= Date.now(),
        'A data da sessão não pode ser retroativa',
      ),
    price: z.coerce.number('Informe o valor').positive('O valor deve ser maior que 0'),
  });

export const sessionSchema = makeSessionSchema();

export type SessionForm = z.input<typeof sessionSchema>;

// ---------- Ingressos ----------
export const ticketSchema = z.object({
  type: z.enum(['INTEIRA', 'MEIA'], 'Escolha Inteira ou Meia'),
  seatNumber: z.coerce.number().int().positive('Selecione um assento'),
});

export type TicketForm = z.input<typeof ticketSchema>;

// ---------- Alimentos (lanches) ----------
export const foodSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do alimento'),
  category: z.enum(FOOD_CATEGORIES, 'Selecione a categoria'),
  price: z.coerce.number('Informe o preço').positive('O preço deve ser maior que 0'),
  description: z.string().trim().optional(),
  available: z.boolean(),
});

export type FoodForm = z.input<typeof foodSchema>;

// ---------- Login ----------
export const loginSchema = z.object({
  email: z.email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Informe seu nome'),
  email: z.email('E-mail inválido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
});
