import mysql, { type Pool } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum diatur pada environment server.");
}

type DatabaseGlobal = typeof globalThis & {
  __stuntEduMysqlPool?: Pool;
};

const globalForDatabase = globalThis as DatabaseGlobal;
const pool =
  globalForDatabase.__stuntEduMysqlPool ??
  mysql.createPool(databaseUrl);

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.__stuntEduMysqlPool = pool;
}

export const db = drizzle({ client: pool, mode: "default", schema });
