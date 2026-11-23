import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export const FOOD_CATEGORIES = ['Pipoca', 'Bebida', 'Doce', 'Salgado', 'Combo'] as const;

export class CreateFoodDto {
  @ApiProperty({ example: 'Pipoca grande' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Pipoca salgada com manteiga, 500 g', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Pipoca', enum: FOOD_CATEGORIES })
  @IsIn(FOOD_CATEGORIES)
  category: string;

  @ApiProperty({ example: 24.9, description: 'Preço em reais' })
  @IsNumber()
  @IsPositive()
  price: number;

  @ApiProperty({ example: true, required: false, description: 'Disponível para venda' })
  @IsOptional()
  @IsBoolean()
  available?: boolean;
}
