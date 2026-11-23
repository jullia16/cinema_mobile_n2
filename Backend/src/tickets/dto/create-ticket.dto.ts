import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsPositive } from 'class-validator';

export const TICKET_TYPES = ['INTEIRA', 'MEIA'] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export class CreateTicketDto {
  @ApiProperty({ example: 1, description: 'ID da sessão' })
  @IsInt()
  sessionId: number;

  @ApiProperty({ example: 12, description: 'Número do assento escolhido' })
  @IsInt()
  @IsPositive()
  seatNumber: number;

  @ApiProperty({ example: 'INTEIRA', enum: TICKET_TYPES })
  @IsIn(TICKET_TYPES)
  type: TicketType;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsInt()
  userId?: number;
}
