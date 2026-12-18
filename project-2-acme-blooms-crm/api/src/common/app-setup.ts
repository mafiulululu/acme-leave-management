import { HttpStatus, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

/**
 * The application-level wiring every entry point needs: the global prefix, the
 * validation pipe and the exception filter.
 *
 * `main.ts` and the integration tests both call this, so the tests exercise the
 * same request handling as production rather than a copy of it that can drift.
 */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // Invalid input is 422 naming the offending field, not NestJS's default 400.
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      exceptionFactory: (errors) =>
        new UnprocessableEntityException(
          errors.map((error) => Object.values(error.constraints ?? {}).join('; ')),
        ),
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
}
