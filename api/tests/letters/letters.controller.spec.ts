import 'reflect-metadata';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { StreamableFile, UnprocessableEntityException } from '@nestjs/common';
import { HttpStatus, RequestMethod, ValidationPipe } from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { REQUIRED_ROLE, RoleGuard } from '../../src/common/guards/role.guard';
import type { AuthenticatedRequest } from '../../src/common/guards/role.guard';
import { LetterOptionsDto } from '../../src/letters/letters.dto';
import { LettersController } from '../../src/letters/letters.controller';
import { LettersService } from '../../src/letters/letters.service';
import { Locale, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 6 — API Layer Unit Testing for **C-8 and its DTO**.
 *
 * Source: `components.md` C-2, C-8 · `components.md` §5 endpoint map row C-8 ·
 * `component-methods.md` §9 · `business-logic-model.md` §1, §2, §8, §13 ·
 * `domain-entities.md` §3, §9 · `business-rules.md` §1, §6, §7 · SRS §2.3.
 *
 * These are U-7's **own** unit tests, **additional to** the numbered checkpoints,
 * which belong to U-9.
 *
 * No database is reached — the service is a stub.
 */

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';
const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const EMPLOYEE: Actor = { id: EMPLOYEE_ID, role: Role.EMPLOYEE };

function requestWith(actor: Actor | undefined): AuthenticatedRequest {
  return { actor, params: {} } as unknown as AuthenticatedRequest;
}

/**
 * U-1's global pipe, configured exactly as `main.ts` configures it, **with the
 * metatype the framework supplies at the route**.
 */
function globalPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    exceptionFactory: (errors) =>
      new UnprocessableEntityException(
        errors.map((error) => Object.values(error.constraints ?? {}).join('; ')),
      ),
  });
}

/** Run the global pipe over a value, exactly as the route's parameter binding would. */
function validate(
  value: unknown,
  metatype: new () => object,
  type: 'body' | 'query' = 'query',
): Promise<object> {
  const metadata: ArgumentMetadata = { type, metatype };
  return globalPipe().transform(value, metadata);
}

/** The refusal the pipe raises for a value it will not accept. */
function refusalOf(value: unknown, metatype: new () => object): Promise<UnprocessableEntityException> {
  return validate(value, metatype).then(
    () => {
      throw new Error('the pipe accepted a value it was expected to refuse');
    },
    (error: UnprocessableEntityException) => error,
  );
}

// ------------------------------------------------------------- the DTO shape

describe('the letter query DTO — the optional locale, and no second field', () => {
  it('accepts an empty query — SRS §2.3 writes the path with no query parameter', async () => {
    await expect(validate({}, LetterOptionsDto)).resolves.toBeInstanceOf(LetterOptionsDto);
  });

  it.each(['en', 'bn'])('accepts locale=%s', async (locale) => {
    await expect(validate({ locale }, LetterOptionsDto)).resolves.toMatchObject({ locale });
  });

  it('declares exactly the one approved field', () => {
    expect(Object.keys(new LetterOptionsDto())).toEqual(['locale']);
  });

  it('refuses a locale outside en, bn with 422 naming locale', async () => {
    const refusal = await refusalOf({ locale: 'fr' }, LetterOptionsDto);

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('locale');
  });

  it('refuses any other query parameter — forbidNonWhitelisted', async () => {
    await expect(validate({ employeeId: EMPLOYEE_ID }, LetterOptionsDto)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });
});

// ------------------------------------------------------------- C-8's routes

describe('C-8 — the one route and its status codes', () => {
  function controller() {
    const service = {
      getLetter: jest.fn().mockResolvedValue({
        bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
        contentType: 'application/pdf',
        locale: 'en',
      }),
    };
    return {
      service,
      controller: new LettersController(service as unknown as LettersService),
    };
  }

  it('passes the actor, the path id and the locale to getLetter', async () => {
    const { service, controller: sut } = controller();

    await sut.getLetter(requestWith(EMPLOYEE), REQUEST_ID, { locale: Locale.BN });

    expect(service.getLetter).toHaveBeenCalledWith(EMPLOYEE, REQUEST_ID, { locale: 'bn' });
  });

  it('supplies the default en locale when the query carries none', async () => {
    const { service, controller: sut } = controller();

    await sut.getLetter(requestWith(EMPLOYEE), REQUEST_ID, {});

    expect(service.getLetter).toHaveBeenCalledWith(EMPLOYEE, REQUEST_ID, { locale: 'en' });
  });

  it('returns a StreamableFile carrying the PDF content type and an attachment disposition', async () => {
    const { controller: sut } = controller();

    const result = await sut.getLetter(requestWith(EMPLOYEE), REQUEST_ID, { locale: Locale.EN });

    expect(result).toBeInstanceOf(StreamableFile);
    const headers = result.getHeaders();
    expect(headers.type).toBe('application/pdf');
    expect(headers.disposition).toBe(`attachment; filename="leave-letter-${REQUEST_ID}.pdf"`);
    expect(headers.length).toBe(4);
  });

  it('exposes exactly the one approved method', () => {
    const methods = Object.getOwnPropertyNames(LettersController.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods).toEqual(['getLetter']);
  });

  it('the route is a GET — there is no write route', () => {
    const handler = (LettersController.prototype as unknown as Record<string, object>).getLetter;

    expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(RequestMethod.GET);
  });

  it('the route path is :id/letter', () => {
    const handler = (LettersController.prototype as unknown as Record<string, object>).getLetter;

    expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(':id/letter');
  });
});

// -------------------------------------------- the route-role map and inventory

describe('the route-role map — EMPLOYEE and MANAGER, never HR_OFFICER', () => {
  it('declares exactly EMPLOYEE and MANAGER', () => {
    const required = Reflect.getMetadata(REQUIRED_ROLE, LettersController) as Role[];

    expect([...required].sort()).toEqual([Role.EMPLOYEE, Role.MANAGER].sort());
    expect(required).not.toContain(Role.HR_OFFICER);
  });

  it('RoleGuard is applied on the class, so the 401 and the 403 precede any read', () => {
    const guardsOf = (target: object) => Reflect.getMetadata('__guards__', target) as unknown[];

    expect(guardsOf(LettersController)).toContain(RoleGuard);
  });

  it('no route carries an ownership guard — the owner-only check is the service’s own', () => {
    const guardsOf = (target: object) =>
      (Reflect.getMetadata('__guards__', target) as unknown[] | undefined) ?? [];
    const handler = (LettersController.prototype as unknown as Record<string, object>).getLetter;

    expect(guardsOf(handler)).toEqual([]);
  });
});

describe('the route inventory — one U-7 route and no second', () => {
  const SRC = join(__dirname, '..', '..', 'src', 'letters');
  const load = createRequire(__filename);

  function declaredRoutesIn(directories: string[]): string[] {
    const files = directories.flatMap((directory) =>
      readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);
        return statSync(path).isDirectory() ? [] : [path];
      }),
    );

    return files
      .filter((path) => readFileSync(path, 'utf8').includes('@Controller('))
      .flatMap((path) => {
        const module = load(path) as Record<string, unknown>;
        return Object.values(module).flatMap((exported) => {
          if (typeof exported !== 'function') {
            return [];
          }
          const prefix = Reflect.getMetadata(PATH_METADATA, exported) as string | undefined;
          if (prefix === undefined) {
            return [];
          }
          return Object.getOwnPropertyNames(exported.prototype).flatMap((name) => {
            if (name === 'constructor') {
              return [];
            }
            const handler = (exported.prototype as Record<string, unknown>)[name];
            if (typeof handler !== 'function') {
              return [];
            }
            const method = Reflect.getMetadata(METHOD_METADATA, handler);
            if (method === undefined) {
              return [];
            }
            const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
            const segments = [prefix, routePath ?? '']
              .flatMap((part) => part.split('/'))
              .filter((segment) => segment !== '');
            return [`${RequestMethod[method as RequestMethod]} /api/${segments.join('/')}`];
          });
        });
      })
      .sort();
  }

  it('exposes exactly the one approved U-7 route', () => {
    expect(declaredRoutesIn([SRC])).toEqual(['GET /api/leave-requests/:id/letter']);
  });

  it('exposes no write route — nothing is stored', () => {
    const routes = declaredRoutesIn([SRC]).join('\n');

    expect(routes).not.toMatch(/^(POST|PUT|PATCH|DELETE)/m);
  });

  it('the leave type id fixture is a uuid — sanity', () => {
    expect(ANNUAL_ID).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
