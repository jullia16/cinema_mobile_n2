import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

const ORDER_INCLUDE = { items: true } as const;

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateOrderDto) {
    // junta itens repetidos (mesmo foodId) somando as quantidades
    const quantities = new Map<number, number>();
    for (const { foodId, quantity } of dto.items) {
      quantities.set(foodId, (quantities.get(foodId) ?? 0) + quantity);
    }

    const foods = await this.prisma.food.findMany({ where: { id: { in: [...quantities.keys()] } } });
    for (const foodId of quantities.keys()) {
      const food = foods.find((f) => f.id === foodId);
      if (!food) throw new BadRequestException(`Item ${foodId} não existe no cardápio`);
      if (!food.available) throw new BadRequestException(`${food.name} está indisponível no momento`);
    }

    // preço sempre calculado no servidor, a partir do cardápio atual
    const items = foods.map((food) => ({
      foodId: food.id,
      name: food.name,
      unitPrice: food.price,
      quantity: quantities.get(food.id)!,
    }));
    const total = Math.round(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) * 100) / 100;

    return this.prisma.foodOrder.create({
      data: { userId, total, items: { create: items } },
      include: ORDER_INCLUDE,
    });
  }

  findMine(userId: number) {
    return this.prisma.foodOrder.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findAll() {
    return this.prisma.foodOrder.findMany({
      include: { ...ORDER_INCLUDE, user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
