import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';

@Injectable()
export class MoviesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateMovieDto) {
    const startDate = dto.startDate ? new Date(dto.startDate) : undefined;
    const endDate = dto.endDate ? new Date(dto.endDate) : undefined;
    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException('A data final de exibição deve ser posterior à inicial');
    }
    return this.prisma.movie.create({ data: { ...dto, startDate, endDate } });
  }

  findAll() {
    return this.prisma.movie.findMany({ orderBy: { title: 'asc' } });
  }

  async findOne(id: number) {
    const movie = await this.prisma.movie.findUnique({ where: { id } });
    if (!movie) throw new NotFoundException('Filme não encontrado');
    return movie;
  }

  async update(id: number, dto: UpdateMovieDto) {
    const current = await this.findOne(id);
    const startDate = dto.startDate ? new Date(dto.startDate) : current.startDate;
    const endDate = dto.endDate ? new Date(dto.endDate) : current.endDate;
    if (startDate && endDate && endDate < startDate) {
      throw new BadRequestException('A data final de exibição deve ser posterior à inicial');
    }
    return this.prisma.movie.update({ where: { id }, data: { ...dto, startDate, endDate } });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.movie.delete({ where: { id } });
  }
}
