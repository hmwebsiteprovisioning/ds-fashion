import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: `Намаления и SALE | ${STORE_NAME}`,
  description: `Специални цени и промоционални оферти на дамска и мъжка мода в ${STORE_NAME}. Ограничени количества с бърза доставка.`,
  alternates: { canonical: `${SITE_URL}/products/sale` },
  openGraph: {
    title: `Намаления и SALE | ${STORE_NAME}`,
    description: `Промоционални оферти и намаления в ${STORE_NAME}.`,
    url: `${SITE_URL}/products/sale`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
    images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – SALE` }],
  },
};

export default function SaleProductsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `SALE – ${STORE_NAME}`, url: `${SITE_URL}/products/sale` },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'SALE', item: `${SITE_URL}/products/sale` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
