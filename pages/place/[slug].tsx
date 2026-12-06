import { Box, Button, Flex, Text } from '@chakra-ui/react';
import type { GetServerSideProps } from 'next';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import NextLink from 'next/link';
import { useState } from 'react';
import { BiArrowBack } from 'react-icons/bi';
import { useColorMode } from '@chakra-ui/react';
import AccountMenu from '../../components/AccountMenu';
import ColorModeToggle from '../../components/ColorModeToggle';
import LanguageMenu from '../../components/LanguageMenu';
import EmptyState from '../../components/EmptyState';
import { Logo } from '../../components/icons';
import { NoMap } from '../../components/low-data';
import PlaceView from '../../components/PlaceView';
import { useCurrency, useRates } from '../../lib/hooks';
import { loadMessages } from '../../lib/i18n/load';
import type { Messages } from '../../lib/i18n';
import { useT } from '../../lib/i18n/react';
import { useLowData } from '../../lib/low-data';
import { cached, lookupPlace } from '../../lib/osm';
import type { Place } from '../../lib/types';

const Map = dynamic(() => import('../../components/Map'), { ssr: false, loading: () => <Box height="full" bg="subtle" /> });

// Server-rendered so a shared link shows the name and details in previews and search results.
export const getServerSideProps: GetServerSideProps<{ place: Place | null; messages: Messages }> = async ({ params, res, locale }) => {
  const messages = await loadMessages(locale);
  const slug = params!.slug as string;
  const m = /^(node|way|relation)-(\d{1,15})$/.exec(slug);
  if (!m) return { notFound: true };
  try {
    const place = await cached(`l:${slug}`, 3600 * 1000, () => lookupPlace(m[1], m[2]));
    if (!place) return { notFound: true };
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return { props: { place, messages } };
  } catch (e) {
    console.error('place lookup failed:', (e as Error).message);
    res.statusCode = 503;
    return { props: { place: null, messages } };
  }
};

const noop = () => {};

export default function PlacePage({ place }: { place: Place | null }) {
  const t = useT();
  const { colorMode } = useColorMode();
  const [currency] = useCurrency();
  const { rates } = useRates();
  const { low } = useLowData();
  const [mapAsked, setMapAsked] = useState(false);
  const title = place ? t('placePage.title', { name: place.name }) : t('placePage.unavailableTitle');
  const description = place
    ? [place.kind, place.address].filter(Boolean).join(' · ') || t('placePage.descriptionFallback')
    : t('placePage.loadFailedMeta');

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="place" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <Flex direction="column" minH="100dvh">
        <Flex as="header" align="center" justify="space-between" px={4} py={3} bg="surface" borderBottomWidth="1px" borderColor="line">
          <Button as={NextLink} href="/" leftIcon={<BiArrowBack className="flip-rtl" />} variant="ghost" size="sm">
            <Flex align="center" gap={2}><Logo size={20} /><Text fontWeight={800}>Sika</Text></Flex>
          </Button>
          <Flex gap={2} align="center">
            <LanguageMenu />
            <ColorModeToggle size="sm" />
            <AccountMenu />
          </Flex>
        </Flex>

        {place ? (
          <Flex flex={1} direction={{ base: 'column', md: 'row' }} minH={0}>
            <Box width={{ base: 'full', md: '480px' }} flexShrink={0} bg="surface" overflowY="auto">
              <PlaceView place={place} standalone currency={currency} rates={rates} />
            </Box>
            <Box flex={1} minH={{ base: '320px', md: 'auto' }} position="relative">
              {low === false || mapAsked ? (
                <Map
                  view={{ center: [place.lat, place.lng], zoom: 16, nonce: 0 }} places={[]} selected={place}
                  onSelect={noop} onBounds={noop} dark={colorMode === 'dark'} still={!!low}
                />
              ) : (
                low && <Box position="absolute" inset={0}><NoMap onShowMap={() => setMapAsked(true)} /></Box>
              )}
            </Box>
          </Flex>
        ) : (
          <EmptyState kind="error" title={t('placePage.errorTitle')} action={{ label: t('placePage.backToMap'), onClick: () => { window.location.href = '/'; } }}>
            {t('placePage.errorBody')}
          </EmptyState>
        )}
      </Flex>
    </>
  );
}
