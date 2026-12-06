import {
  Alert, AlertDescription, AlertIcon, Box, Button, Flex, Modal, ModalBody, ModalCloseButton, ModalContent,
  ModalHeader, ModalOverlay, Text, useDisclosure, useToast,
} from '@chakra-ui/react';
import { useCallback, useEffect, useState } from 'react';
import {
  countPlaces, deleteArea, deleteEverything, downloadArea, onSavedChange, readAreas, saveArea, savedOn, useOnline,
  type Box as Area, type SavedArea,
} from '../lib/offline';

// Registers the service worker that lets the app open without signal. Only in the real app: in development it
// would keep old files, so any copy left from a test run is removed instead.
export function OfflineSetup() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    } else {
      navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
    }
  }, []);
  return null;
}

export function OfflineNotice({ savedOn: date }: { savedOn?: string | null }) {
  const online = useOnline();
  if (online && !date) return null;
  return (
    <Alert status={online ? 'info' : 'warning'} fontSize="sm" py={2} mx={3} mb={2} rounded="lg" width="auto" flexShrink={0}>
      <AlertIcon />
      <AlertDescription flex={1}>
        {!online && 'You are offline. '}
        {date
          ? `Showing places saved on ${savedOn(date)}. Opening hours and details may have changed.`
          : 'Areas you saved and places you opened before still work.'}
      </AlertDescription>
    </Alert>
  );
}

interface Props {
  box: Area | null; // the area on screen; null until it is known
  name: string;
}

// The button, and the panel to save the area on screen and to see and delete what is saved.
export function OfflineButton({ box, name }: Props) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [areas, setAreas] = useState<SavedArea[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(() => { readAreas().then(setAreas); }, []);
  useEffect(() => { if (isOpen) { load(); return onSavedChange(load); } return undefined; }, [isOpen, load]);

  async function save() {
    if (!box) return;
    setBusy(true); setError(null);
    try {
      await saveArea(await downloadArea(box, name));
      toast({ title: 'Area saved on this device', status: 'success', duration: 3000, position: 'top' });
    } catch (e) {
      setError((e as Error).message || 'Could not save this area.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="xs" rounded="pill" flexShrink={0} variant="outline" bg="surface" borderColor="line" onClick={onOpen}>
        Offline
      </Button>
      <Modal isOpen={isOpen} onClose={onClose} size="md" scrollBehavior="inside" isCentered>
        <ModalOverlay />
        <ModalContent mx={3} bg="surface">
          <ModalHeader>Use without signal</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={5}>
            <Text fontSize="sm" color="muted">
              Save the area on screen to read its restaurants, hotels and attractions without a connection. The map
              picture, photos and reviews are not saved. Saving downloads the lists of all three kinds, usually
              under 300 KB.
            </Text>
            <Button mt={3} size="sm" onClick={save} isLoading={busy} loadingText="Saving…" isDisabled={!box}>
              Save this area
            </Button>
            {error && <Text mt={2} fontSize="sm" color="red.500" role="alert">{error}</Text>}

            <Text mt={5} fontWeight={700}>Saved on this device</Text>
            {areas.length === 0 && <Text fontSize="sm" color="muted">Nothing saved yet.</Text>}
            {areas.map((a) => (
              <Flex key={a.id} mt={2} gap={3} align="center" justify="space-between" borderWidth="1px" borderColor="line" rounded="lg" p={3}>
                <Box minW={0}>
                  <Text fontWeight={600} noOfLines={1}>{a.name}</Text>
                  <Text fontSize="xs" color="muted">Saved {savedOn(a.savedAt)} · {countPlaces(a)} places</Text>
                </Box>
                <Button size="xs" variant="outline" borderColor="line" flexShrink={0} onClick={() => deleteArea(a.id)}>Delete</Button>
              </Flex>
            ))}
            <Text mt={4} fontSize="xs" color="muted">
              If you are signed in, your saved places and lists are also kept here so you can read them offline.
              Signing out removes them.
            </Text>
            <Button mt={2} size="xs" variant="ghost" onClick={deleteEverything}>Delete everything saved on this device</Button>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}
