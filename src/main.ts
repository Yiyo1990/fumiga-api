import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

if (existsSync('.env')) {
  loadEnvFile('.env');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const origin = process.env.CORS_ORIGIN?.trim();
  if (origin) {
    app.enableCors({ origin, credentials: true });
  }

  app.setGlobalPrefix('api/v1');
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('SiFumiga API')
      .setDescription(
        'Autenticación, usuarios, clientes, instalaciones, dispositivos, servicios, inspecciones, evidencias de actividad, cierre y catálogos de formulario.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('sifumiga_refresh', undefined, 'refresh')
      .build(),
  );
  SwaggerModule.setup('docs', app, document);

  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();