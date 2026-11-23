import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@Injectable()
export class SessionsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSessionDto) {
    const date = new Date(dto.date);
    if (date.getTime() < Date.now()) {
      throw new BadRequestException('A data da sessão não pode ser retroativa');
    }

    const [movie, room] = await Promise.all([
      this.prisma.movie.findUnique({ where: { id: dto.movieId } }),
      this.prisma.room.findUnique({ where: { id: dto.roomId } }),
    ]);
    if (!movie) throw new BadRequestException('Filme inexistente');
    if (!room) throw new BadRequestException('Sala inexistente');

    return this.prisma.session.create({
      data: { date, price: dto.price, movieId: dto.movieId, roomId: dto.roomId },
      include: { movie: true, room: true },
    });
  }

  findAll() {
    return this.prisma.session.findMany({
      include: { movie: true, room: true, tickets: true },
      orderBy: { date: 'asc' },
    });
  }

  async findOne(id: number) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: { movie: true, room: true, tickets: true },
    });
    if (!session) throw new NotFoundException('Sessão não encontrada');
    return session;
  }

  async update(id: number, dto: UpdateSessionDto) {
    const current = await this.findOne(id);

    let date: Date | undefined;
    if (dto.date !== undefined) {
      date = new Date(dto.date);
      // só valida se a data mudou (permite, p.ex., ajustar o preço de uma sessão já passada)
      if (date.getTime() !== current.date.getTime() && date.getTime() < Date.now()) {
        throw new BadRequestException('A data da sessão não pode ser retroativa');
      }
    }

    if (dto.movieId !== undefined && dto.movieId !== current.movieId) {
      const movie = await this.prisma.movie.findUnique({ where: { id: dto.movieId } });
      if (!movie) throw new BadRequestException('Filme inexistente');
    }

    if (dto.roomId !== undefined && dto.roomId !== current.roomId) {
      const room = await this.prisma.room.findUnique({ where: { id: dto.roomId } });
      if (!room) throw new BadRequestException('Sala inexistente');
      const highestSeat = Math.max(0, ...current.tickets.map((t) => t.seatNumber));
      if (highestSeat > room.capacity) {
        throw new BadRequestException(
          `A sala ${room.number} tem ${room.capacity} lugares, mas já há ingresso vendido para o assento ${highestSeat}`,
        );
      }
    }

    // ingressos já vendidos mantêm o valor pago, mesmo que o preço da sessão mude
    return this.prisma.session.update({
      where: { id },
      data: { date, price: dto.price, movieId: dto.movieId, roomId: dto.roomId },
      include: { movie: true, room: true, tickets: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    // ingressos da sessão são removidos em cascata
    return this.prisma.session.delete({ where: { id } });
  }
}
