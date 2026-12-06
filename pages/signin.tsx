import { Alert, AlertDescription, AlertIcon, Box, Button, Flex, FormControl, FormLabel, Input, Text } from '@chakra-ui/react';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { getProviders, signIn, useSession } from 'next-auth/react';
import { useEffect, useState, type FormEvent } from 'react';
import { IoLogoGoogle } from 'react-icons/io5';
import PageShell from '../components/PageShell';
import { loadMessages } from '../lib/i18n/load';
import { useI18n } from '../lib/i18n/react';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({ props: { messages: await loadMessages(locale) } });

// Only ever return to a page on this site.
function safeReturn(url: string | string[] | undefined) {
  if (typeof window === 'undefined' || !url) return '/';
  try {
    const u = new URL(String(url), window.location.origin);
    return u.origin === window.location.origin ? `${u.pathname}${u.search}` : '/';
  } catch {
    return '/';
  }
}

export default function SignIn() {
  const { t } = useI18n();
  const router = useRouter();
  const { status } = useSession();
  // undefined: loading
  const [providers, setProviders] = useState<Awaited<ReturnType<typeof getProviders>> | undefined>(undefined);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const callbackUrl = safeReturn(router.query.callbackUrl);
  const error = router.query.error;

  useEffect(() => { getProviders().then(setProviders).catch(() => setProviders(null)); }, []);
  useEffect(() => {
    if (router.isReady && status === 'authenticated') router.replace(callbackUrl);
  }, [status, router, callbackUrl]);

  function sendLink(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    signIn('email', { email: email.trim(), callbackUrl });
  }

  const none = providers !== undefined && !providers?.google && !providers?.email;

  return (
    <>
      <Head><title>{t('signin.pageTitle')}</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <PageShell>
        <Box>
          <Text as="h1" fontSize="2xl" fontWeight={800}>{t('signin.title')}</Text>
          <Text color="muted" mt={1}>{t('signin.intro')}</Text>
        </Box>

        {error && (
          <Alert status="error" rounded="lg" fontSize="sm">
            <AlertIcon /><AlertDescription>{error === 'Verification' ? t('signin.errVerification') : error === 'OAuthAccountNotLinked' ? t('signin.errNotLinked') : t('signin.errGeneric')}</AlertDescription>
          </Alert>
        )}

        {router.query.sent ? (
          <Alert status="success" rounded="lg" fontSize="sm">
            <AlertIcon />
            <AlertDescription>
              {t('signin.linkReady')}
            </AlertDescription>
          </Alert>
        ) : (
          <Flex direction="column" gap={4} bg="surface" p={5} rounded="card" shadow="card">
            {providers?.google && (
              <Button leftIcon={<IoLogoGoogle />} variant="outline" borderColor="line" onClick={() => signIn('google', { callbackUrl })}>
                {t('signin.google')}
              </Button>
            )}
            {providers?.email && (
              <form onSubmit={sendLink}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">{t('signin.email')}</FormLabel>
                  <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </FormControl>
                <Button type="submit" width="full" mt={3} isLoading={busy}>{t('signin.sendLink')}</Button>
              </form>
            )}
            {none && <Text fontSize="sm" color="muted">{t('signin.notSetUp')}</Text>}
          </Flex>
        )}
      </PageShell>
    </>
  );
}
