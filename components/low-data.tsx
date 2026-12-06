import { Alert, AlertDescription, AlertIcon, Box, Button, Flex, Text } from '@chakra-ui/react';
import { useEffect } from 'react';
import { useT } from '../lib/i18n/react';
import { setLowData, useLowData } from '../lib/low-data';

// Turns animations off for the whole page (see styles/globals.css).
export function LowDataStyle() {
  const { low } = useLowData();
  useEffect(() => { document.documentElement.classList.toggle('low-data', !!low); }, [low]);
  return null;
}

export function LowDataToggle() {
  const t = useT();
  const { low } = useLowData();
  return (
    <Button
      size="xs" rounded="pill" flexShrink={0} aria-pressed={!!low} onClick={() => setLowData(!low)}
      variant={low ? 'solid' : 'outline'} bg={low ? undefined : 'surface'} borderColor="line"
    >
      {t('low.button')}
    </Button>
  );
}

// Said once the mode is on, with the way to get the map.
export function LowDataNotice({ onShowMap, onLocate }: { onShowMap?: () => void; onLocate?: () => void }) {
  const t = useT();
  const { low, auto } = useLowData();
  // With the map showing, the pressed "Low data" button says enough, unless the visitor did not choose it.
  if (!low || (!onShowMap && !auto)) return null;
  return (
    <Alert status="info" fontSize="sm" py={2} mx={3} mb={2} rounded="lg" width="auto" flexShrink={0}>
      <AlertIcon />
      <AlertDescription flex={1}>
        {auto ? t('low.autoOn') : t('low.on')}
        <Flex gap={2} mt={1} wrap="wrap">
          {onShowMap && <Button size="xs" onClick={onShowMap}>{t('low.showMap')}</Button>}
          {onLocate && <Button size="xs" variant="outline" borderColor="line" onClick={onLocate}>{t('low.useLocation')}</Button>}
          <Button size="xs" variant="outline" borderColor="line" onClick={() => setLowData(false)}>{t('low.turnOff')}</Button>
        </Flex>
      </AlertDescription>
    </Alert>
  );
}

// Stands where the map would be.
export function NoMap({ onShowMap }: { onShowMap: () => void }) {
  const t = useT();
  return (
    <Flex height="full" width="full" direction="column" align="center" justify="center" gap={3} p={4} bg="subtle">
      <Box textAlign="center">
        <Text fontWeight={700}>{t('low.noMapTitle')}</Text>
        <Text fontSize="sm" color="muted">{t('low.noMapBody')}</Text>
      </Box>
      <Button size="sm" onClick={onShowMap}>{t('low.showMap')}</Button>
    </Flex>
  );
}
