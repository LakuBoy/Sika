import {
  AlertDialog, AlertDialogBody, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay,
  Box, Button, Checkbox, Flex, Input, Link, Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader,
  ModalOverlay, Spinner, Text, useDisclosure, type ButtonProps,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { signIn, useSession } from 'next-auth/react';
import { useRef, useState, type FormEvent } from 'react';
import { IoListOutline } from 'react-icons/io5';
import { MAX_LISTS, MAX_LIST_NAME } from '../lib/community';
import { useT } from '../lib/i18n/react';
import { asFavorite, useFavorites } from './Favorites';
import type { Favorite, Place, SavedList } from '../lib/types';

function NewListForm({ onCreate, label }: {
  onCreate: (name: string) => Promise<boolean>;
  label?: string;
}) {
  const t = useT();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const { lists } = useFavorites();

  if (lists.length >= MAX_LISTS) {
    return <Text fontSize="sm" color="muted">{t('lists.max', { max: MAX_LISTS })}</Text>;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    if (await onCreate(name.trim())) setName('');
    setBusy(false);
  }

  return (
    <Flex as="form" onSubmit={submit} gap={2}>
      <Input
        size="sm" rounded="md" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_LIST_NAME}
        aria-label={t('lists.newName')} placeholder={t('lists.newName')} dir="auto"
      />
      <Button type="submit" size="sm" flexShrink={0} isLoading={busy} isDisabled={!name.trim()}>{label ?? t('lists.create')}</Button>
    </Flex>
  );
}

// "Add to list" on a place. Ticking a box saves the change at once.
export function AddToListButton({ place, ...props }: ButtonProps & { place: Place }) {
  const t = useT();
  const { data: session } = useSession();
  const { lists, loading, createList, addToList, removeFromList } = useFavorites();
  const [busy, setBusy] = useState<number | null>(null);
  const dialog = useDisclosure();
  const item = asFavorite(place);
  const count = lists.filter((l) => l.placeIds.includes(place.id)).length;

  function open() {
    if (session) dialog.onOpen();
    else signIn(undefined, { callbackUrl: `/place/${place.id.replace('/', '-')}` });
  }

  async function set(list: SavedList, on: boolean) {
    setBusy(list.id);
    await (on ? addToList(list.id, item) : removeFromList(list.id, place.id));
    setBusy(null);
  }

  async function createAndAdd(name: string) {
    const list = await createList(name);
    if (list) await addToList(list.id, item);
    return !!list;
  }

  return (
    <>
      <Button onClick={open} leftIcon={<IoListOutline />} size="sm" variant="outline" {...props}>
        {count ? t('lists.onN', { n: count }) : t('lists.add')}
      </Button>
      <Modal isOpen={dialog.isOpen} onClose={dialog.onClose} isCentered size="sm" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent mx={4} bg="surface">
          <ModalHeader fontSize="md" pe={12} wordBreak="break-word">{t('lists.addTitle', { name: place.name })}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={5}>
            {loading ? <Spinner size="sm" color="primary" /> : (
              <>
                {!lists.length && (
                  <Text fontSize="sm" color="muted" mb={3}>{t('lists.noneYet')}</Text>
                )}
                <Flex direction="column" gap={3} mb={lists.length ? 4 : 0}>
                  {lists.map((l) => (
                    <Checkbox
                      key={l.id} isChecked={l.placeIds.includes(place.id)} isDisabled={busy === l.id}
                      onChange={(e) => set(l, e.target.checked)}
                    >
                      <Text as="span" fontSize="sm" wordBreak="break-word" dir="auto">{l.name}</Text>
                    </Checkbox>
                  ))}
                </Flex>
                <NewListForm onCreate={createAndAdd} label={t('lists.createAndAdd')} />
                <Text fontSize="xs" color="muted" mt={3}>
                  {t('lists.addNote')}
                </Text>
              </>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}

function ListCard({ list, places }: { list: SavedList; places: Map<string, Favorite> }) {
  const t = useT();
  const { renameList, deleteList, removeFromList } = useFavorites();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(list.name);
  const [busy, setBusy] = useState<string | null>(null);
  const confirmDelete = useDisclosure();
  const keepRef = useRef<HTMLButtonElement>(null);
  const count = list.placeIds.length;
  const panelId = `list-${list.id}`;

  async function run(key: string, task: () => Promise<boolean>) {
    setBusy(key);
    const done = await task();
    setBusy(null);
    return done;
  }

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (await run('rename', () => renameList(list.id, name.trim()))) setEditing(false);
  }

  return (
    <Box p={3} bg="surface" rounded="card" shadow="card">
      <Flex align="center" gap={3}>
        <Box flex={1} minW={0}>
          <Text fontWeight={700} wordBreak="break-word" dir="auto">{list.name}</Text>
          <Text fontSize="sm" color="muted">{t('lists.placeCount', { n: count })}</Text>
        </Box>
        <Button
          size="sm" variant="outline" borderColor="line" flexShrink={0} aria-expanded={open} aria-controls={panelId}
          aria-label={open ? t('lists.closeLabel', { name: list.name }) : t('lists.openLabel', { name: list.name })} onClick={() => { setOpen(!open); setEditing(false); }}
        >
          {open ? t('lists.close') : t('lists.open')}
        </Button>
      </Flex>

      {open && (
        <Box id={panelId} mt={3}>
          {!count && (
            <Text fontSize="sm" color="muted">
              {t('lists.empty')}
            </Text>
          )}
          {list.placeIds.map((id) => {
            const place = places.get(id);
            if (!place) return null;
            return (
              <Flex key={id} align="center" gap={3} py={2} borderTopWidth="1px" borderColor="line">
                <Link
                  as={NextLink} href={`/place/${id.replace('/', '-')}`} flex={1} minW={0} fontSize="sm" fontWeight={700}
                  wordBreak="break-word"
                >
                  {place.name}
                </Link>
                <Button
                  size="xs" variant="ghost" flexShrink={0} isLoading={busy === id}
                  aria-label={t('lists.removeLabel', { place: place.name, list: list.name })}
                  onClick={() => run(id, () => removeFromList(list.id, id))}
                >
                  {t('lists.removeFromList')}
                </Button>
              </Flex>
            );
          })}

          {editing ? (
            <Flex as="form" onSubmit={rename} gap={2} mt={3} wrap="wrap">
              <Input
                size="sm" rounded="md" flex="1 1 180px" value={name} onChange={(e) => setName(e.target.value)}
                maxLength={MAX_LIST_NAME} aria-label={t('lists.listName')} dir="auto" autoFocus
              />
              <Button type="submit" size="sm" isLoading={busy === 'rename'} isDisabled={!name.trim()}>{t('lists.save')}</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>
            </Flex>
          ) : (
            <Flex gap={2} mt={3}>
              <Button size="xs" variant="outline" borderColor="line" onClick={() => { setName(list.name); setEditing(true); }}>
                {t('lists.rename')}
              </Button>
              <Button size="xs" variant="ghost" colorScheme="red" onClick={confirmDelete.onOpen}>{t('lists.deleteList')}</Button>
            </Flex>
          )}
        </Box>
      )}

      <AlertDialog
        isOpen={confirmDelete.isOpen} onClose={confirmDelete.onClose} leastDestructiveRef={keepRef} isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent mx={4} bg="surface">
            <AlertDialogHeader>{t('lists.deleteTitle')}</AlertDialogHeader>
            <AlertDialogBody wordBreak="break-word">
              {t('lists.deleteBody', { name: list.name })}
            </AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={keepRef} variant="ghost" onClick={confirmDelete.onClose}>{t('lists.keepList')}</Button>
              <Button
                colorScheme="red" isLoading={busy === 'delete'}
                onClick={() => run('delete', () => deleteList(list.id))}
              >
                {t('common.delete')}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}

// The lists section of the account page.
export function MyLists() {
  const t = useT();
  const { saved, lists, loading, createList } = useFavorites();
  const places = new Map(saved.map((f) => [f.placeId, f]));
  return (
    <Box as="section">
      <Text as="h2" fontWeight={800} mb={1}>{t('lists.heading')}</Text>
      <Text color="muted" fontSize="sm" mb={2}>{t('lists.intro')}</Text>
      {loading ? <Spinner size="sm" color="primary" /> : (
        <Flex direction="column" gap={2}>
          {lists.map((l) => <ListCard key={l.id} list={l} places={places} />)}
          <NewListForm onCreate={async (name) => !!(await createList(name))} />
        </Flex>
      )}
    </Box>
  );
}
