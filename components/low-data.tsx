import { Alert, AlertDescription, AlertIcon, Box, Button, Flex, Text } from '@chakra-ui/react';
import { useEffect } from 'react';
import { setLowData, useLowData } from '../lib/low-data';

// Turns animations off for the whole page (see styles/globals.css).
export function LowDataStyle() {
  const { low } = useLowData();
  useEffect(() => { document.documentElement.classList.toggle('low-data', !!low); }, [low]);
  return null;
}

export function LowDataToggle() {
  const { low } = useLowData();
  return (
    <Button
      size="xs" rounded="pill" flexShrink={0} aria-pressed={!!low} onClick={() => setLowData(!low)}
      variant={low ? 'solid' : 'outline'} bg={low ? undefined : 'surface'} borderColor="line"
    >
      Low data
    </Button>
  );
}

// Said once the mode is on, with the way to get the map.
export function LowDataNotice({ onShowMap, onLocate }: { onShowMap?: () => void; onLocate?: () => void }) {
  const { low, auto } = useLowData();
  // With the map showing, the pressed "Low data" button says enough, unless the visitor did not choose it.
  if (!low || (!onShowMap && !auto)) return null;
  return (
    <Alert status="info" fontSize="sm" py={2} mx={3} mb={2} rounded="lg" width="auto" flexShrink={0}>
      <AlertIcon />
      <AlertDescription flex={1}>
        {auto ? 'Low data is on because your browser is saving data.' : 'Low data is on.'}
        <Flex gap={2} mt={1} wrap="wrap">
          {onShowMap && <Button size="xs" onClick={onShowMap}>Show map</Button>}
          {onLocate && <Button size="xs" variant="outline" borderColor="line" onClick={onLocate}>Use my location</Button>}
          <Button size="xs" variant="outline" borderColor="line" onClick={() => setLowData(false)}>Turn off</Button>
        </Flex>
      </AlertDescription>
    </Alert>
  );
}

// Stands where the map would be.
export function NoMap({ onShowMap }: { onShowMap: () => void }) {
  return (
    <Flex height="full" width="full" direction="column" align="center" justify="center" gap={3} p={4} bg="subtle">
      <Box textAlign="center">
        <Text fontWeight={700}>Map not downloaded</Text>
        <Text fontSize="sm" color="muted">Low data is on. The map uses mobile data.</Text>
      </Box>
      <Button size="sm" onClick={onShowMap}>Show map</Button>
    </Flex>
  );
}
