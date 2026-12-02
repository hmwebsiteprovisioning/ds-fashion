import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: `Нови предложения | ${STORE_NAME}`,
  description: `Открийте най-новите модели дамски и мъжки дрехи, комплекти и аксесоари в ${STORE_NAME}. Експресна доставка до адрес или офис на Еконт.`,
  alternates: { canonical: `${SITE_URL}/products/new` },
  openGraph: {
    title: `Нови предложения | ${STORE_NAME}`,
    description: `Най-новите модели в онлайн магазин ${STORE_NAME}.`,
    url: `${SITE_URL}/products/new`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – Нови предложения` }],
  },
};

export default function NewProductsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `Нови предложения – ${STORE_NAME}`, url: `${SITE_URL}/products/new` },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'Ново', item: `${SITE_URL}/products/new` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
