import type { Metadata } from 'next';
import { createServerClient } from '@/lib/supabase';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

async function getCollection(slug: string) {
  try {
    const supabase = createServerClient();
    const { data } = await supabase
      .from('collections')
      .select('name, description, imageurl, slug')
      .eq('slug', slug)
      .single();
    return data;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = await getCollection(slug);
  const name = col?.name || decodeURIComponent(slug);
  const description =
    col?.description?.slice(0, 160) ||
    `Разгледайте колекция ${name} от ${STORE_NAME} – стилни дрехи и аксесоари с експресна доставка.`;
  const canonical = `${SITE_URL}/collections/${slug}`;
  const ogImage = col?.imageurl || `${SITE_URL}/ds-fashion-logo.svg`;

  return {
    title: `${name} | Колекции | ${STORE_NAME}`,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${name} | ${STORE_NAME}`,
      description,
      url: canonical,
      siteName: STORE_NAME,
      locale: 'bg_BG',
      type: 'website',
      images: [{ url: ogImage, alt: name }],
    },
  };
}

export default async function CollectionSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const col = await getCollection(slug);
  const name = col?.name || decodeURIComponent(slug);
  const canonical = `${SITE_URL}/collections/${slug}`;

  return (
    <>
      <StructuredData
        data={[
          { '@type': 'CollectionPage', name, url: canonical },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'Колекции', item: `${SITE_URL}/collections` },
              { '@type': 'ListItem', position: 3, name, item: canonical },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
