import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

/**
 * The one place a transaction opens.
 *
 * Source: `component-dependency.md` §11 constraint 10 — *"The three transaction
 * boundaries are the only places a transaction may open"* · `services.md` §5.
 *
 * **U-1's repositories participate in a transaction their caller opened.** Each
 * one injects `Repository<T>` through `@InjectRepository`, which resolves the
 * **global** manager — a write through that handle would not join a
 * transaction. This runner therefore opens a `QueryRunner`, takes its
 * transactional `EntityManager`, and hands the caller a **scope built from U-1's
 * own repository classes constructed against that manager**.
 *
 * That is the same construction U-1's own tests use —
 * `new LeaveRequestRepository({} as never)` — so **no U-1 file is edited**, the
 * accessors stay the only way to reach a row, and the narrow waist is
 * unchanged.
 *
 * **The isolation level is not set.** `business-logic-model.md` §3.1 records it
 * as an open parameter, so the database's own default applies and no value is
 * claimed. T-2's concurrency guarantee comes from the row lock
 * (`LeaveBalanceRepository.findForUpdate`), not from the isolation level.
 */

/** The transactional `EntityManager` handed to the work. */
export type TransactionScope = EntityManager;

@Injectable()
export class TransactionRunner {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Run `work` inside one transaction, and commit only if it returns.
   *
   * A throw rolls back and propagates — **a refusal inside a transaction writes
   * nothing at all**, which is T-1's and T-3's guarantee
   * (`services.md` §5.1, §5.3).
   */
  async run<T>(work: (scope: TransactionScope) => Promise<T>): Promise<T> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const result = await work(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
