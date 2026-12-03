import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { Movie } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../messaging/kafka.service';

export const MOVIE_CREATED_TOPIC = 'cinema.movies.created';
const CONSUMER_GROUP = 'cinema-notifications';

/** Mensagem publicada no Kafka quando um filme é cadastrado. */
export interface MovieCreatedEvent {
  movieId: number;
  title: string;
  genre: string;
  rating: string;
  createdAt: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kafka: KafkaService,
  ) {}

  onModuleInit() {
    // Consumidor: cada filme novo publicado vira uma notificação para o app mobile
    this.kafka.subscribe(MOVIE_CREATED_TOPIC, CONSUMER_GROUP, (payload) =>
      this.handleMovieCreated(payload as MovieCreatedEvent),
    );
  }

  /** Produtor: chamado pelo MoviesService depois de cadastrar um filme. */
  async publishMovieCreated(movie: Movie) {
    const event: MovieCreatedEvent = {
      movieId: movie.id,
      title: movie.title,
      genre: movie.genre,
      rating: movie.rating,
      createdAt: movie.createdAt.toISOString(),
    };

    const sent = await this.kafka.publish(MOVIE_CREATED_TOPIC, event, String(movie.id));
    if (!sent) {
      // sem Kafka disponível, grava direto para o app não perder a notificação
      this.logger.warn(`Kafka indisponível: notificação do filme ${movie.id} gravada sem mensageria.`);
      await this.handleMovieCreated(event);
    }
  }

  private async handleMovieCreated(event: MovieCreatedEvent) {
    // evita duplicar se a mesma mensagem for entregue de novo
    const exists = await this.prisma.notification.findFirst({
      where: { type: 'MOVIE_CREATED', movieId: event.movieId },
    });
    if (exists) return;

    await this.prisma.notification.create({
      data: {
        type: 'MOVIE_CREATED',
        title: 'Novo filme em cartaz! 🎬',
        body: `${event.title} (${event.genre}, ${event.rating === 'L' ? 'Livre' : `${event.rating} anos`}) já está disponível.`,
        movieId: event.movieId,
      },
    });
  }

  findAll(afterId = 0) {
    return this.prisma.notification.findMany({
      where: { id: { gt: afterId } },
      orderBy: { id: 'desc' },
      take: 50,
    });
  }

  async remove(id: number) {
    const { count } = await this.prisma.notification.deleteMany({ where: { id } });
    if (count === 0) throw new NotFoundException(`Notificação ${id} não encontrada`);
  }

  async removeAll() {
    const { count } = await this.prisma.notification.deleteMany();
    return { deleted: count };
  }
}
