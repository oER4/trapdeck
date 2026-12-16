import { db } from "./db.ts";

export function normalizeTags(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const tag = name.trim().normalize("NFKC");
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

export class TagConflictError extends Error {
  input: string;
  existing: string;
  constructor(input: string, existing: string) {
    super(`「${input}」は「${existing}」として登録されています`);
    this.input = input;
    this.existing = existing;
  }
}
export async function checkTagConflicts(names: string[]) {
  const existing = await db.tag.findMany({
    where: { name: { in: names } },
    select: { name: true },
  });
  for (const name of names) {
    const hit = existing.find((e) => e.name.toLowerCase() === name.toLowerCase());
    if (hit && hit.name !== name) throw new TagConflictError(name, hit.name);
  }
}
export const deleteOrphanTags = () => db.tag.deleteMany({ where: { slides: { none: {} } } });
