import '@fontsource-variable/plus-jakarta-sans';
import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { SessionProvider } from 'next-auth/react';
import { useEffect, useMemo } from 'react';
import '../styles/globals.css';
import { FavoritesProvider } from '../components/Favorites';
import { LowDataStyle } from '../components/low-data';
import { OfflineSetup } from '../components/offline';
import { asLocale, DIRECTION } from '../lib/i18n';
import { I18nProvider } from '../lib/i18n/react';
import baseTheme from '../theme';

export default function MyApp({ Component, pageProps }: AppProps) {
  const locale = asLocale(useRouter().locale);
  // Chakra mirrors its own spacing and icons for right-to-left languages.
  const theme = useMemo(() => extendTheme({ direction: DIRECTION[locale] }, baseTheme), [locale]);
  // The server writes these for the first page. Switching language in the browser must change them too.
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = DIRECTION[locale];
  }, [locale]);
  return (
    <ChakraProvider theme={theme}>
      <I18nProvider messages={pageProps.messages}>
        <LowDataStyle />
        <OfflineSetup />
        <SessionProvider session={pageProps.session}>
          <FavoritesProvider>
            <Component {...pageProps} />
          </FavoritesProvider>
        </SessionProvider>
      </I18nProvider>
    </ChakraProvider>
  );
}
