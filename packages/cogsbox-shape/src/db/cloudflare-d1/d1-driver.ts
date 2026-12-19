import {
  Kysely,
  SqliteAdapter,
  SqliteIntrospector,
  SqliteQueryCompiler,

  type AbortableOperationOptions,
  type Compilable,
  type CompiledQuery,
  type DatabaseConnection,
  type DatabaseIntrospector,
  type Dialect,
  type DialectAdapter,
  type Driver,
  type QueryCompiler,
  type QueryResult,
  type TransactionSettings,
} from "kysely";

export interface D1Result<T = Record<string, unknown>> {
  success: boolean;
  error?: string;
  results?: T[];
  meta?: {
    changes?: number;
    last_row_id?: number;
    rows_written?: number;
  };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[],
  ): Promise<D1Result<T>[]>;
}

export type D1BatchQuery = Compilable<any>;

export type D1Kysely<TDb> = Kysely<TDb> & {
  /** Execute compiled Kysely queries as one atomic Cloudflare D1 batch. */
  batch(queries: readonly D1BatchQuery[]): Promise<D1Result[]>;
};

export class D1Dialect implements Dialect {
  readonly #database: D1Database;

  constructor(database: D1Database) {
    this.#database = database;
  }

  createDriver(): Driver {
    return new D1Driver(this.#database);
  }

  createQueryCompiler(): QueryCompiler {
    return new SqliteQueryCompiler();
  }

  createAdapter(): DialectAdapter {
    return new SqliteAdapter();
  }

  createIntrospector(db: Kysely<any>): DatabaseIntrospector {
    return new SqliteIntrospector(db);
  }
}

export function createD1Db<TDb = unknown>(database: D1Database): D1Kysely<TDb> {
  const db = new Kysely<TDb>({
    dialect: new D1Dialect(database),
  });

  Object.defineProperty(db, "batch", {
    configurable: false,
    enumerable: false,
    value: (queries: readonly D1BatchQuery[]) =>
      executeD1Batch(database, queries),
    writable: false,
  });

  return db as D1Kysely<TDb>;
}

export async function executeD1Batch(
  database: D1Database,
  queries: readonly D1BatchQuery[],
): Promise<D1Result[]> {
  if (queries.length === 0) return [];

  const compiledQueries = queries.map((query) => query.compile());
  const statements = compiledQueries.map((query) =>
    prepareD1Statement(database, query),
  );
  const results = await database.batch(statements);

  if (results.length !== compiledQueries.length) {
    throw new Error(
      `D1 batch returned ${results.length} results for ${compiledQueries.length} queries.`,
    );
  }

  for (let index = 0; index < results.length; index++) {
    assertD1Success(results[index]!, compiledQueries[index]!.sql);
  }

  return results;
}

class D1Driver implements Driver {
  readonly #connection: D1Connection;

  constructor(database: D1Database) {
    this.#connection = new D1Connection(database);
  }

  async init(_options?: AbortableOperationOptions): Promise<void> {
    // Cloudflare D1 bindings are already initialized by the Worker runtime.
  }

  async acquireConnection(
    _options?: AbortableOperationOptions,
  ): Promise<DatabaseConnection> {
    return this.#connection;
  }

  async beginTransaction(
    _connection: DatabaseConnection,
    _settings: TransactionSettings,
  ): Promise<void> {
    throw new Error(
      "Cloudflare D1 does not support interactive transactions. Use db.batch([...queries]) for an atomic D1 transaction.",
    );
  }

  async commitTransaction(_connection: DatabaseConnection): Promise<void> {
    throw new Error(
      "Cloudflare D1 transactions must be committed through db.batch([...queries]).",
    );
  }

  async rollbackTransaction(_connection: DatabaseConnection): Promise<void> {
    throw new Error(
      "Cloudflare D1 transactions are rolled back automatically when db.batch([...queries]) fails.",
    );
  }

  async releaseConnection(
    _connection: DatabaseConnection,
    _options?: AbortableOperationOptions,
  ): Promise<void> {
    // D1 exposes a stateless binding instead of pooled connections.
  }

  async destroy(_options?: AbortableOperationOptions): Promise<void> {
    // Nothing to close for a Worker binding.
  }
}

class D1Connection implements DatabaseConnection {
  readonly #database: D1Database;

  constructor(database: D1Database) {
    this.#database = database;
  }

  async executeQuery<R>(compiledQuery: CompiledQuery): Promise<QueryResult<R>> {
    const statement = this.#prepare(compiledQuery);
    const result = shouldReturnRows(compiledQuery.sql)
      ? await statement.all<R>()
      : await statement.run<R>();

    assertD1Success(result, compiledQuery.sql);

    const affected = affectedRows(result);
    return {
      ...(result.meta?.last_row_id != null ? {insertId: BigInt(result.meta.last_row_id)} : {}),
      ...(affected !== undefined ? {numAffectedRows: affected} : {}),
      rows: (result.results ?? []) as R[],
    };
  }

  async *streamQuery<R>(
    compiledQuery: CompiledQuery,
    _chunkSize: number,
  ): AsyncIterableIterator<QueryResult<R>> {
    const result = await this.executeQuery<R>(compiledQuery);
    for (const row of result.rows) {
      yield { rows: [row] };
    }
  }

  #prepare(compiledQuery: CompiledQuery): D1PreparedStatement {
    return prepareD1Statement(this.#database, compiledQuery);
  }
}

function prepareD1Statement(
  database: D1Database,
  compiledQuery: CompiledQuery,
): D1PreparedStatement {
  const statement = database.prepare(compiledQuery.sql);
  return compiledQuery.parameters.length > 0
    ? statement.bind(...compiledQuery.parameters)
    : statement;
}

function shouldReturnRows(sql: string): boolean {
  const trimmed = sql.trim().toLowerCase();
  return (
    trimmed.startsWith("select") ||
    trimmed.startsWith("with") ||
    trimmed.startsWith("pragma") ||
    trimmed.startsWith("explain") ||
    /\breturning\b/i.test(sql)
  );
}

function affectedRows(result: D1Result<any>): bigint | undefined {
  const count = result.meta?.changes ?? result.meta?.rows_written;
  return count != null ? BigInt(count) : undefined;
}

function assertD1Success(result: D1Result<any>, sql: string): void {
  if (!result.success) {
    throw new Error(result.error ?? `D1 query failed: ${sql}`);
  }
}
