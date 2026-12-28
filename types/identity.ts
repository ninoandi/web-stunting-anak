const databaseUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

declare const databaseUuidBrand: unique symbol;

export type DatabaseUuid = string & {
  readonly [databaseUuidBrand]: "DatabaseUuid";
};

export function databaseUuid(value: string): DatabaseUuid {
  if (!databaseUuidPattern.test(value)) {
    throw new Error(`Nilai "${value}" bukan UUID database yang valid.`);
  }

  return value as DatabaseUuid;
}

export function isDatabaseUuid(value: unknown): value is DatabaseUuid {
  return typeof value === "string" && databaseUuidPattern.test(value);
}
