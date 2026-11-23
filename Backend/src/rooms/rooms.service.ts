import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateRoomDto) {
    const existing = await this.prisma.room.findFirst({ where: { number: dto.number } });
    if (existing) {
      throw new ConflictException(`Já existe uma sala com o número ${dto.number}`);
    }
    return this.prisma.room.create({ data: dto });
  }

  findAll() {
    return this.prisma.room.findMany({ orderBy: { number: 'asc' } });
  }

  findOne(id: number) {
    return this.prisma.room.findUnique({ where: { id } });
  }

  async update(id: number, dto: UpdateRoomDto) {
    const room = await this.findOne(id);
    if (!room) throw new NotFoundException('Sala não encontrada');

    if (dto.number !== undefined && dto.number !== room.number) {
      const existing = await this.prisma.room.findFirst({ where: { number: dto.number, NOT: { id } } });
      if (existing) throw new ConflictException(`Já existe uma sala com o número ${dto.number}`);
    }

    // não deixa reduzir a capacidade abaixo de um assento já vendido
    if (dto.capacity !== undefined && dto.capacity < room.capacity) {
      const highest = await this.prisma.ticket.findFirst({
        where: { session: { roomId: id }, seatNumber: { gt: dto.capacity } },
        orderBy: { seatNumber: 'desc' },
      });
      if (highest) {
        throw new BadRequestException(
          `Há ingresso vendido para o assento ${highest.seatNumber}; a capacidade não pode ser menor que isso`,
        );
      }
    }

    return this.prisma.room.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    const room = await this.findOne(id);
    if (!room) throw new NotFoundException('Sala não encontrada');
    // sessões da sala (e seus ingressos) são removidas em cascata
    return this.prisma.room.delete({ where: { id } });
  }
}
