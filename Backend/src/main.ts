import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Permite conexão com o front-end HTML/JS
  app.enableCors();

  // 2. Validação automática dos DTOs
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // 3. Configuração do Swagger com suporte a Token JWT
  const config = new DocumentBuilder()
    .setTitle('API Gerência Cinema')
    .setDescription('Documentação da API com NestJS, Prisma e JWT')
    .setVersion('1.0')
    .addTag('auth')
    .addTag('users')
    .addTag('movies')
    .addTag('rooms')
    .addTag('sessions')
    .addTag('tickets')
    .addTag('foods')
    .addTag('orders')
    .addTag('notifications')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        in: 'header',
      },
      'token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`Aplicação rodando em: http://localhost:${port}/api`);
}
bootstrap();