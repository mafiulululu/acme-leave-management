import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './common/app-setup';
import { requireEnv } from './auth/config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  // The browser sends the HttpOnly cookie cross-origin (localhost:3100 →
  // localhost:3101), which needs `credentials: true` — and that is only safe
  // because the origin is one literal value and never `*`.
  const webOrigin = requireEnv('WEB_ORIGIN');
  app.enableCors({
    origin: webOrigin.split(',').map((value) => value.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
