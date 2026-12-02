import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: 'Аксесоари – чанти, колани, шалове и още',
  description:
    `Луксозни аксесоари от ${STORE_NAME} – чанти, колани, шалове, бижута и още. Перфектното допълнение към всяка визия.`,
  keywords: ['аксесоари', 'чанти', 'колани', 'шалове', 'бижута', 'луксозни аксесоари', 'мода'],
  alternates: { canonical: `${SITE_URL}/accessories` },
  openGraph: {
    title: `Аксесоари | ${STORE_NAME}`,
    description: `Луксозни аксесоари – чанти, шалове, бижута и още от ${STORE_NAME}.`,
    url: `${SITE_URL}/accessories`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – аксесоари` }],
  },
};

export default function AccessoriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `Аксесоари – ${STORE_NAME}`, url: `${SITE_URL}/accessories` },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'Аксесоари', item: `${SITE_URL}/accessories` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
