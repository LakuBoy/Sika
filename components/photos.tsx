import { Box, Button, Flex, Link, Text } from '@chakra-ui/react';
import { useRef, useState } from 'react';
import { MAX_PHOTOS } from '../lib/community';
import { useT } from '../lib/i18n/react';
import { useLowData } from '../lib/low-data';
import type { Photo } from '../lib/types';
import ReportMenu from './ReportMenu';

// Small previews load with the page (in low-data mode, only when asked). The large photo loads when opened.
interface StripProps {
  photos: Photo[];
  mine: boolean;
  author: string;
  busy: string | null;
  onRemove: (photoId: number) => void;
  onReport: (photoId: number, reason: string) => void;
}

export function PhotoStrip({ photos, mine, author, busy, onRemove, onReport }: StripProps) {
  const t = useT();
  const { low } = useLowData();
  const [asked, setAsked] = useState(false);
  if (!photos?.length || low === null) return null;
  if (low && !asked) {
    return (
      <Button size="xs" variant="outline" borderColor="line" mt={2} onClick={() => setAsked(true)}>
        {photos.length === 1 ? t('photos.showOne') : t('photos.showMany', { n: photos.length })}
      </Button>
    );
  }
  return (
    <Flex gap={3} mt={2} wrap="wrap">
      {photos.map((p, i) => (
        <Flex key={p.id} direction="column" align="center" gap={1}>
          <Link href={p.url} isExternal rounded="lg" overflow="hidden" display="block">
            <Box
              as="img" src={p.thumbUrl} loading="lazy" w="88px" h="88px" objectFit="cover" bg="subtle"
              alt={mine ? t('photos.altYours', { i: i + 1 }) : t('photos.altOther', { i: i + 1, author })}
            />
          </Link>
          {mine ? (
            <Button
              size="xs" variant="ghost" color="muted" isLoading={busy === `photo-${p.id}`}
              aria-label={t('photos.removeLabel', { i: i + 1 })} onClick={() => onRemove(p.id)}
            >
              {t('photos.remove')}
            </Button>
          ) : (
            <ReportMenu label={t('photos.reportLabel', { i: i + 1 })} onReport={(reason) => onReport(p.id, reason)} />
          )}
          {p.hidden && <Text fontSize="xs" color="muted" maxW="88px" textAlign="center">{t('photos.hidden')}</Text>}
        </Flex>
      ))}
    </Flex>
  );
}

export function AddPhoto({ count, busy, onPick }: { count: number; busy: boolean; onPick: (file: File) => void }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  if (count >= MAX_PHOTOS) {
    return <Text fontSize="xs" color="muted" mb={3}>{t('photos.max', { max: MAX_PHOTOS })}</Text>;
  }
  return (
    <Box mb={3}>
      <input
        ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // so the same file can be picked again after an error
          if (file) onPick(file);
        }}
      />
      <Button size="sm" variant="outline" borderColor="line" isLoading={busy} onClick={() => input.current!.click()}>
        {t('photos.add', { count, max: MAX_PHOTOS })}
      </Button>
      <Text fontSize="xs" color="muted" mt={1}>
        {t('photos.note')}
      </Text>
    </Box>
  );
}
