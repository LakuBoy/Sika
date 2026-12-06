import { IconButton, useColorMode, type IconButtonProps } from '@chakra-ui/react';
import { BiMoon, BiSun } from 'react-icons/bi';
import { useT } from '../lib/i18n/react';

export default function ColorModeToggle(props: Omit<IconButtonProps, 'aria-label'>) {
  const t = useT();
  const { colorMode, toggleColorMode } = useColorMode();
  const dark = colorMode === 'dark';
  return (
    <IconButton
      aria-label={dark ? t('colorMode.toLight') : t('colorMode.toDark')}
      icon={dark ? <BiSun size={20} /> : <BiMoon size={20} />}
      onClick={toggleColorMode} variant="ghost" rounded="full" {...props}
    />
  );
}
