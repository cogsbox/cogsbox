import fs from "fs/promises";

type SQLDialect = "sqlite" | "postgres" | "mysql";

type SchemaInput = Record<string, any> | { schemas: Record<string, any> };

function isWrappedSchema(
  input: SchemaInput,
): input is { schemas: Record<string, any> } {
  return (
    input !== null &&
    typeof input === "object" &&
    "schemas" in input &&
    input.schemas !== null &&
    typeof input.schemas === "object"
  );
}

function escapeSqlString(value: string): string {
  return value.replace(/'/g, "''");
}

function quoteEnumValues(values: readonly string[]): string {
  return values.map((value) => `'${escapeSqlString(value)}'`).join(", ");
}

function columnName(fieldName: string, sqlConfig: Record<string, any>): string {
  return sqlConfig.field ?? fieldName;
}

function assertDialect(
  current: SQLDialect | undefined,
  next: SQLDialect,
  tableName: string,
): SQLDialect {
  if (current && current !== next) {
    throw new Error(
      `Mixed SQL dialects in table "${tableName}": "${current}" and "${next}".`,
    );
  }
  return next;
}

function sqlType(
  dialect: SQLDialect,
  fieldName: string,
  tableName: string,
  config: Record<string, any>,
): string {
  switch (dialect) {
    case "sqlite":
      switch (config.type) {
        case "int":
          return "INTEGER";
        case "real":
          return "REAL";
        case "boolean":
          return "INTEGER";
        case "varchar":
        case "char":
        case "text":
        case "longtext":
        case "enum":
          return "TEXT";
        case "date":
        case "datetime":
        case "timestamp":
          return "TEXT";
      }
      break;

    case "postgres":
      switch (config.type) {
        case "int":
          return "INTEGER";
        case "real":
          return "REAL";
        case "boolean":
          return "BOOLEAN";
        case "varchar":
          return `VARCHAR(${config.length ?? 255})`;
        case "char":
          return `CHAR(${config.length ?? 1})`;
        case "text":
        case "longtext":
          return "TEXT";
        case "enum":
          if (!config.name) {
            throw new Error(
              `Postgres enum field "${tableName}.${fieldName}" requires a name.`,
            );
          }
          return config.name;
        case "date":
          return "DATE";
        case "datetime":
        case "timestamp":
          return "TIMESTAMP";
      }
      break;

    case "mysql":
      switch (config.type) {
        case "int":
          return "INTEGER";
        case "real":
          return "DOUBLE";
        case "boolean":
          return "TINYINT(1)";
        case "varchar":
          return `VARCHAR(${config.length ?? 255})`;
        case "char":
          return `CHAR(${config.length ?? 1})`;
        case "text":
          return "TEXT";
        case "longtext":
          return "LONGTEXT";
        case "enum":
          return `ENUM(${quoteEnumValues(config.values ?? [])})`;
        case "date":
          return "DATE";
        case "datetime":
          return "DATETIME";
        case "timestamp":
          return "TIMESTAMP";
      }
      break;
  }

  throw new Error(
    `Unknown ${dialect} SQL type "${config.type}" for field "${tableName}.${fieldName}".`,
  );
}

function defaultSql(value: unknown): string {
  if (value === "CURRENT_TIMESTAMP") return "CURRENT_TIMESTAMP";
  if (typeof value === "string") return `'${escapeSqlString(value)}'`;
  if (value instanceof Date) return `'${value.toISOString()}'`;
  return String(value);
}

function enumCheck(
  dialect: SQLDialect,
  fieldName: string,
  config: Record<string, any>,
): string | undefined {
  if (dialect !== "sqlite" || config.type !== "enum") return undefined;
  return `CHECK (${fieldName} IN (${quoteEnumValues(config.values ?? [])}))`;
}

export async function generateSQL(
  input: SchemaInput,
  outputPath = "cogsbox-shape-sql.sql",
  options: { includeForeignKeys?: boolean } = { includeForeignKeys: true },
) {
  if (!input) {
    throw new Error("No schema input provided");
  }

  const schemas = isWrappedSchema(input) ? input.schemas : input;

  if (!schemas || typeof schemas !== "object") {
    throw new Error("Invalid schemas input");
  }

  const statements: string[] = [];
  const postgresEnums = new Map<string, readonly string[]>();

  for (const [name, schema] of Object.entries(schemas)) {
    const tableName = schema._tableName;
    if (!tableName) {
      console.warn(`Skipping schema '${name}' - no _tableName found`);
      continue;
    }

    const fields: string[] = [];
    const foreignKeys: string[] = [];
    let tableDialect: SQLDialect | undefined;

    for (const [fieldName, field] of Object.entries(schema)) {
      const f = field as any;
      if (
        fieldName === "_tableName" ||
        fieldName === "SchemaWrapperBrand" ||
        fieldName.startsWith("__") ||
        typeof f !== "object" ||
        !f
      ) {
        continue;
      }

      // A resolved reference retains the target's metadata, including its primary key.
      // Only the type and target column apply to the local foreign key.
      const referencedField =
        f.__type === "reference"
          ? f.getter()
          : f.config?.sql?.isForeignKey
            ? f
            : f.type === "reference" && f.to
              ? f.to()
              : undefined;
      if (referencedField) {
        const targetTableName = referencedField.__parentTableType._tableName;
        const targetKey = referencedField.__meta._key;
        const targetSql = referencedField.__meta._fieldType?.config?.sql;
        const targetFieldName = targetSql ? columnName(targetKey, targetSql) : targetKey;
        let type = "INTEGER";
        if (targetSql?.dialect) {
          tableDialect = assertDialect(tableDialect, targetSql.dialect, tableName);
          type = sqlType(targetSql.dialect, targetKey, targetTableName, targetSql);
        }

        fields.push(`  ${fieldName} ${type} NOT NULL`);
        if (options.includeForeignKeys) {
          foreignKeys.push(
            `  FOREIGN KEY (${fieldName}) REFERENCES ${targetTableName}(${targetFieldName})`,
          );
        }
        continue;
      }

      const fieldDef = f.__meta?._fieldType ?? f;
      const sqlConfig = fieldDef?.config?.sql;
      if (!sqlConfig) continue;

      if (
        ["hasMany", "hasOne", "belongsTo", "manyToMany"].includes(
          sqlConfig.type,
        )
      ) {
        if (
          sqlConfig.type === "belongsTo" &&
          sqlConfig.fromKey &&
          sqlConfig.schema
        ) {
          fields.push(`  ${sqlConfig.fromKey} INTEGER`);
          if (options.includeForeignKeys) {
            const targetSchema = sqlConfig.schema();
            foreignKeys.push(
              `  FOREIGN KEY (${sqlConfig.fromKey}) REFERENCES ${targetSchema._tableName}(id)`,
            );
          }
        }
        continue;
      }

      const dialect = sqlConfig.dialect as SQLDialect | undefined;
      if (!dialect) {
        throw new Error(
          `Field "${tableName}.${fieldName}" is missing a SQL dialect.`,
        );
      }
      tableDialect = assertDialect(tableDialect, dialect, tableName);

      if (dialect === "postgres" && sqlConfig.type === "enum") {
        postgresEnums.set(sqlConfig.name, sqlConfig.values);
      }

      const dbFieldName = columnName(fieldName, sqlConfig);
      const parts = [
        dbFieldName,
        sqlType(dialect, fieldName, tableName, sqlConfig),
      ];

      if (sqlConfig.pk) {
        parts.push(
          dialect === "mysql" ? "PRIMARY KEY AUTO_INCREMENT" : "PRIMARY KEY",
        );
      }
      if (!sqlConfig.nullable && !sqlConfig.pk) parts.push("NOT NULL");
      if (sqlConfig.default !== undefined) {
        parts.push(`DEFAULT ${defaultSql(sqlConfig.default)}`);
      }

      const check = enumCheck(dialect, dbFieldName, sqlConfig);
      if (check) parts.push(check);

      fields.push(`  ${parts.join(" ")}`);
    }

    const allFields = options.includeForeignKeys
      ? [...fields, ...foreignKeys]
      : fields;

    if (allFields.length > 0) {
      statements.push(
        `CREATE TABLE ${tableName} (\n${allFields.join(",\n")}\n);`,
      );
    } else {
      console.warn(`Warning: Table ${tableName} has no fields`);
    }
  }

  const enumStatements = Array.from(postgresEnums.entries()).map(
    ([name, values]) =>
      `CREATE TYPE ${name} AS ENUM (${quoteEnumValues(values)});`,
  );
  const sqlContent = [...enumStatements, ...statements].join("\n\n");
  await fs.writeFile(outputPath, sqlContent, "utf-8");

  return sqlContent;
}
