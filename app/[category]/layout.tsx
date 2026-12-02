import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

const CATEGORY_LABELS: Record<string, string> = {
  clothes: 'Дрехи',
  shoes: 'Обувки',
  accessories: 'Аксесоари',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const label = CATEGORY_LABELS[category.toLowerCase()] || decodeURIComponent(category);
  const canonical = `${SITE_URL}/${category}`;
  const description = `Разгледайте категория ${label} в ${STORE_NAME} – експресна доставка до адрес или офис на Еконт.`;

  return {
    title: `${label} | ${STORE_NAME}`,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${label} | ${STORE_NAME}`,
      description,
      url: canonical,
      siteName: STORE_NAME,
      locale: 'bg_BG',
      type: 'website',
      images: [{ url: `${SITE_URL}/ds-fashion-logo.svg`, alt: `${STORE_NAME} – ${label}` }],
    },
  };
}

export default async function CategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const label = CATEGORY_LABELS[category.toLowerCase()] || decodeURIComponent(category);
  const canonical = `${SITE_URL}/${category}`;

  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name: `${label} – ${STORE_NAME}`, url: canonical },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: label, item: canonical },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
