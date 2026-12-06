import { useRouter } from 'next/router';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { asLocale, formatDate, translateError, translator, type Locale, type Messages, type Translate } from '.';

interface Value { locale: Locale; messages: Messages; t: Translate }

const Context = createContext<Value>({ locale: 'en', messages: {}, t: translator({}, 'en') });

export function I18nProvider({ messages, children }: { messages?: Messages; children: ReactNode }) {
  const locale = asLocale(useRouter().locale);
  const value = useMemo(() => ({ locale, messages: messages ?? {}, t: translator(messages ?? {}, locale) }), [locale, messages]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useT = () => useContext(Context).t;
export const useLocale = () => useContext(Context).locale;

// Helpers that depend on the language.
export function useI18n() {
  const { locale, messages, t } = useContext(Context);
  return useMemo(() => ({
    locale, t,
    error: (text: string) => translateError(messages, text),
    date: (iso: string) => formatDate(locale, iso, t('common.earlierDay')),
  }), [locale, messages, t]);
}
