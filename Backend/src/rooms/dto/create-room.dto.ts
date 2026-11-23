import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({ example: 1, description: 'Número da sala' })
  @IsInt()
  @IsPositive()
  number: number;

  @ApiProperty({ example: 'IMAX', required: false, description: 'Nome/apelido opcional' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: 100, description: 'Lotação máxima' })
  @IsInt()
  @IsPositive()
  capacity: number;
}
