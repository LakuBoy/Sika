// Checks for what the browser sends about our own data. Server only: pages import lib/community, without Zod.
import { z } from 'zod';
import {
  ASPECTS, FACT_IDS, MAX_IDS, MAX_LIST_NAME, REPORT_REASONS,
} from './community';
import type { AspectId } from './types';

const placeId = z.string().regex(/^(node|way|relation)\/\d{1,15}$/, 'Unknown place');
const stars = z.number().int().min(1).max(5);
const aspects = z.object(
  Object.fromEntries(ASPECTS.map((a) => [a.id, stars.nullish()])) as Record<AspectId, ReturnType<typeof stars.nullish>>,
);
const favorite = z.object({
  placeId,
  name: z.string().trim().min(1).max(200),
  category: z.enum(['restaurants', 'hotels', 'attractions']),
  kind: z.string().max(60).nullish(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
const listId = z.number().int().positive().max(2147483647);
const listName = z.string().trim().min(1, 'Give the list a name')
  .max(MAX_LIST_NAME, `Use at most ${MAX_LIST_NAME} characters`);

export const schemas = {
  placeId: z.object({ id: placeId }),
  idList: z.object({
    ids: z.string().max(4000).transform((s) => s.split(',')).pipe(z.array(placeId).min(1).max(MAX_IDS)),
  }),
  favorite,
  newList: z.object({ name: listName }),
  renameList: z.object({ listId, name: listName }),
  listById: z.object({ listId }),
  addToList: z.object({ listId, place: favorite }),
  removeFromList: z.object({ listId, placeId }),
  removeById: z.object({ placeId }),
  review: z.object({
    placeId,
    rating: stars,
    body: z.string().trim().max(2000, 'Keep the review under 2,000 characters').default(''),
    aspects: aspects.default({}),
  }),
  report: z.object({
    reviewId: z.number().int().positive(),
    reason: z.enum(REPORT_REASONS.map((r) => r.id)),
  }),
  photoId: z.object({ photoId: z.number().int().positive() }),
  photoReport: z.object({
    photoId: z.number().int().positive(),
    reason: z.enum(REPORT_REASONS.map((r) => r.id)),
  }),
  moderate: z.object({
    kind: z.enum(['review', 'photo']),
    id: z.number().int().positive(),
    action: z.enum(['remove', 'keep']),
  }),
  // status null removes the person's answer
  confirm: z.object({ placeId, status: z.enum(['open', 'gone']).nullable() }),
  // value null removes the person's vote
  fact: z.object({ placeId, fact: z.enum(FACT_IDS), value: z.boolean().nullable() }),
  profile: z.object({
    displayName: z.string().trim().min(2, 'Use at least 2 characters').max(40, 'Use at most 40 characters')
      .regex(/^[^@<>]+$/, 'Names cannot contain @, < or >'),
  }),
};
