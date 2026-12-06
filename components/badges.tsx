import { Badge, Box, Flex, Link, Text } from '@chakra-ui/react';
import type { IconType } from 'react-icons';
import { IoCard, IoCafe, IoRestaurant, IoWifi } from 'react-icons/io5';
import { MdAccessible } from 'react-icons/md';
import { useT } from '../lib/i18n/react';
import { formatPrice } from '../lib/money';
import type { Category, CurrencyChoice, FeatureId, Features, OpenStatus, Price as PriceValue, Rates } from '../lib/types';

export interface FeatureFilter {
  id: FeatureId;
  icon: IconType;
  only?: Category[];
}

// Facts visitors filter by. `only` limits a filter to the categories where it makes sense.
export const FEATURES: FeatureFilter[] = [
  { id: 'wifi', icon: IoWifi },
  { id: 'wheelchair', icon: MdAccessible },
  { id: 'takeaway', icon: IoRestaurant, only: ['restaurants'] },
  { id: 'outdoor', icon: IoCafe, only: ['restaurants'] },
  { id: 'cards', icon: IoCard },
];

export function OpenBadge({ status }: { status?: OpenStatus | null }) {
  if (!status || status.state === 'unknown') return null;
  const open = status.state === 'open';
  return (
    <Badge
      colorScheme={open ? (status.soon ? 'orange' : 'green') : 'red'} textTransform="none" fontWeight={700}
      whiteSpace="normal" lineHeight="1.4"
    >
      {open ? '● ' : ''}{status.label}
    </Badge>
  );
}

export function FeatureIcons({ features, max = 4 }: { features?: Features; max?: number }) {
  const t = useT();
  const on = FEATURES.filter((f) => features?.[f.id]).slice(0, max);
  if (!on.length) return null;
  return (
    <Flex gap={2} color="muted" fontSize="16px">
      {on.map((f) => <Box key={f.id} as={f.icon} title={t(`feature.${f.id}`)} aria-label={t(`feature.${f.id}`)} />)}
    </Flex>
  );
}

interface PriceProps {
  price: PriceValue;
  currency?: CurrencyChoice;
  rates?: Rates;
  size?: string;
}

export function Price({ price, currency, rates, size = 'sm' }: PriceProps) {
  const t = useT();
  const p = formatPrice(price, currency, rates, t);
  if (!p) return null;
  return (
    <Text fontSize={size} fontWeight={700}>
      {p.main}
      {p.extra && <Text as="span" fontWeight={500} color="muted"> · {p.extra}</Text>}
    </Text>
  );
}

export function RatesCredit() {
  const t = useT();
  return (
    <Text fontSize="xs" color="faint">
      {t('rates.credit')} <Link href="https://www.exchangerate-api.com" isExternal rel="noopener noreferrer" textDecoration="underline">{t('rates.by')}</Link>
    </Text>
  );
}
