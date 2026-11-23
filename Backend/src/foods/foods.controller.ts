import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FoodsService } from './foods.service';
import { CreateFoodDto } from './dto/create-food.dto';
import { UpdateFoodDto } from './dto/update-food.dto';

@ApiTags('foods')
@Controller('foods')
export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar lanches (Público)' })
  findAll() {
    return this.foodsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter um alimento' })
  findOne(@Param('id') id: string) {
    return this.foodsService.findOne(+id);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Post()
  @ApiOperation({ summary: 'Cadastrar alimento (Requer Login)' })
  create(@Body() dto: CreateFoodDto) {
    return this.foodsService.create(dto);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  @ApiOperation({ summary: 'Editar alimento (Requer Login)' })
  update(@Param('id') id: string, @Body() dto: UpdateFoodDto) {
    return this.foodsService.update(+id, dto);
  }

  @ApiBearerAuth('token')
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  @ApiOperation({ summary: 'Remover alimento (Requer Login)' })
  remove(@Param('id') id: string) {
    return this.foodsService.remove(+id);
  }
}
