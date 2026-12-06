// Checks on what goes into and comes out of the model. Server only, so Zod is not sent to the browser.
import { z } from 'zod';
import { MAX_QUESTION, NEEDS, areaOf, text, unchecked, type AskFilters } from './ask';

export const askSchema = z.object({
  q: z.string().trim().min(3, 'Type at least 3 characters').max(MAX_QUESTION, `Use at most ${MAX_QUESTION} characters`),
});

// The shape the model is asked to fill in.
export const filtersShape = z.object({
  category: z.enum(['restaurants', 'hotels', 'attractions']),
  area: z.string().nullable(),
  openNow: z.boolean(),
  needs: z.array(z.string()),
  cuisine: z.string().nullable(),
  maxPriceUGX: z.number().int().nullable(),
  cannotCheck: z.array(z.string()),
});

// Checks and tidies what the model returned. It is treated like any other input from outside.
export function cleanFilters(raw: unknown, question: string): AskFilters | null {
  const parsed = filtersShape.safeParse(raw);
  if (!parsed.success) return null;
  const f = parsed.data;
  const offered = NEEDS.filter((n) => !n.only || n.only.includes(f.category)).map((n) => n.id);
  // An amount nobody typed was made up: "cheap" is not a number.
  const price = /\d/.test(question) && f.maxPriceUGX && f.maxPriceUGX > 0 && f.maxPriceUGX <= 100_000_000
    ? f.maxPriceUGX : null;
  return {
    category: f.category,
    area: areaOf(f.area),
    openNow: f.openNow,
    needs: offered.filter((id) => f.needs.includes(id)),
    cuisine: f.category === 'restaurants' ? text(f.cuisine, 40)?.toLowerCase() ?? null : null,
    maxPriceUGX: price,
    cannotCheck: unchecked(f.cannotCheck, question, offered.filter((id) => f.needs.includes(id))),
  };
}
