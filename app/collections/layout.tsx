import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: `Колекции | ${STORE_NAME}`,
  description: `Разгледайте сезонните и специални модни колекции на ${STORE_NAME}. Експресна доставка и доставка до офис на Еконт.`,
  alternates: { canonical: `${SITE_URL}/collections` },
  openGraph: {
    title: `Колекции | ${STORE_NAME}`,
    description: `Разгледайте сезонните и специални модни колекции на ${STORE_NAME}.`,
    url: `${SITE_URL}/collections`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – Колекции` }],
  },
};

export default function CollectionsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          {
            '@type': 'CollectionPage',
            name: `Колекции – ${STORE_NAME}`,
            url: `${SITE_URL}/collections`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'Колекции', item: `${SITE_URL}/collections` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
