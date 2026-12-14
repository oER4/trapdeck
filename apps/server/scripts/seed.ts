import { ulid } from "ulid";
import { db } from "../src/lib/db.ts";
import { env } from "../src/config.ts";

if (env.NODE_ENV === "production") throw new Error("本番では実行しない");

await db.slide.deleteMany();
await db.tag.deleteMany();

const tagNames = ["Unity", "Go", "React", "CTF", "Blender", "LT"];
for (const name of tagNames) {
  await db.tag.create({ data: { name } });
}
const users = ["o_ER4", "ramdos", "Pugma"];
const ids: string[] = [];
for (let i = 0; i < 20; i++) {
  const id = ulid(Date.now() + i);
  ids.push(id);
  await db.slide.create({
    data: {
      id,
      title: `スライド ${i + 1}`,
      description: "シード用のスライドです",
      uploadedBy: users[i % users.length],
      pageCount: 10,
      originalFileName: `slide-${i + 1}.pdf`,
      fileKey: `seed/${id}.pdf`,
      fileSize: 1_000_000,
      thumbnailKey: `seed/${id}.png`,
      tags: {
        create: [{ position: 0, tag: { connect: { name: tagNames[i % tagNames.length] } } }],
      },
    },
  });
}
await db.$disconnect();
console.log(`seeded ${ids.length} slides`);
