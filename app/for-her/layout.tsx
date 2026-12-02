import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'Дамска мода – дрехи, обувки и аксесоари за жени',
  description:
    `Открийте дамската колекция на ${STORE_NAME} – луксозни дрехи, обувки и аксесоари за жени. Бърза доставка в България.`,
  keywords: ['дамска мода', 'дрехи за жени', 'обувки за жени', 'дамски аксесоари', 'луксозна дамска мода'],
  alternates: { canonical: `${SITE_URL}/for-her` },
  openGraph: {
    title: `Дамска мода | ${STORE_NAME}`,
    description: `Луксозни дрехи, обувки и аксесоари за жени от ${STORE_NAME}.`,
    url: `${SITE_URL}/for-her`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – дамска мода` }],
  },
};

export default function ForHerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `Дамска мода – ${STORE_NAME}`, url: `${SITE_URL}/for-her` },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'За Нея', item: `${SITE_URL}/for-her` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
