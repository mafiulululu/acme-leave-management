import 'reflect-metadata';
import { HttpStatus, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/errors/global-exception.filter';

/**
 * The bootstrap.
 *
 * Three things are fixed here and nowhere else:
 *
 *   - the base path `/api` — SRS §2.1, NFR-01;
 *   - the global validation pipe — D-CG-06, which answers **422** naming the
 *     offending field rather than NestJS's default 400;
 *   - the global exception filter — C-15, the one place besides the HTTP
 *     boundary where a status code is chosen.
 *
 * CORS is enforced by U-3, which is the unit the policy was assigned to
 * (SECURITY-08 · Open Item 31 item 4). The policy is fixed and closed — the web
 * container's origin only, never `SameSite=None`, never `*` on an authenticated
 * endpoint — but the literal origin is a deployment value with no approved
 * value, so it is read from `WEB_ORIGIN` with no default and no fallback: the
 * process refuses to start without it. That discharges Open Item 31 item 4.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  // U-3 — CORS. `credentials: true` is what lets the browser send the HttpOnly
  // cookie cross-origin to this API; it is safe only because the origin is a
  // single literal value and never `*`.
  const webOrigin = process.env.WEB_ORIGIN;
  if (webOrigin === undefined || webOrigin.trim() === '') {
    throw new Error(
      'WEB_ORIGIN is not set. The CORS policy is closed to the web origin only, and no approved source fixes the literal value, so the process refuses to start without it (SECURITY-08 · Open Item 31 item 4).',
    );
  }
  app.enableCors({
    origin: webOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // SRS §2.1 fixes 422 for invalid input naming the bad field. NestJS's
      // ValidationPipe raises 400 by default, so the status is set here.
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      exceptionFactory: (errors) =>
        new UnprocessableEntityException(
          errors.map((error) => Object.values(error.constraints ?? {}).join('; ')),
        ),
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
