// テストファイルごとに読み込まれる。各テストの前に DB を空にする
import { afterAll, beforeEach } from "vite-plus/test";
import { db } from "../src/lib/db.ts";

beforeEach(async () => {
  await db.comment.deleteMany();
  await db.like.deleteMany();
  await db.bookmark.deleteMany();
  await db.slideTag.deleteMany();
  await db.slide.deleteMany();
  await db.tag.deleteMany();
});

afterAll(async () => {
  await db.$disconnect();
});
