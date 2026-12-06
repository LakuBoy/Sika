import { Button, Menu, MenuButton, MenuItem, MenuList, Portal } from '@chakra-ui/react';
import { REPORT_REASONS } from '../lib/community';
import type { MessageKey } from '../lib/i18n';
import { useT } from '../lib/i18n/react';

export default function ReportMenu({ label, onReport }: { label: string; onReport: (reason: string) => void }) {
  const t = useT();
  return (
    <Menu placement="bottom-end">
      <MenuButton as={Button} size="xs" variant="ghost" color="muted" aria-label={label}>{t('report.button')}</MenuButton>
      <Portal>
        <MenuList zIndex={1500} bg="surface" borderColor="line" fontSize="sm">
          {REPORT_REASONS.map((r) => (
            <MenuItem
              key={r.id} onClick={() => onReport(r.id)} bg="surface"
              _hover={{ bg: 'subtle' }} _focus={{ bg: 'subtle' }}
            >
              {t(`reason.${r.id}` as MessageKey)}
            </MenuItem>
          ))}
        </MenuList>
      </Portal>
    </Menu>
  );
}
