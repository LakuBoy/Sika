// Plan a trip: a sentence and a start date become day-by-day stops at real places.
// A shared link carries only the start date and place ids, and needs no AI.
import { Box, Button, Flex, FormControl, FormLabel, Input, Link, Spinner, Text, useToast } from '@chakra-ui/react';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { IoLogoWhatsapp, IoNavigate } from 'react-icons/io5';
import { CategoryTile } from '../components/icons';
import PageShell from '../components/PageShell';
import { MAX_QUESTION } from '../lib/ask';
import { api } from '../lib/community-client';
import { loadMessages } from '../lib/i18n/load';
import { numberLocale, type MessageKey } from '../lib/i18n';
import { useI18n } from '../lib/i18n/react';
import { distanceKm } from '../lib/geo';
import type { Place, Summary } from '../lib/types';
import {
  INTERESTS, SLOTS, addDays, buildPlan, candidates, decodeTrip, encodeTrip, hoursAt, interestsOf, startingPoint, unmatched,
  type Choices, type LatLng, type Plan, type Slot, type TripRequest,
} from '../lib/trip';

const KAMPALA: LatLng = [0.3476, 32.5825];

interface Trip {
  start: string;
  plan: Plan;
  request: TripRequest | null; // null for a shared link
  choices: Choices | null;
  found: boolean; // the named area was found on the map
}

// Tomorrow's date in East Africa.
const tomorrow = () => addDays(new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10), 1);
export const getStaticProps: GetStaticProps = async ({ locale }) => ({ props: { messages: await loadMessages(locale) } });

const dayName = (date: string, locale: Parameters<typeof numberLocale>[0]) => new Date(`${date}T12:00:00Z`)
  .toLocaleDateString(locale === 'en' ? 'en-GB' : numberLocale(locale), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

async function placesAround(type: string, [lat, lng]: LatLng, reach: number, signal: AbortSignal, failed: string): Promise<Place[]> {
  const q = new URLSearchParams({
    type, south: String(lat - reach), west: String(lng - reach), north: String(lat + reach), east: String(lng + reach),
  });
  const res = await fetch(`/api/places?${q}`, { signal });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || failed);
  return body.places;
}

function Stop({ slot, date, place, previous, interests, onReplace, onRemove }: {
  slot: Slot;
  date: string;
  place: Place | null;
  previous: Place | undefined;
  interests: string[];
  onReplace?: () => void;
  onRemove?: () => void;
}) {
  const { t } = useI18n();
  const state = place && hoursAt(place, date, slot);
  const why = place ? interestsOf(place, interests).map((i) => t(`interest.${i.id}` as MessageKey)) : [];
  const km = place && previous ? distanceKm(previous.lat, previous.lng, place.lat, place.lng) : null;
  return (
    <Box py={3} borderTopWidth="1px" borderColor="line" data-stop={slot.id}>
      <Text fontSize="xs" fontWeight={800} color="muted">{t('plan.stopLine', { slot: t(`slot.${slot.id}`), time: slot.time })}</Text>
      {km != null && previous && place && (
        <Text fontSize="xs" color="faint">
          {t('plan.fromPrevious', { distance: km < 1 ? t('card.distanceM', { n: Math.round(km * 1000) }) : t('card.distanceKm', { n: km.toFixed(1) }), name: previous.name })}{' '}
          <Link
            href={`https://www.openstreetmap.org/directions?route=${previous.lat}%2C${previous.lng}%3B${place.lat}%2C${place.lng}`}
            isExternal rel="noopener noreferrer" textDecoration="underline"
          >
            {t('plan.route')}
          </Link>
        </Text>
      )}
      {!place ? (
        <Flex mt={1} gap={2} align="center" justify="space-between">
          <Text fontSize="sm" color="muted">{t('plan.free')}</Text>
          {onReplace && <Button size="xs" variant="outline" borderColor="line" onClick={onReplace}>{t('plan.suggest')}</Button>}
        </Flex>
      ) : (
        <Flex gap={3} mt={1}>
          <CategoryTile category={place.category} size={40} />
          <Box flex={1} minW={0}>
            <Link href={`/place/${place.id.replace('/', '-')}`} isExternal fontWeight={700} wordBreak="break-word">{place.name}</Link>
            <Text fontSize="sm" color="muted" textTransform="capitalize">{place.kind}</Text>
            {why.length > 0 && <Text fontSize="xs" fontWeight={700} color="primary">✓ {why.join(' · ')}</Text>}
            <Text fontSize="xs" color={state === 'closed' ? 'red.500' : 'muted'}>
              {state === 'open' ? t('plan.openAt', { time: slot.time })
                : state === 'closed' ? t('plan.closedAt', { time: slot.time }) : t('plan.hoursUnknown')}
            </Text>
            <Flex gap={2} mt={1} wrap="wrap">
              <Button
                as="a" href={`https://www.openstreetmap.org/directions?to=${place.lat}%2C${place.lng}`} target="_blank"
                rel="noopener noreferrer" size="xs" leftIcon={<IoNavigate />} variant="ghost"
              >
                {t('place.directions')}
              </Button>
              {onReplace && (
                <Button size="xs" variant="ghost" onClick={onReplace} aria-label={t('plan.replaceLabel', { name: place.name })}>{t('plan.replace')}</Button>
              )}
              {onRemove && (
                <Button size="xs" variant="ghost" onClick={onRemove} aria-label={t('plan.removeLabel', { name: place.name })}>{t('favorites.remove')}</Button>
              )}
            </Flex>
          </Box>
        </Flex>
      )}
    </Box>
  );
}

export default function PlanPage() {
  const { t, locale, error: serverError } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [text, setText] = useState('');
  const [start, setStart] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [skipped, setSkipped] = useState<Record<string, Set<string>>>({});
  const current = useRef<AbortController | null>(null);
  const shared = router.isReady && (router.query.d !== undefined || router.query.p !== undefined);

  useEffect(() => {
    setStart(tomorrow());
    api<{ enabled: boolean }>('/api/trip').then((b) => setEnabled(b.enabled)).catch(() => setEnabled(false));
    return () => current.current?.abort();
  }, []);

  // A shared link: look up its places.
  useEffect(() => {
    if (!shared) return undefined;
    const link = decodeTrip(router.query.d, router.query.p);
    if (!link) { setError(t('plan.linkIncomplete')); return undefined; }
    const ids = [...new Set(link.days.flat().filter((id): id is string => !!id))];
    let alive = true;
    setBusy(t('plan.opening'));
    (ids.length ? api<{ places: Place[] }>(`/api/lookup?ids=${encodeURIComponent(ids.join(','))}`) : Promise.resolve({ places: [] }))
      .then(({ places }) => {
        if (!alive) return;
        const byId = new Map(places.map((p) => [p.id, p]));
        const plan = link.days.map((day) => day.map((id) => (id && byId.get(id)) || null));
        setTrip({ start: link.start, plan, request: null, choices: null, found: true });
        if (ids.some((id) => !byId.has(id))) setError(t('plan.someGone'));
      })
      .catch((e) => { if (alive) setError(serverError((e as Error).message)); })
      .finally(() => { if (alive) setBusy(null); });
    return () => { alive = false; };
  }, [shared, router.query.d, router.query.p, t, serverError]);

  function cancel() {
    current.current?.abort();
    current.current = null;
    setBusy(null);
  }

  async function plan(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 3 || !start) return;
    cancel();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    const mine = () => current.current === controller;
    setError(null);
    setTrip(null);
    setSkipped({});
    setBusy(t('plan.reading'));
    try {
      const res = await fetch('/api/trip', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: text }), signal,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(serverError(body.error || t('plan.helperFailed')));
      const request: TripRequest = body.trip;
      const center: LatLng = body.center || KAMPALA;
      if (!mine()) return;
      setBusy(t('plan.finding'));
      // One after the other: the public map servers ask for light use.
      const activities = await placesAround('attractions', center, 0.1, signal, t('plan.loadFailed'));
      const food = await placesAround('restaurants', center, 0.04, signal, t('plan.loadFailed'));
      // Leave out places visitors recently reported closed. The plan still works if this fails.
      const ids = [...activities, ...food].slice(0, 150).map((p) => p.id);
      const summaries = ids.length
        ? await api<{ summaries: Record<string, Summary> }>(`/api/community/summaries?ids=${encodeURIComponent(ids.join(','))}`)
          .then((b) => b.summaries).catch(() => ({}))
        : {};
      const closed = new Set(Object.entries(summaries as Record<string, Summary>).filter(([, s]) => s.goneCount).map(([id]) => id));
      if (!mine()) return;
      if (!activities.length && !food.length) throw new Error(t('plan.noPlaces'));
      const choices: Choices = { activities, food, interests: request.interests, center, closed };
      setTrip({ start, plan: buildPlan(request.days, start, choices), request, choices, found: !!body.center });
      router.replace('/plan', undefined, { shallow: true });
    } catch (err) {
      if (mine()) setError(serverError((err as Error).message));
    } finally {
      if (mine()) setBusy(null);
    }
  }

  const setStop = (d: number, s: number, place: Place | null) => setTrip((t) => t && {
    ...t, plan: t.plan.map((day, i) => (i === d ? day.map((p, j) => (j === s ? place : p)) : day)),
  });

  function replace(d: number, s: number) {
    if (!trip?.choices) return;
    const key = `${d}-${s}`;
    const now = trip.plan[d][s];
    const skip = new Set(skipped[key]);
    if (now) skip.add(now.id);
    const used = trip.plan.flat().filter((p): p is Place => !!p);
    const from = startingPoint(trip.plan[d], s, trip.choices.center);
    const next = candidates(SLOTS[s], addDays(trip.start, d), from, trip.choices, used, skip)[0];
    if (!next) {
      toast({ title: t('plan.noOther'), status: 'info', duration: 3000, position: 'top' });
      return;
    }
    setSkipped((all) => ({ ...all, [key]: skip }));
    setStop(d, s, next);
  }

  const link = trip && typeof window !== 'undefined' ? `${window.location.origin}/plan?${encodeTrip(trip.start, trip.plan)}` : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: t('place.linkCopied'), status: 'success', duration: 2000, position: 'top' });
    } catch {
      toast({ title: t('plan.copyFailed'), status: 'error', duration: 3000, position: 'top' });
    }
  }

  const request = trip?.request;
  const interests = request?.interests || [];

  return (
    <>
      <Head>
        <title>{t('plan.pageTitle')}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <PageShell>
        <Box>
          <Text as="h1" fontSize="2xl" fontWeight={800}>{shared ? t('plan.sharedTitle') : t('plan.title')}</Text>
          <Text color="muted" fontSize="sm">
            {shared ? t('plan.sharedHint') : t('plan.hint')}
          </Text>
        </Box>

        {shared && <Button as="a" href="/plan" size="sm" alignSelf="flex-start" variant="outline" borderColor="line">{t('plan.own')}</Button>}
        {!shared && enabled === false && <Text color="muted">{t('plan.notSetUp')}</Text>}
        {!shared && enabled && (
          <Box as="form" onSubmit={plan} bg="surface" p={4} rounded="card" shadow="card">
            <FormControl isRequired>
              <FormLabel fontSize="sm">{t('plan.yourTrip')}</FormLabel>
              <Input
                value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_QUESTION}
                placeholder={t('plan.tripPlaceholder')}
              />
            </FormControl>
            <FormControl isRequired mt={3}>
              <FormLabel fontSize="sm">{t('plan.firstDay')}</FormLabel>
              <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} maxW="220px" />
            </FormControl>
            <Button type="submit" size="sm" mt={3} isDisabled={!!busy || text.trim().length < 3}>{t('plan.planIt')}</Button>
          </Box>
        )}

        <Box role="status">
          {busy && (
            <Flex align="center" gap={2}>
              <Spinner size="sm" color="primary" />
              <Text flex={1} fontSize="sm">{busy}</Text>
              {!shared && <Button size="xs" variant="ghost" onClick={cancel}>{t('common.cancel')}</Button>}
            </Flex>
          )}
          {error && !busy && <Text fontSize="sm" color="red.600" _dark={{ color: 'red.300' }}>{error}</Text>}
        </Box>

        {trip && (
          <>
            {request && (
              <Box fontSize="sm">
                <Text fontWeight={700}>
                  {t('plan.near', { days: t('plan.days', { n: request.days }), area: trip.found && request.area ? request.area : t('plan.centralKampala') })}
                  {interests.length > 0 && ` · ${INTERESTS.filter((i) => interests.includes(i.id)).map((i) => t(`interest.${i.id}` as MessageKey)).join(', ')}`}
                </Text>
                {request.area && !trip.found && <Text color="muted">{t('plan.areaNotFound', { area: request.area })}</Text>}
                {request.askedDays > request.days && (
                  <Text color="muted">{t('plan.askedDays', { asked: request.askedDays, days: request.days })}</Text>
                )}
                {request.cannotCheck.length > 0 && <Text color="muted">{t('ask.cannotCheck', { list: request.cannotCheck.join(', ') })}</Text>}
                {unmatched(trip.plan, interests).map((i) => (
                  <Text key={i.id} color="muted">
                    {t('plan.nothingMatches', { interest: t(`interest.${i.id}` as MessageKey) })}
                  </Text>
                ))}
                <Text color="faint" fontSize="xs" mt={1}>{t('plan.aiNote')}</Text>
              </Box>
            )}

            {trip.plan.map((day, d) => {
              const date = addDays(trip.start, d);
              return (
                <Box as="section" key={date} bg="surface" px={4} pt={4} pb={1} rounded="card" shadow="card">
                  <Text as="h2" fontWeight={800} mb={2}>{t('plan.dayHeading', { n: d + 1, date: dayName(date, locale) })}</Text>
                  {SLOTS.map((slot, s) => (
                    <Stop
                      key={slot.id} slot={slot} date={date} place={day[s]} interests={interests}
                      previous={day.slice(0, s).reverse().find((p): p is Place => !!p)}
                      onReplace={trip.choices ? () => replace(d, s) : undefined}
                      onRemove={trip.choices ? () => setStop(d, s, null) : undefined}
                    />
                  ))}
                </Box>
              );
            })}

            <Box>
              <Flex gap={2} wrap="wrap">
                <Button
                  as="a" href={`https://wa.me/?text=${encodeURIComponent(t('plan.whatsappText', { link }))}`} target="_blank"
                  rel="noopener noreferrer" leftIcon={<IoLogoWhatsapp />} size="sm"
                >
                  {t('plan.whatsappShare')}
                </Button>
                <Button size="sm" variant="outline" borderColor="line" onClick={copy}>{t('plan.copyLink')}</Button>
              </Flex>
              <Text fontSize="xs" color="muted" mt={2}>
                {t('plan.linkNote')}
              </Text>
              <Text fontSize="xs" color="faint" mt={2}>
                {t('plan.disclaimer')}
              </Text>
            </Box>
          </>
        )}
      </PageShell>
    </>
  );
}
