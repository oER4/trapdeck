import { db } from "./db.ts";
import { UlidSchema } from "../schema.ts";

export const SlideExists = async (slideId: string) =>
  UlidSchema.safeParse(slideId).success && (await db.slide.count({ where: { id: slideId } })) > 0;
