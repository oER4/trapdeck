import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env } from "../config.ts";
import { PrismaClient } from "../generated/prisma/client.ts";

const url = new URL(env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  timezone: "Z",
  connectionLimit: 5,
});

export const db = new PrismaClient({ adapter });
