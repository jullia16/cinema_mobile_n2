import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService], // Essencial: expõe o UsersService para o AuthModule poder usar
})
export class UsersModule {} // <-- A palavra 'export' aqui é o que resolve o erro