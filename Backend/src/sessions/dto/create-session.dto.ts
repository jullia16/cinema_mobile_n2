import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNumber, IsPositive } from 'class-validator';

export class CreateSessionDto {
  @ApiProperty({ example: '2026-12-15T19:30:00.000Z' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: 35.5, description: 'Valor da inteira' })
  @IsNumber()
  @IsPositive()
  price: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  movieId: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  roomId: number;
}
