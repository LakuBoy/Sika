import { Alert, AlertDescription, AlertIcon, Box, Button, CloseButton, Flex, Select, Skeleton, SkeletonText, Text } from '@chakra-ui/react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import type { MessageKey } from '../lib/i18n';
import { useT } from '../lib/i18n/react';
import type { Category, CurrencyChoice, ListPlace, Rates } from '../lib/types';
import EmptyState from './EmptyState';
import { LOCAL_FACTS } from '../lib/community';
import { FEATURES, RatesCredit } from './badges';
import { LowDataNotice, LowDataToggle } from './low-data';
import { OfflineNotice } from './offline';
import PrivacyLink from './PrivacyLink';
import PlaceCard from './PlaceCard';

function SkeletonCard() {
  return (
    <Flex p={3} gap={3} rounded="card" bg="surface" shadow="card">
      <Skeleton width="56px" height="56px" rounded="14px" flexShrink={0} />
      <Box flex={1}>
        <Skeleton height="16px" width="65%" />
        <SkeletonText mt={3} noOfLines={2} spacing={2} skeletonHeight="3" />
      </Box>
    </Flex>
  );
}

export interface LoadStatus {
  loading: boolean;
  error: string | null;
  code: string | null;
  savedOn?: string | null; // the places come from a saved area, saved at this time
}
export type Filters = Record<string, boolean>;

interface FilterChip {
  id: string;
  label: string;
  icon?: IconType;
}

interface Props {
  places: ListPlace[];
  total: number;
  status: LoadStatus;
  notice: string | null;
  onDismissNotice: () => void;
  selectedId?: string;
  onSelect: (place: ListPlace) => void;
  onRetry: () => void;
  type: Category;
  filters: Filters;
  toggleFilter: (id: string) => void;
  clearFilters: () => void;
  currency: CurrencyChoice;
  setCurrency: (currency: CurrencyChoice) => void;
  rates?: Rates;
  askBar?: ReactNode;
  asked?: boolean; // the list is ranked for an "Ask" answer
  clearAsk?: () => void;
  onShowMap?: () => void; // set while low-data mode keeps the map away
  onLocate?: () => void; // set on phones, where the round location button needs the map
  offlineButton?: ReactNode;
}

export default function List({
  places, total, status, notice, onDismissNotice, selectedId, onSelect, onRetry, type,
  filters, toggleFilter, clearFilters, currency, setCurrency, rates, askBar, asked, clearAsk, onShowMap, onLocate,
  offlineButton,
}: Props) {
  const t = useT();
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  // Keep the chosen card in view when it is picked on the map.
  useEffect(() => {
    refs.current[selectedId!]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  const tooLarge = status.code === 'too_large';
  const filtered = Object.values(filters).some(Boolean);
  const showEmpty = !status.loading && places.length === 0;
  const kind = t(`list.names.${type}` as MessageKey);

  return (
    <Flex direction="column" flex={1} minH={0}>
      {askBar}
      <Flex px={4} py={2} justify="space-between" align="baseline">
        <Text fontWeight={700} aria-live="polite">
          {status.loading ? t('list.loading') : tooLarge ? t('list.zoomIn') : asked
            ? t('list.countAsked', { n: places.length, total, kind })
            : (places.length === total ? t('list.countAll', { n: places.length, kind }) : t('list.countSome', { n: places.length, total, kind }))}
        </Text>
        <Select
          size="xs" width="auto" rounded="pill" borderColor="line" value={currency} aria-label={t('list.showPricesIn')}
          onChange={(e) => setCurrency(e.target.value as CurrencyChoice)}
        >
          <option value="both">UGX + USD</option>
          <option value="ugx">UGX</option>
          <option value="usd">USD</option>
        </Select>
      </Flex>

      <Flex gap={2} px={3} pb={2} overflowX="auto" sx={{ scrollbarWidth: 'none' }} align="center" flexShrink={0}>
        <LowDataToggle />
        {offlineButton}
        <Box w="1px" h="18px" bg="line" flexShrink={0} aria-hidden />
        <Flex gap={2} role="group" aria-label={t('list.filters')}>
          {([
            { id: 'open', label: t('filter.open') },
            ...FEATURES.filter((f) => !f.only || f.only.includes(type)).map((f) => ({ ...f, label: t(`feature.${f.id}`) })),
            ...LOCAL_FACTS.filter((f) => f.chip).map((f) => ({ id: f.id, label: t(`factChip.${f.id}` as MessageKey) })),
          ] as FilterChip[]).map((f) => {
            const on = !!filters[f.id];
            return (
              <Button
                key={f.id} size="xs" flexShrink={0} rounded="pill" aria-pressed={on} onClick={() => toggleFilter(f.id)}
                leftIcon={f.icon ? <f.icon /> : undefined} variant={on ? 'solid' : 'outline'}
                bg={on ? undefined : 'surface'} borderColor="line"
              >
                {f.label}
              </Button>
            );
          })}
        </Flex>
      </Flex>

      <LowDataNotice onShowMap={onShowMap} onLocate={onLocate} />
      <OfflineNotice savedOn={status.savedOn} />

      {notice && (
        <Alert status="info" fontSize="sm" py={2} mx={3} mb={2} rounded="lg" width="auto">
          <AlertIcon />
          <AlertDescription flex={1}>{notice}</AlertDescription>
          <CloseButton size="sm" onClick={onDismissNotice} />
        </Alert>
      )}

      <Flex flex={1} minH={0} overflowY="auto" direction="column" px={3} pb={4} gap={3}>
        {status.loading && !places.length && [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}

        {showEmpty && tooLarge && (
          <EmptyState kind="zoom" title={t('list.zoomTitle')}>
            {t('list.zoomBody')}
          </EmptyState>
        )}
        {showEmpty && status.error && !tooLarge && (
          <EmptyState kind="error" title={t('list.errorTitle')} action={{ label: t('list.retry'), onClick: onRetry }}>
            {status.error}
          </EmptyState>
        )}
        {showEmpty && !status.error && !tooLarge && asked && !filtered && total > 0 && (
          <EmptyState kind="empty" title={t('list.noFitTitle')} action={{ label: t('list.showAll'), onClick: () => clearAsk?.() }}>
            {t('list.noFitBody')}
          </EmptyState>
        )}
        {showEmpty && !status.error && !tooLarge && filtered && total > 0 && (
          <EmptyState kind="empty" title={t('list.noMatchTitle')} action={{ label: t('list.clearFilters'), onClick: clearFilters }}>
            {t('list.noMatchBody')}
          </EmptyState>
        )}
        {showEmpty && !status.error && !((filtered || asked) && total > 0) && (
          <EmptyState kind="empty" title={t('list.emptyTitle')}>
            {onShowMap ? t('list.emptyNoMap') : t('list.emptyMap')}
            {' '}{t('list.coverage')}
          </EmptyState>
        )}

        {places.map((p) => (
          <div key={p.id} ref={(el) => { refs.current[p.id] = el; }}>
            <PlaceCard place={p} selected={p.id === selectedId} onSelect={() => onSelect(p)} currency={currency} rates={rates} />
          </div>
        ))}
        {places.length > 0 && <Box pt={1}><RatesCredit /></Box>}
        <PrivacyLink />
      </Flex>
    </Flex>
  );
}
