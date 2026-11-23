import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTicketDto) {
    const session = await this.prisma.session.findUnique({
      where: { id: dto.sessionId },
      include: { room: true },
    });

    if (!session) {
      throw new BadRequestException('Sessão inexistente');
    }

    if (dto.seatNumber > session.room.capacity || dto.seatNumber < 1) {
      throw new BadRequestException(`Assento inválido. Escolha entre 1 e ${session.room.capacity}`);
    }

    const taken = await this.prisma.ticket.findFirst({
      where: { sessionId: dto.sessionId, seatNumber: dto.seatNumber },
    });

    if (taken) {
      throw new BadRequestException('Este assento já foi comprado.');
    }

    // Valor calculado no servidor: meia-entrada = 50% do valor da inteira
    const price = dto.type === 'MEIA' ? session.price / 2 : session.price;

    return this.prisma.ticket.create({
      data: { ...dto, price },
      include: { session: { include: { movie: true, room: true } } },
    });
  }

  findAll() {
    return this.prisma.ticket.findMany({
      include: { session: { include: { movie: true, room: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: number, dto: UpdateTicketDto) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: { session: { include: { room: true } } },
    });
    if (!ticket) throw new NotFoundException('Ingresso não encontrado');
    const { session } = ticket;

    const seatNumber = dto.seatNumber ?? ticket.seatNumber;
    if (seatNumber > session.room.capacity || seatNumber < 1) {
      throw new BadRequestException(`Assento inválido. Escolha entre 1 e ${session.room.capacity}`);
    }
    if (seatNumber !== ticket.seatNumber) {
      const taken = await this.prisma.ticket.findFirst({
        where: { sessionId: ticket.sessionId, seatNumber, NOT: { id } },
      });
      if (taken) throw new BadRequestException('Este assento já foi comprado.');
    }

    // se o tipo mudar, recalcula o valor a partir do preço atual da sessão
    const type = dto.type ?? ticket.type;
    const price = type === ticket.type ? ticket.price : type === 'MEIA' ? session.price / 2 : session.price;

    return this.prisma.ticket.update({
      where: { id },
      data: { seatNumber, type, price },
      include: { session: { include: { movie: true, room: true } } },
    });
  }

  async remove(id: number) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ingresso não encontrado');
    return this.prisma.ticket.delete({ where: { id } });
  }
}
