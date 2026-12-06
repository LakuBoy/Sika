// Turns the model's reading of a trip request into a checked one. Server only, like lib/ask-parse.
import { z } from 'zod';
import { areaOf, unchecked, words } from './ask';
import { INTERESTS, MAX_DAYS, daysIn, type TripRequest } from './trip';

export const tripShape = z.object({
  area: z.string().nullable(),
  interests: z.array(z.string()),
  cannotCheck: z.array(z.string()),
});

export function cleanTrip(raw: unknown, question: string): TripRequest | null {
  const parsed = tripShape.safeParse(raw);
  if (!parsed.success) return null;
  const askedDays = Math.max(daysIn(question) ?? 1, 1);
  const area = areaOf(parsed.data.area);
  const interests = INTERESTS.filter((i) => parsed.data.interests.includes(i.id) || i.asked.test(question)).map((i) => i.id);
  // Not wishes: the number of days, the area, and what was understood as an interest.
  const understood = (entry: string) => /\bdays?\b|weekend/.test(entry)
    || (area && words(area).includes(entry))
    || INTERESTS.some((i) => interests.includes(i.id) && (i.asked.test(entry) || entry === i.id));
  return {
    area,
    days: Math.min(askedDays, MAX_DAYS),
    askedDays,
    interests,
    cannotCheck: unchecked(parsed.data.cannotCheck, question, []).filter((e) => !understood(e)),
  };
}
