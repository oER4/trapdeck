// テスト全体の前に1回だけ動く。テスト用の DB とバケットを、空の状態で用意する
import { readdir, readFile } from "node:fs/promises";
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { testDbRootUrl, testEnv } from "./env.ts";

const connect = (url: URL, database: string) =>
  new PrismaClient({
    adapter: new PrismaMariaDb({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database,
    }),
  });

/** prisma/migrations の SQL を古い順に読み、文ごとに分けて返す */
async function migrationStatements() {
  const dir = new URL("../prisma/migrations/", import.meta.url);
  const names = (await readdir(dir, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  const statements: string[] = [];
  for (const name of names) {
    const sql = await readFile(new URL(`${name}/migration.sql`, dir), "utf8");
    for (const part of sql.split(/;\s*(?:\r?\n|$)/)) {
      const body = part
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim();
      if (body) statements.push(body);
    }
  }
  return statements;
}

async function resetDatabase() {
  const target = new URL(testEnv.DATABASE_URL);
  const dbName = target.pathname.slice(1);
  // 開発用の DB を消してしまわないための安全装置
  if (!dbName.endsWith("_test")) throw new Error(`テスト用ではない DB です: ${dbName}`);

  const root = new URL(testDbRootUrl);
  const admin = connect(root, root.pathname.slice(1) || "mysql");
  try {
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS \`${dbName}\``);
    await admin.$executeRawUnsafe(
      `CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await admin.$executeRawUnsafe(
      `GRANT ALL PRIVILEGES ON \`${dbName}\`.* TO '${decodeURIComponent(target.username)}'@'%'`,
    );
  } finally {
    await admin.$disconnect();
  }

  // 本番と同じマイグレーションの SQL を、そのまま当てる
  const migrator = connect(root, dbName);
  try {
    for (const statement of await migrationStatements()) {
      await migrator.$executeRawUnsafe(statement);
    }
  } finally {
    await migrator.$disconnect();
  }
}

async function resetBucket() {
  const s3 = new S3Client({
    endpoint: testEnv.S3_ENDPOINT,
    region: testEnv.S3_REGION,
    credentials: {
      accessKeyId: testEnv.S3_ACCESS_KEY_ID,
      secretAccessKey: testEnv.S3_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
  });
  const Bucket = testEnv.S3_BUCKET;
  const exists = await s3.send(new HeadBucketCommand({ Bucket })).then(
    () => true,
    () => false,
  );
  if (!exists) {
    await s3.send(new CreateBucketCommand({ Bucket }));
    return;
  }
  // 前回の実行で残ったオブジェクトを消す
  for (;;) {
    const list = await s3.send(new ListObjectsV2Command({ Bucket }));
    const keys = (list.Contents ?? []).flatMap((o) => (o.Key ? [{ Key: o.Key }] : []));
    if (keys.length === 0) break;
    await s3.send(new DeleteObjectsCommand({ Bucket, Delete: { Objects: keys } }));
  }
}

export default async function setup() {
  await resetDatabase();
  await resetBucket();
}
