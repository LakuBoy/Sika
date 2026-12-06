// Server only: the wording of one language, with English filling any gap. Pages get it from getStaticProps
// or getServerSideProps, so only the visitor's language is sent.
import type { GetStaticProps } from 'next';
import { asLocale, type Locale, type Messages } from '.';
import { en } from './messages/en';

async function own(locale: Locale): Promise<Messages> {
  switch (locale) {
    case 'sw': return (await import('./messages/sw')).sw;
    case 'lg': return (await import('./messages/lg')).lg;
    case 'ar': return (await import('./messages/ar')).ar;
    default: return {};
  }
}

export async function loadMessages(locale: string | undefined): Promise<Messages> {
  const l = asLocale(locale);
  return { ...en, ...(await own(l)) };
}

// For pages with nothing else to load.
export const messagesOnly: GetStaticProps<{ messages: Messages }> = async ({ locale }) => ({
  props: { messages: await loadMessages(locale) },
});
