import { Alert, AlertDescription, AlertIcon, Box, Button, Flex, Skeleton, Text, Textarea, useToast } from '@chakra-ui/react';
import { signIn, useSession } from 'next-auth/react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { IoStar, IoStarOutline } from 'react-icons/io5';
import { LOCAL_FACTS, aspectsFor, timeAgo } from '../lib/community';
import type { MessageKey } from '../lib/i18n';
import { useI18n, useT } from '../lib/i18n/react';
import { api, uploadPhoto, usePlaceCommunity } from '../lib/community-client';
import { AddPhoto, PhotoStrip } from './photos';
import ReportMenu from './ReportMenu';
import type { Aspects, Category, ConfirmStatus, Place, Review as ReviewData, Summary } from '../lib/types';

export function Stars({ value, size = '14px' }: { value: number; size?: string }) {
  const t = useT();
  return (
    <Flex as="span" display="inline-flex" gap="1px" color="accent.500" fontSize={size} role="img" aria-label={t('stars.label', { n: value })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Box as={i <= Math.round(value) ? IoStar : IoStarOutline} key={i} aria-hidden="true" />
      ))}
    </Flex>
  );
}

// "Last confirmed open ..." or a warning that people reported it closed. Nothing when nobody has answered.
export function ConfirmedLine({ summary }: { summary?: Summary | null }) {
  const t = useT();
  if (summary?.goneCount) {
    return (
      <Text fontSize="xs" fontWeight={700} color="red.600" _dark={{ color: 'red.300' }}>
        {t('confirm.reportedClosed', { n: summary.goneCount })}
      </Text>
    );
  }
  if (summary?.lastOpenAt) {
    return <Text fontSize="xs" color="muted">{t('confirm.confirmedOpen', { when: timeAgo(summary.lastOpenAt, new Date(), t) })}</Text>;
  }
  return null;
}

function Heading({ children }: { children: ReactNode }) {
  return <Text as="h2" fontWeight={800} fontSize="md" mb={2}>{children}</Text>;
}

// A row of stars that works as one choice. `name` tells screen readers which rating it is.
interface PickerProps {
  name: string;
  value: number;
  onChange: (stars: number) => void;
  size?: string;
  icon?: string;
}

function StarPicker({ name, value, onChange, size = '36px', icon = '26px' }: PickerProps) {
  const t = useT();
  return (
    <Flex gap={1} role="radiogroup" aria-label={name}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Button
          key={i} type="button" role="radio" aria-checked={value === i} aria-label={t('stars.pick', { n: i })}
          onClick={() => onChange(i)} variant="unstyled" display="grid" placeItems="center" minW={size} h={size}
          color="accent.500" fontSize={icon}
        >
          <Box as={i <= value ? IoStar : IoStarOutline} />
        </Button>
      ))}
    </Flex>
  );
}

// A rating that has been cleared in the form is null.
type FormAspects = { [id in keyof Aspects]: number | null };

interface FormProps {
  category: Category;
  mine?: ReviewData;
  busy: boolean;
  onSave: (rating: number, body: string, aspects: FormAspects) => void;
  onDelete: () => void;
}

function ReviewForm({ category, mine, busy, onSave, onDelete }: FormProps) {
  const t = useT();
  const [rating, setRating] = useState(mine?.rating || 0);
  const [aspects, setAspects] = useState<FormAspects>(mine?.aspects || {});
  const offered = aspectsFor(category);
  const [body, setBody] = useState(mine?.body || '');
  const [editing, setEditing] = useState(!mine);

  useEffect(() => {
    setRating(mine?.rating || 0); setBody(mine?.body || ''); setAspects(mine?.aspects || {}); setEditing(!mine);
  }, [mine?.id, mine?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!editing) {
    return (
      <Flex gap={2} mb={3}>
        <Button size="xs" variant="outline" borderColor="line" onClick={() => setEditing(true)}>{t('review.edit')}</Button>
        <Button size="xs" variant="ghost" colorScheme="red" isLoading={busy} onClick={onDelete}>{t('review.deleteIt')}</Button>
      </Flex>
    );
  }

  return (
    <Box
      as="form" mb={4}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSave(rating, body, Object.fromEntries(offered.map((a) => [a.id, aspects[a.id] || null])));
      }}
    >
      <Text fontSize="sm" fontWeight={700}>{t('review.overall')}</Text>
      <StarPicker name={t('review.overallName')} value={rating} onChange={setRating} />
      <Box mt={2}>
        <Text fontSize="xs" color="muted">{t('review.rateDetails')}</Text>
        {offered.map((a) => (
          <Flex key={a.id} align="center" gap={2}>
            <Text fontSize="sm" w="88px" flexShrink={0}>{t(`aspect.${a.id}`)}</Text>
            <StarPicker
              name={t('review.aspectName', { aspect: t(`aspect.${a.id}`) })} value={aspects[a.id] || 0} size="32px" icon="20px"
              onChange={(value) => setAspects((now) => ({ ...now, [a.id]: value }))}
            />
            {aspects[a.id] && (
              <Button
                type="button" size="xs" variant="ghost" aria-label={t('review.clearLabel', { aspect: t(`aspect.${a.id}`) })}
                onClick={() => setAspects((now) => ({ ...now, [a.id]: null }))}
              >
                {t('review.clear')}
              </Button>
            )}
          </Flex>
        ))}
      </Box>
      <Textarea
        mt={2} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={3} fontSize="sm"
        aria-label={t('review.yourReview')} placeholder={t('review.placeholder')} borderColor="line"
      />
      <Flex gap={2} mt={2}>
        <Button type="submit" size="sm" isDisabled={!rating} aria-describedby={rating ? undefined : 'rating-hint'} isLoading={busy}>{mine ? t('review.update') : t('review.post')}</Button>
        {mine && <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>}
      </Flex>
      {!rating && (
        <Text id="rating-hint" fontSize="xs" color="muted" mt={1}>{t('review.chooseStars')}</Text>
      )}
    </Box>
  );
}

interface ReviewProps {
  category: Category;
  review: ReviewData;
  busy: string | null;
  onReport: (reviewId: number, reason: string) => void;
  onRemovePhoto: (photoId: number) => void;
  onReportPhoto: (photoId: number, reason: string) => void;
}

function Review({ category, review, busy, onReport, onRemovePhoto, onReportPhoto }: ReviewProps) {
  const t = useT();
  const details = aspectsFor(category).filter((a) => review.aspects?.[a.id]);
  return (
    <Box py={3} borderTopWidth="1px" borderColor="line">
      <Flex justify="space-between" gap={2} align="center">
        <Flex gap={2} align="center" wrap="wrap">
          <Text fontWeight={700} fontSize="sm">{review.mine ? t('review.you') : review.author}</Text>
          <Stars value={review.rating} />
          <Text fontSize="xs" color="faint">{timeAgo(review.updatedAt, new Date(), t)}</Text>
        </Flex>
        {!review.mine && <ReportMenu label={t('review.reportLabel')} onReport={(reason) => onReport(review.id, reason)} />}
      </Flex>
      {details.length > 0 && (
        <Text fontSize="xs" color="muted" mt={1}>
          {details.map((a) => t('review.aspectScore', { aspect: t(`aspect.${a.id}`), n: review.aspects[a.id]! })).join(' · ')}
        </Text>
      )}
      {/* Review text comes from other people: React renders it as plain text. */}
      {review.body && <Text fontSize="sm" mt={1} whiteSpace="pre-wrap" wordBreak="break-word" dir="auto">{review.body}</Text>}
      <PhotoStrip
        photos={review.photos} mine={review.mine} author={review.author} busy={busy}
        onRemove={onRemovePhoto} onReport={onReportPhoto}
      />
      {review.hidden && (
        <Text fontSize="xs" color="muted" mt={1}>{t('review.hiddenAfterReports')}</Text>
      )}
    </Box>
  );
}

// Everything visitors add to a place: "still open?", local facts and reviews.
export default function CommunitySection({ place, onChanged }: { place: Place; onChanged?: () => void }) {
  const { t, error: serverError } = useI18n();
  const { data: session } = useSession();
  const { data, error, reload } = usePlaceCommunity(place.id, session?.user?.id);
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  if (error) {
    return (
      <Alert status="warning" rounded="lg" fontSize="sm" my={3}>
        <AlertIcon />
        <AlertDescription flex={1}>{t('review.loadFailed')}</AlertDescription>
        <Button size="xs" onClick={reload}>{t('list.retry')}</Button>
      </Alert>
    );
  }
  if (!data) return <Skeleton height="120px" my={3} rounded="lg" />;

  const { summary, reviews, mine } = data;
  const myReview = reviews.find((r) => r.mine);
  const facts = LOCAL_FACTS.filter((f) => !f.only || f.only.includes(place.category));
  const breakdown = aspectsFor(place.category).filter((a) => summary?.aspects?.[a.id]);

  // Guests are sent to sign in; they come back to this place's page.
  async function run(key: string, task: () => Promise<unknown>, done?: string) {
    if (!session) {
      signIn(undefined, { callbackUrl: `/place/${place.id.replace('/', '-')}` });
      return;
    }
    setBusy(key);
    try {
      await task();
      reload();
      onChanged?.();
      if (done) toast({ title: done, status: 'success', duration: 2500, position: 'top' });
    } catch (e) {
      toast({ title: serverError((e as Error).message), status: 'error', duration: 4000, position: 'top' });
    } finally {
      setBusy(null);
    }
  }

  const act = (key: string, url: string, method: string, body: unknown, done?: string) => run(key, () => api(url, method, body), done);

  const confirm = (status: ConfirmStatus) => act(
    `confirm-${status}`, '/api/community/confirm', 'PUT',
    { placeId: place.id, status: mine.status === status ? null : status },
  );

  // yes -> no -> no answer
  const vote = (fact: string) => {
    const now = mine.facts[fact];
    const value = now === undefined ? true : now ? false : null;
    act(`fact-${fact}`, '/api/community/fact', 'PUT', { placeId: place.id, fact, value });
  };

  return (
    <Box>
      <Box py={4} borderTopWidth="1px" borderColor="line">
        <Heading>{t('review.stillThere')}</Heading>
        <Flex gap={2} wrap="wrap" mb={2}>
          <Button
            size="sm" aria-pressed={mine.status === 'open'} variant={mine.status === 'open' ? 'solid' : 'outline'}
            isLoading={busy === 'confirm-open'} onClick={() => confirm('open')}
          >
            {t('review.yesOpen')}
          </Button>
          <Button
            size="sm" colorScheme="red" aria-pressed={mine.status === 'gone'}
            variant={mine.status === 'gone' ? 'solid' : 'outline'}
            isLoading={busy === 'confirm-gone'} onClick={() => confirm('gone')}
          >
            {t('review.noClosed')}
          </Button>
        </Flex>
        <ConfirmedLine summary={summary} />
        {!summary?.lastOpenAt && !summary?.goneCount && (
          <Text fontSize="xs" color="muted">{t('review.nobodyConfirmed')}</Text>
        )}
      </Box>

      <Box py={4} borderTopWidth="1px" borderColor="line">
        <Heading>{t('review.visitorsSay')}</Heading>
        <Flex gap={2} wrap="wrap">
          {facts.map((f) => {
            const tally = summary?.tally[f.id];
            const factName = t(`fact.${f.id}` as MessageKey);
            const my = mine.facts[f.id];
            return (
              <Button
                key={f.id} size="xs" rounded="pill" isLoading={busy === `fact-${f.id}`} onClick={() => vote(f.id)}
                variant={my === undefined ? 'outline' : 'solid'} colorScheme={my === false ? 'gray' : 'brand'}
                borderColor="line" fontWeight={summary?.facts.includes(f.id) ? 800 : 500}
                aria-label={t('review.factAria', { fact: factName, yes: tally?.yes || 0, no: tally?.no || 0, mine: my === undefined ? t('review.mineNone') : my ? t('review.mineYes') : t('review.mineNo') })}
              >
                {my === true ? '✓ ' : my === false ? '✗ ' : ''}{factName}
                {tally && <Text as="span" ms={1.5} opacity={0.75}>{t('review.yesNo', { yes: tally.yes, no: tally.no })}</Text>}
              </Button>
            );
          })}
        </Flex>
        <Text fontSize="xs" color="muted" mt={2}>
          {t('review.factsHint')}
        </Text>
      </Box>

      <Box py={4} borderTopWidth="1px" borderColor="line">
        <Heading>{t('review.heading')}</Heading>
        {summary?.count ? (
          <Flex gap={2} align="center" mb={3}>
            <Text fontSize="2xl" fontWeight={800}>{summary.rating!.toFixed(1)}</Text>
            <Stars value={summary.rating!} size="18px" />
            <Text fontSize="sm" color="muted">{t('review.count', { n: summary.count })}</Text>
          </Flex>
        ) : (
          <Text fontSize="sm" color="muted" mb={3}>{t('review.none')}</Text>
        )}

        {breakdown.length > 0 && (
          <Box as="ul" listStyleType="none" mb={4} fontSize="sm" aria-label={t('review.avgDetail')}>
            {breakdown.map((a) => {
              const { rating, count } = summary!.aspects[a.id]!;
              return (
                <Flex as="li" key={a.id} gap={2} align="center">
                  <Text as="span" w="88px" flexShrink={0}>{t(`aspect.${a.id}`)}</Text>
                  <Stars value={rating} size="13px" />
                  <Text as="span" fontWeight={700}>{rating.toFixed(1)}</Text>
                  <Text as="span" color="muted">({count})</Text>
                </Flex>
              );
            })}
          </Box>
        )}

        {session ? (
          <ReviewForm
            key={place.id} category={place.category} mine={myReview} busy={busy === 'review'}
            onSave={(rating, body, aspects) => act(
              'review', '/api/community/review', 'PUT', { placeId: place.id, rating, body, aspects }, t('review.saved'),
            )}
            onDelete={() => act('review', '/api/community/review', 'DELETE', { placeId: place.id }, t('review.deleted'))}
          />
        ) : (
          <Button size="sm" mb={3} onClick={() => signIn(undefined, { callbackUrl: `/place/${place.id.replace('/', '-')}` })}>
            {t('review.signInToWrite')}
          </Button>
        )}

        {myReview && data.photosEnabled && (
          <AddPhoto
            count={myReview.photos.length} busy={busy === 'add-photo'}
            onPick={(file) => run('add-photo', () => uploadPhoto(place.id, file), t('review.photoAdded'))}
          />
        )}

        {reviews.map((r) => (
          <Review
            key={r.id} category={place.category} review={r} busy={busy}
            onRemovePhoto={(photoId) => act(`photo-${photoId}`, '/api/community/photo', 'DELETE', { photoId }, t('review.photoRemoved'))}
            onReportPhoto={(photoId, reason) => act(
              'report', '/api/community/report-photo', 'POST', { photoId, reason }, t('review.photoReported'),
            )}
            onReport={(reviewId, reason) => act(
              'report', '/api/community/report', 'POST', { reviewId, reason }, t('review.reported'),
            )}
          />
        ))}
      </Box>
    </Box>
  );
}
