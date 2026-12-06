import { Link, Text, type TextProps } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useT } from '../lib/i18n/react';

export default function PrivacyLink(props: TextProps) {
  const t = useT();
  return (
    <Text fontSize="xs" color="muted" {...props}>
      <Link as={NextLink} href="/privacy" textDecoration="underline">{t('common.privacy')}</Link>
    </Text>
  );
}
