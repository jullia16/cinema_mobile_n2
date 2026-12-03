import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { Movie } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../messaging/kafka.service';

export const MOVIE_CREATED_TOPIC = 'cinema.movies.created';
const CONSUMER_GROUP = 'cinema-notifications';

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
    this.kafka.subscribe(MOVIE_CREATED_TOPIC, CONSUMER_GROUP, (payload) =>
      this.handleMovieCreated(payload as MovieCreatedEvent),
    );
  }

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
      
      this.logger.warn(`Kafka indisponível: notificação do filme ${movie.id} gravada sem mensageria.`);
      await this.handleMovieCreated(event);
    }
  }

  private async handleMovieCreated(event: MovieCreatedEvent) {
   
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
