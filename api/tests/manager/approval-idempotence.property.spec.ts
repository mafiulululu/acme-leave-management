import 'reflect-metadata';
import fc from 'fast-check';
import { ConflictError } from '../../src/common/errors/domain-errors';
import { TransactionRunner, TransactionScope } from '../../src/common/transaction/transaction.runner';
import { IdentityService } from '../../src/identity/identity.service';
import { ManagerService } from '../../src/manager/manager.service';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveRequest } from '../../src/persistence/leave-request.entity';
import { LeaveRequestYearSplit } from '../../src/persistence/leave-request-year-split.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { User } from '../../src/persistence/user.entity';
import { UserRepository } from '../../src/persistence/user.repository';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';
import {
  ApprovalScenario,
  approvalScenarioArbitrary,
  repeatCountArbitrary,
} from './manager-generators';

/**
 * Step 17 — the **property-based test** for the one property U-5 owns.
 *
 * Source: `aidlc-docs/construction/testable-properties-register.md` §3.2 ·
 * `components.md` §7.1 SR-04, INV-3 · `nfr-design-patterns.md` §7.3 PBT-06 row ·
 * `aidlc-docs/construction/u-5-manager-decisions/functional-design/business-logic-model.md`
 * §4.
 *
 * | ID | Component | Property | Category |
 * |---|---|---|---|
 * | **P-9** | **C-6** Manager Decisions | The approval transaction's observable state after a second identical invocation matches the state after the first — the pending check refuses the second | **Idempotence** |
 *
 * **P-9 is a property of the state machine, not of a single function.** The
 * rule's PBT-04 example names *"stateful operations — the test verifies
 * observable state equivalence after single vs repeated application"*, which is
 * the shape here: `f` is `approve`, `x` is a pending request with its balances,
 * and the comparison is the **observable state** — the request's status, decider
 * and comment, and every balance row's `used_days`.
 *
 * **What makes it idempotence and not mere repeatability.** The second
 * application does not see the same input as the first — it sees the state the
 * first one committed. The pending check at T-2 step 1 refuses it, so the second
 * application changes nothing, and the state after two applications equals the
 * state after one. The property therefore holds *because of* the lifecycle rule,
 * and would fail if the pending check were removed or weakened.
 *
 * **PBT-07** — every domain-typed parameter comes from `manager-generators.ts`,
 * which composes `tests/domain/generators.ts`. No property here uses
 * `fc.string()` or `fc.integer()` alone for a domain-typed parameter.
 *
 * **PBT-08** — shrinking is `fast-check`'s default and stays enabled.
 *
 * **PBT-10** — this suite **complements** `manager.service.spec.ts` and never
 * replaces it. The example-based suite pins the concrete behaviour — the 409
 * reason code, the write order, the increment count — and this file asserts the
 * general rule across the input space.
 */

/** `fast-check`'s default run count is 100; the suite keeps it. */
const RUNS = 100;

/** The observable state one application leaves behind. */
interface ObservableState {
  readonly status: string;
  readonly decidedById: string | null;
  readonly managerComment: string | null;
  readonly usedDays: Record<string, number>;
  readonly increments: { balanceId: string; days: number }[];
}

/**
 * The store a scenario is played against — the rows the repositories serve.
 *
 * It is rebuilt from the scenario for every property run, so each run starts
 * from a clean pending request and a clean set of balances. The first
 * application mutates it through the same repository doubles the example-based
 * suite uses; the second reads the mutated rows, which is exactly what makes the
 * second application see a *different* input.
 */
function storeFor(scenario: ApprovalScenario) {
  const request = new LeaveRequest({
    id: scenario.requestId,
    employeeId: scenario.employeeId,
    leaveTypeId: scenario.leaveTypeId,
    startDate: scenario.startDate,
    endDate: scenario.endDate,
    reason: 'A reason.',
    workingDays: scenario.workingDays,
    status: LeaveRequestStatus.PENDING,
  });

  const splits = scenario.splits.map(
    (split) =>
      new LeaveRequestYearSplit({
        leaveRequestId: scenario.requestId,
        leaveYear: split.year,
        workingDays: split.workingDays,
        balanceId: `balance-${split.year}`,
      }),
  );

  const balances = scenario.balances.map(
    (row) =>
      new LeaveBalance({
        id: row.id,
        employeeId: scenario.employeeId,
        leaveTypeId: scenario.leaveTypeId,
        leaveYear: row.leaveYear,
        openingDays: row.openingDays,
        usedDays: row.usedDays,
      }),
  );

  const increments: { balanceId: string; days: number }[] = [];

  const repositoryFor = (entity: unknown) => {
    const name = (entity as { name: string }).name;
    return {
      create: (row: unknown) => row,
      save: async (row: unknown) => row,
      findOne: async ({ where }: { where: Record<string, unknown> }) => {
        if (name === 'LeaveBalance') {
          return balances.find((row) => row.leaveYear === where.leaveYear) ?? null;
        }
        return request;
      },
      findOneByOrFail: async () => request,
      find: async () => (name === 'LeaveRequestYearSplit' ? splits : []),
      findAndCount: async () => [[request], 1],
      update: async (_where: unknown, patch: Record<string, unknown>) => {
        Object.assign(request, patch);
      },
      createQueryBuilder: () => {
        const parameters: Record<string, unknown> = {};
        const builder = {
          setLock: () => builder,
          where: (_clause: string, values?: Record<string, unknown>) => {
            Object.assign(parameters, values ?? {});
            return builder;
          },
          andWhere: (_clause: string, values?: Record<string, unknown>) => {
            Object.assign(parameters, values ?? {});
            return builder;
          },
          update: () => builder,
          set: () => builder,
          setParameter: (key: string, value: unknown) => {
            parameters[key] = value;
            return builder;
          },
          getOne: async () =>
            balances.find((row) => row.leaveYear === parameters.leaveYear) ?? null,
          execute: async () => {
            const balanceId = parameters.balanceId as string;
            const days = parameters.days as number;
            const row = balances.find((candidate) => candidate.id === balanceId);
            if (row !== undefined) {
              row.usedDays += days;
            }
            increments.push({ balanceId, days });
            return { affected: 1 };
          },
        };
        return builder;
      },
    };
  };

  const scope = { getRepository: repositoryFor } as unknown as TransactionScope;
  const runner = {
    run: async <T>(work: (manager: TransactionScope) => Promise<T>): Promise<T> => work(scope),
  } as unknown as TransactionRunner;

  const parts = {
    requests: {
      findById: jest.fn().mockImplementation(async () => request),
      listByTeam: jest.fn(),
      updateDecision: jest.fn(),
    },
    splits: { listByRequest: jest.fn().mockResolvedValue(splits) },
    balances: {
      find: jest
        .fn()
        .mockImplementation(async (_e: string, _t: string, year: number) =>
          balances.find((row) => row.leaveYear === year) ?? null,
        ),
    },
    leaveTypes: {
      listAll: jest
        .fn()
        .mockResolvedValue([
          new LeaveType({
            id: scenario.leaveTypeId,
            code: 'annual',
            nameEn: 'Annual Leave',
            nameBn: 'বার্ষিক ছুটি',
          }),
        ]),
    },
  };

  const users = {
    findDirectReports: jest
      .fn()
      .mockResolvedValue([
        new User({ id: scenario.employeeId, role: Role.EMPLOYEE, managerId: scenario.managerId }),
      ]),
    findSubordinateManagers: jest.fn().mockResolvedValue([]),
  } as unknown as UserRepository;

  const service = new ManagerService(
    parts.requests as never,
    parts.splits as never,
    parts.balances as never,
    parts.leaveTypes as never,
    new IdentityService(users),
    runner,
  );

  const actor: Actor = { id: scenario.managerId, role: Role.MANAGER };

  /** Everything a client and an auditor can observe about the store. */
  const observable = (): ObservableState => ({
    status: request.status,
    decidedById: request.decidedById,
    managerComment: request.managerComment,
    usedDays: Object.fromEntries(balances.map((row) => [row.id, row.usedDays])),
    increments: [...increments],
  });

  return { service, actor, observable, request, balances, increments };
}

describe('P-9 — C-6 Manager Decisions, the approval is idempotent', () => {
  /**
   * **The property itself** — `f(f(x)) = f(x)`.
   *
   * For any generated scenario and any number of applications from one to five,
   * the observable state after the last application equals the observable state
   * after the first. The first application commits; every later one is refused by
   * the pending check at T-2 step 1 and changes nothing.
   */
  it('P-9 — the observable state after every further application equals the state after the first', async () => {
    await fc.assert(
      fc.asyncProperty(
        approvalScenarioArbitrary,
        repeatCountArbitrary,
        async (scenario, repeats) => {
          const { service, actor, observable } = storeFor(scenario);

          const first = await service.approve(actor, scenario.requestId, {
            ...(scenario.comment === undefined ? {} : { comment: scenario.comment }),
          });
          const afterFirst = observable();

          for (let application = 1; application < repeats; application += 1) {
            // The pending check refuses it — that is what makes the property hold.
            await expect(
              service.approve(actor, scenario.requestId, {
                ...(scenario.comment === undefined ? {} : { comment: scenario.comment }),
              }),
            ).rejects.toMatchObject({ constructor: ConflictError, code: 'ALREADY_DECIDED' });

            expect(observable()).toEqual(afterFirst);
          }

          expect(first.status).toBe(LeaveRequestStatus.APPROVED);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The register's own clause** — *"the pending check refuses the second"*.
   *
   * The refusal is not an incidental side effect; it is the mechanism. Every
   * application after the first answers the same 409 for the same reason, and
   * no further application opens a write.
   */
  it('P-9 — the pending check refuses every application after the first, with the same reason code', async () => {
    await fc.assert(
      fc.asyncProperty(
        approvalScenarioArbitrary,
        repeatCountArbitrary,
        async (scenario, repeats) => {
          const { service, actor, increments } = storeFor(scenario);
          const input = { ...(scenario.comment === undefined ? {} : { comment: scenario.comment }) };

          await service.approve(actor, scenario.requestId, input);
          const incrementsAfterFirst = increments.length;

          for (let application = 1; application < repeats; application += 1) {
            const refusal = await service
              .approve(actor, scenario.requestId, input)
              .then(() => undefined, (error: unknown) => error);

            expect(refusal).toBeInstanceOf(ConflictError);
            expect((refusal as ConflictError).code).toBe('ALREADY_DECIDED');
          }

          // No further application opened a balance write.
          expect(increments).toHaveLength(incrementsAfterFirst);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **INV-8 holds however often it is applied** — `used_days` changes by exactly
   * the sum of that request's split rows, and by no more.
   *
   * The generated scenario's splits are produced by `splitByYear` itself, so they
   * sum to the request's `workingDays` by construction (INV-1) and this property
   * checks the deduction against that sum rather than against a re-derivation.
   */
  it('P-9 — used_days moves by exactly the sum of the split rows, however often the approval is applied', async () => {
    await fc.assert(
      fc.asyncProperty(
        approvalScenarioArbitrary,
        repeatCountArbitrary,
        async (scenario, repeats) => {
          const { service, actor, balances } = storeFor(scenario);
          const input = { ...(scenario.comment === undefined ? {} : { comment: scenario.comment }) };
          const before = new Map(balances.map((row) => [row.id, row.usedDays]));

          await service.approve(actor, scenario.requestId, input);
          for (let application = 1; application < repeats; application += 1) {
            await service.approve(actor, scenario.requestId, input).catch(() => undefined);
          }

          const splitTotal = scenario.splits.reduce((sum, split) => sum + split.workingDays, 0);
          const moved = balances.reduce(
            (sum, row) => sum + (row.usedDays - (before.get(row.id) ?? 0)),
            0,
          );

          expect(moved).toBe(splitTotal);
          expect(splitTotal).toBe(scenario.workingDays);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **INV-3 holds however often it is applied** — the balance never goes below
   * zero at any commit.
   *
   * The generated scenario's balances cover their year's portion by
   * construction, so a passing property is not vacuous: it is the deduction's
   * own arithmetic that must keep `opening_days − used_days ≥ 0`.
   */
  it('P-9 — the balance never goes negative, however often the approval is applied', async () => {
    await fc.assert(
      fc.asyncProperty(
        approvalScenarioArbitrary,
        repeatCountArbitrary,
        async (scenario, repeats) => {
          const { service, actor, balances } = storeFor(scenario);
          const input = { ...(scenario.comment === undefined ? {} : { comment: scenario.comment }) };

          for (let application = 0; application < repeats; application += 1) {
            await service.approve(actor, scenario.requestId, input).catch(() => undefined);

            for (const row of balances) {
              expect(row.openingDays - row.usedDays).toBeGreaterThanOrEqual(0);
            }
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The decided fields are written exactly once** — INV-7.
   *
   * After the first application the record carries the decider and a decision
   * time; no later application rewrites either, so the pair is stable across
   * repetitions rather than merely present.
   */
  it('P-9 — the decider and the decision time are written once and never rewritten', async () => {
    await fc.assert(
      fc.asyncProperty(
        approvalScenarioArbitrary,
        repeatCountArbitrary,
        async (scenario, repeats) => {
          const { service, actor, request } = storeFor(scenario);
          const input = { ...(scenario.comment === undefined ? {} : { comment: scenario.comment }) };

          await service.approve(actor, scenario.requestId, input);
          const decidedAt = request.decidedAt;
          const comment = request.managerComment;

          for (let application = 1; application < repeats; application += 1) {
            await service.approve(actor, scenario.requestId, input).catch(() => undefined);
          }

          expect(request.decidedById).toBe(scenario.managerId);
          expect(request.decidedAt).toBe(decidedAt);
          expect(request.managerComment).toBe(comment);
        },
      ),
      { numRuns: RUNS },
    );
  });
});
