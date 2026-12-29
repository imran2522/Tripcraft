import { z } from "zod";

export const itineraryDayItemSchema = z.strictObject({
  time: z.string().optional(),
  name: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(["food", "sight", "activity", "transport", "rest"]),
  durationMinutes: z.number().int().positive().optional(),
  sourceChunkIds: z.array(z.string().min(1)).min(1),
});

export function createItineraryOutputSchema({
  cities,
  dayCount,
  retrievedChunkIds,
}: {
  cities: readonly string[];
  dayCount: number;
  retrievedChunkIds: ReadonlySet<string>;
}) {
  return z.array(
    z.strictObject({
      dayNumber: z.number().int().min(1).max(dayCount),
      city: z.string().refine((city) => cities.includes(city), {
        message: "City must be one of the requested trip cities.",
      }),
      title: z.string().min(1),
      items: z
        .array(
          itineraryDayItemSchema.extend({
            sourceChunkIds: z
              .array(
                z.string().refine((id) => retrievedChunkIds.has(id), {
                  message:
                    "Source chunk ID must refer to a retrieved guide chunk.",
                }),
              )
              .min(1),
          }),
        )
        .min(1),
    }),
  );
}

export const itineraryDayRevisionSchema = z.strictObject({
  title: z.string().min(1),
  items: z.array(itineraryDayItemSchema).min(1),
  notes: z.string().max(4000),
});
