import { z } from "zod";
import { citySlug } from "@/lib/rag/citySlug";

const dateSchema = z
  .union([z.iso.datetime({ offset: true }), z.iso.date()])
  .transform((value) => new Date(value));

export const tripBriefSchema = z
  .strictObject({
    cities: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(100)
          .refine((city) => citySlug(city).length > 0),
      )
      .min(1)
      .max(20),
    startDate: dateSchema,
    endDate: dateSchema,
    interests: z.array(z.string().trim().min(1)).max(20),
    budget: z.enum(["low", "mid", "high"]),
    notes: z.string().max(4000).optional(),
  })
  .refine((brief) => brief.endDate > brief.startDate, {
    message: "endDate must be after startDate.",
    path: ["endDate"],
  })
  .refine(
    (brief) =>
      Math.floor(
        (Date.UTC(
          brief.endDate.getUTCFullYear(),
          brief.endDate.getUTCMonth(),
          brief.endDate.getUTCDate(),
        ) -
          Date.UTC(
            brief.startDate.getUTCFullYear(),
            brief.startDate.getUTCMonth(),
            brief.startDate.getUTCDate(),
          )) /
          86_400_000,
      ) < 31,
    {
      message: "A trip cannot exceed 31 calendar days.",
      path: ["endDate"],
    },
  );
