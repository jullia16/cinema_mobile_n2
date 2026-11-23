import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsPositive, ValidateNested } from 'class-validator';
import { TICKET_TYPES, type TicketType } from './create-ticket.dto';

export class SeatChoiceDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  @IsPositive()
  seatNumber: number;

  @ApiProperty({ example: 'INTEIRA', enum: TICKET_TYPES })
  @IsIn(TICKET_TYPES)
  type: TicketType;
}

/** Compra de um ou mais assentos de uma sessão pelo usuário logado (app mobile). */
export class BuyTicketsDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  sessionId: number;

  @ApiProperty({ type: [SeatChoiceDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => SeatChoiceDto)
  seats: SeatChoiceDto[];
}
