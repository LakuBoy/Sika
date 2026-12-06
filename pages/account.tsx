import {
  AlertDialog, AlertDialogBody, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay,
  Box, Button, Flex, FormControl, FormHelperText, FormLabel, Input, Link, Spinner, Text, useDisclosure, useToast,
} from '@chakra-ui/react';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import NextLink from 'next/link';
import { signIn, signOut, useSession } from 'next-auth/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SaveButton, useFavorites } from '../components/Favorites';
import { CategoryTile } from '../components/icons';
import { MyLists } from '../components/lists';
import PageShell from '../components/PageShell';
import { api } from '../lib/community-client';
import { loadMessages } from '../lib/i18n/load';
import { useI18n } from '../lib/i18n/react';

export const getStaticProps: GetStaticProps = async ({ locale }) => ({ props: { messages: await loadMessages(locale) } });

export default function Account() {
  const { t, error: serverError } = useI18n();
  const { data: session, status, update } = useSession();
  const { saved, loading } = useFavorites();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const dialog = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const current = session?.user?.name;

  useEffect(() => { if (current) setName(current); }, [current]);

  const tell = (title: string, kind: 'success' | 'error' = 'success') => toast({ title, status: kind, duration: 3000, position: 'top' });

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/api/me', 'PATCH', { displayName: name });
      await update();
      tell(t('account.nameUpdated'));
    } catch (err) {
      tell(serverError((err as Error).message), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount() {
    try {
      await api('/api/me', 'DELETE');
      await signOut({ callbackUrl: '/' });
    } catch (err) {
      dialog.onClose();
      tell(serverError((err as Error).message), 'error');
    }
  }

  return (
    <>
      <Head><title>{t('account.pageTitle')}</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <PageShell>
        {status === 'loading' && <Spinner color="primary" alignSelf="center" />}

        {status === 'unauthenticated' && (
          <Box bg="surface" p={5} rounded="card" shadow="card">
            <Text mb={3}>{t('account.signInPrompt')}</Text>
            <Button onClick={() => signIn(undefined, { callbackUrl: '/account' })}>{t('common.signIn')}</Button>
          </Box>
        )}

        {session && (
          <>
            <Text as="h1" fontSize="2xl" fontWeight={800}>{t('account.title')}</Text>

            <Box as="section">
              <Text as="h2" fontWeight={800} mb={2}>{t('account.savedHeading')}</Text>
              {loading && <Spinner size="sm" color="primary" />}
              {!loading && !saved.length && (
                <Text color="muted" fontSize="sm">{t('account.savedEmpty')}</Text>
              )}
              <Flex direction="column" gap={2}>
                {saved.map((f) => (
                  <Flex key={f.placeId} align="center" gap={3} p={3} bg="surface" rounded="card" shadow="card">
                    <CategoryTile category={f.category} size={40} />
                    <Box flex={1} minW={0}>
                      <Link as={NextLink} href={`/place/${f.placeId.replace('/', '-')}`} fontWeight={700}>{f.name}</Link>
                      {f.kind && <Text fontSize="sm" color="muted" textTransform="capitalize">{f.kind}</Text>}
                    </Box>
                    <SaveButton place={{ ...f, id: f.placeId }} color="primary" />
                  </Flex>
                ))}
              </Flex>
            </Box>

            <MyLists />

            <Box as="form" onSubmit={saveName} bg="surface" p={4} rounded="card" shadow="card">
              <FormControl isRequired>
                <FormLabel fontSize="sm">{t('account.nameLabel')}</FormLabel>
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
                <FormHelperText>{t('account.emailNote', { email: session.user.email })}</FormHelperText>
              </FormControl>
              <Button type="submit" size="sm" mt={3} isLoading={busy} isDisabled={name.trim() === current}>{t('account.saveName')}</Button>
            </Box>

            <Flex justify="space-between" wrap="wrap" gap={2}>
              <Button variant="outline" borderColor="line" size="sm" onClick={() => signOut({ callbackUrl: '/' })}>{t('common.signOut')}</Button>
              <Button variant="ghost" colorScheme="red" size="sm" onClick={dialog.onOpen}>{t('account.delete')}</Button>
            </Flex>
          </>
        )}

        <AlertDialog isOpen={dialog.isOpen} onClose={dialog.onClose} leastDestructiveRef={cancelRef} isCentered>
          <AlertDialogOverlay>
            <AlertDialogContent mx={4} bg="surface">
              <AlertDialogHeader>{t('account.deleteTitle')}</AlertDialogHeader>
              <AlertDialogBody>
                {t('account.deleteBody')}
              </AlertDialogBody>
              <AlertDialogFooter gap={2}>
                <Button ref={cancelRef} onClick={dialog.onClose} variant="ghost">{t('account.keep')}</Button>
                <Button colorScheme="red" onClick={removeAccount}>{t('common.delete')}</Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
      </PageShell>
    </>
  );
}
