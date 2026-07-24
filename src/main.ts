/**
 * Local dev entry point. In production we use `api/index.ts` (Vercel serverless).
 */
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import { AppModule } from './app.module';
import { AppConfigService } from './config/app.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  const config = app.get(AppConfigService);

  app.setGlobalPrefix(config.apiPrefix);

  app.use(helmet());
  app.use(compression());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('QuickBite API')
    .setDescription(
      'Food delivery REST API powering the QuickBite mobile app.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'access-token',
    )
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'refresh-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const host = process.env.HOST || '0.0.0.0';
  await app.listen(config.port, host);
  const prefix = '/' + config.apiPrefix.replace(/^\/+/, '');

  // eslint-disable-next-line no-console
  console.log(`🚀 QuickBite API running on:`);
  // eslint-disable-next-line no-console
  console.log(`   • http://localhost:${config.port}${prefix}`);
  // eslint-disable-next-line no-console
  console.log(`   • http://127.0.0.1:${config.port}${prefix}`);
  // eslint-disable-next-line no-console
  console.log(`📘 Swagger UI:  http://localhost:${config.port}/docs  (also reachable on LAN)`);
  // eslint-disable-next-line no-console
  console.log(`🌐 Listening on ${host}:${config.port} — accessible from other devices on this network`);
}

bootstrap();
