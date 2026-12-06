import { Button, IconButton, Menu, MenuButton, MenuItem, MenuList, Portal, type ButtonProps } from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { BiWorld } from 'react-icons/bi';
import { LANGUAGE_NAMES, asLocale, offeredLocales } from '../lib/i18n';
import { useT } from '../lib/i18n/react';

// Switches the language of the page the visitor is on. Hidden when only one language is offered.
// `compact` shows only the globe, for the narrow phone header.
export default function LanguageMenu({ compact, ...props }: ButtonProps & { compact?: boolean }) {
  const router = useRouter();
  const t = useT();
  const current = asLocale(router.locale);
  const offered = offeredLocales();
  // A language opened by its address stays in the list, so the visitor can see which one they are in.
  const list = offered.includes(current) ? offered : [...offered, current];
  if (list.length < 2) return null;
  return (
    <Menu placement="bottom-end">
      {compact ? (
        <MenuButton
          as={IconButton} size="sm" variant="ghost" rounded="full" flexShrink={0} icon={<BiWorld size={20} />}
          aria-label={`${t('language.label')}: ${LANGUAGE_NAMES[current]}`} {...props}
        />
      ) : (
        <MenuButton
          as={Button} size="sm" variant="ghost" leftIcon={<BiWorld size={18} />} flexShrink={0}
          aria-label={t('language.label')} {...props}
        >
          {LANGUAGE_NAMES[current]}
        </MenuButton>
      )}
      <Portal>
        <MenuList zIndex={1500} bg="surface" borderColor="line">
          {list.map((l) => (
            <MenuItem
              key={l} bg="surface" _hover={{ bg: 'subtle' }} _focus={{ bg: 'subtle' }} fontWeight={l === current ? 700 : 400}
              lang={l} onClick={() => router.push(router.asPath, undefined, { locale: l })}
            >
              {LANGUAGE_NAMES[l]}
            </MenuItem>
          ))}
        </MenuList>
      </Portal>
    </Menu>
  );
}
