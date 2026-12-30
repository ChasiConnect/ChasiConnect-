import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { static as serveStatic } from 'express';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const imagesDirectory = resolve(process.cwd(), process.env.IMAGE_UPLOAD_DIR || './images');
  mkdirSync(imagesDirectory, { recursive: true });
  app.use('/uploads', serveStatic(imagesDirectory, { fallthrough: false, maxAge: '1d' }));

  app.setGlobalPrefix('api');
  const corsOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins.length > 0
      ? corsOrigins
      : process.env.NODE_ENV === 'production'
        ? false
        : true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('CashiConnect API')
    .setDescription(
      'All CashiConnect endpoints.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .addSecurityRequirements('access-token')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  for (const [path, pathItem] of Object.entries(swaggerDocument.paths ?? {})) {
    if (!path.endsWith('/auth/login') && !path.endsWith('/auth/register')) continue;
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const operation = pathItem[method];
      if (operation) operation.security = [];
    }
  }
  SwaggerModule.setup('docs', app, swaggerDocument, { useGlobalPrefix: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(Number(process.env.PORT ?? 3000));
}
void bootstrap();
