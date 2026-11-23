import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MinLength,
} from 'class-validator';

export const MOVIE_RATINGS = ['L', '10', '12', '14', '16', '18'] as const;

export class CreateMovieDto {
  @ApiProperty({ example: 'Interstellar' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Uma viagem interestelar em busca de um novo lar' })
  @IsString()
  @MinLength(10)
  description: string;

  @ApiProperty({ example: 169, description: 'Duração em minutos' })
  @IsInt()
  @IsPositive()
  duration: number;

  @ApiProperty({ example: 'Ficção Científica' })
  @IsString()
  @IsNotEmpty()
  genre: string;

  @ApiProperty({ example: '12', enum: MOVIE_RATINGS, description: 'Classificação indicativa' })
  @IsIn(MOVIE_RATINGS)
  rating: string;

  @ApiProperty({ example: '2026-11-01', required: false, description: 'Início de exibição' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ example: '2026-12-31', required: false, description: 'Fim de exibição' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
