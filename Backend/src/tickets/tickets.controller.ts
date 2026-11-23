import { Controller, Get, Post, Patch, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { BuyTicketsDto } from './dto/buy-tickets.dto';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @ApiOperation({ summary: 'Comprar/vender ingresso' })
  create(@Body() dto: CreateTicketDto) {
    return this.ticketsService.create(dto);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Post('me')
  @ApiOperation({ summary: 'Comprar um ou mais ingressos para o usuário logado (app mobile)' })
  buy(@CurrentUser() user: AuthUser, @Body() dto: BuyTicketsDto) {
    return this.ticketsService.buy(user.userId, dto);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  @ApiOperation({ summary: 'Meus ingressos (usuário logado)' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.ticketsService.findMine(user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar bilhetes emitidos' })
  findAll() {
    return this.ticketsService.findAll();
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  @ApiOperation({ summary: 'Editar ingresso: assento e/ou tipo (Requer Login)' })
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.ticketsService.update(+id, dto);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  @ApiOperation({ summary: 'Remover/cancelar ingresso (Requer Login)' })
  remove(@Param('id') id: string) {
    return this.ticketsService.remove(+id);
  }
}
