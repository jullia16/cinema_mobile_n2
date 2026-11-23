import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsPositive } from 'class-validator';
import { TICKET_TYPES } from './create-ticket.dto';
import type { TicketType } from './create-ticket.dto';

/** Na edição só é possível trocar o assento e/ou o tipo — a sessão continua a mesma. */
export class UpdateTicketDto {
  @ApiProperty({ example: 15, required: false, description: 'Novo número do assento' })
  @IsOptional()
  @IsInt()
  @IsPositive()
  seatNumber?: number;

  @ApiProperty({ example: 'MEIA', enum: TICKET_TYPES, required: false })
  @IsOptional()
  @IsIn(TICKET_TYPES)
  type?: TicketType;
}
