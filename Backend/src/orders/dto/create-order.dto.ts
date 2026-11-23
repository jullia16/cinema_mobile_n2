import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsPositive, Max, ValidateNested } from 'class-validator';

export class OrderItemDto {
  @ApiProperty({ example: 1, description: 'ID do alimento/combo' })
  @IsInt()
  foodId: number;

  @ApiProperty({ example: 2 })
  @IsInt()
  @IsPositive()
  @Max(20)
  quantity: number;
}

export class CreateOrderDto {
  @ApiProperty({ type: [OrderItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
