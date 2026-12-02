import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: `Вдъхновение и стил | ${STORE_NAME}`,
  description: `Идеи за визии, модерни комбинации и вдъхновение от колекциите на ${STORE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/products/inspiration` },
  openGraph: {
    title: `Вдъхновение | ${STORE_NAME}`,
    description: `Идеи за стил и модно вдъхновение от ${STORE_NAME}.`,
    url: `${SITE_URL}/products/inspiration`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – Вдъхновение` }],
  },
};

export default function InspirationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `Вдъхновение – ${STORE_NAME}`, url: `${SITE_URL}/products/inspiration` },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'Вдъхновение', item: `${SITE_URL}/products/inspiration` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
