import type { Metadata } from 'next';
import { createServerClient } from '@/lib/supabase';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';
import ProductPageClient from './ProductPageClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

async function getProductSeoData(id: string) {
  try {
    const supabase = createServerClient();
    const { data: product, error } = await supabase
      .from('products')
      .select(`
        productid,
        name,
        subtitle,
        description,
        sku,
        images:product_images(imageurl, isprimary),
        variants:product_variants(price, quantity, trackquantity, isvisible)
      `)
      .eq('productid', id)
      .eq('isdeleted', false)
      .single();

    if (error || !product) return null;
    return product;
  } catch {
    return null;
  }
}

function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductSeoData(id);

  if (!product) {
    return {
      title: `Продукт | ${STORE_NAME}`,
      description: `Открийте най-новите модни предложения в ${STORE_NAME}.`,
      robots: { index: false, follow: true },
    };
  }

  const fullName = product.name?.trim() || 'Продукт';
  const title = `${fullName} | ${STORE_NAME}`;
  const cleanDesc = product.description ? stripHtml(product.description) : '';
  const description = cleanDesc
    ? cleanDesc.slice(0, 160)
    : `${fullName} – поръчайте онлайн от ${STORE_NAME} с експресна доставка или до офис на Еконт и сигурно плащане.`;

  const images = Array.isArray(product.images) ? product.images : [];
  const primaryImg = images.find((img: { isprimary?: boolean; imageurl?: string }) => img.isprimary)?.imageurl;
  const firstImg = images[0]?.imageurl;
  const rawImageUrl = primaryImg || firstImg || '/logo-no-bg.png';

  const absoluteImageUrl = rawImageUrl.startsWith('http')
    ? rawImageUrl
    : `${SITE_URL}${rawImageUrl.startsWith('/') ? '' : '/'}${rawImageUrl}`;

  const productUrl = `${SITE_URL}/products/${id}`;

  const visibleVariants = (Array.isArray(product.variants) ? product.variants : []).filter(
    (v: { isvisible?: boolean | null; price?: number | null }) => v.isvisible !== false && Number(v.price) > 0
  );
  const minPrice = visibleVariants.length > 0
    ? Math.min(...visibleVariants.map((v: { price: number }) => Number(v.price)))
    : null;

  return {
    title,
    description,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      title,
      description,
      url: productUrl,
      siteName: STORE_NAME,
      locale: 'bg_BG',
      type: 'website',
      images: [
        {
          url: absoluteImageUrl,
          width: 1200,
          height: 630,
          alt: fullName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteImageUrl],
    },
    other: {
      'og:image:secure_url': absoluteImageUrl,
      ...(minPrice != null
        ? { 'product:price:amount': minPrice.toFixed(2), 'product:price:currency': 'EUR' }
        : {}),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProductSeoData(id);

  let structuredData: Array<Record<string, unknown>> | null = null;

  if (product) {
    const fullName = product.name?.trim() || 'Продукт';
    const cleanDesc = product.description ? stripHtml(product.description).slice(0, 300) : fullName;
    const productUrl = `${SITE_URL}/products/${id}`;
    const images = (Array.isArray(product.images) ? product.images : [])
      .map((img: { imageurl?: string }) => img.imageurl)
      .filter((u): u is string => Boolean(u));

    const visibleVariants = (Array.isArray(product.variants) ? product.variants : []).filter(
      (v: { isvisible?: boolean | null }) => v.isvisible !== false
    );
    const prices = visibleVariants
      .map((v: { price?: number | null }) => Number(v.price))
      .filter((p: number) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : undefined;
    const inStock = visibleVariants.some(
      (v: { trackquantity?: boolean | null; quantity?: number | null }) =>
        v.trackquantity === false || (Number(v.quantity) || 0) > 0
    );

    structuredData = [
      {
        '@type': 'Product',
        name: fullName,
        description: cleanDesc,
        sku: product.sku || id,
        image: images.length > 0 ? images : [`${SITE_URL}/logo-no-bg.png`],
        url: productUrl,
        brand: {
          '@type': 'Brand',
          name: STORE_NAME,
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'EUR',
          ...(minPrice != null ? { price: minPrice.toFixed(2) } : {}),
          availability: inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: {
            '@type': 'Organization',
            name: STORE_NAME,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Продукти', item: `${SITE_URL}/products` },
          { '@type': 'ListItem', position: 3, name: fullName, item: productUrl },
        ],
      },
    ];
  }

  return (
    <>
      {structuredData && <StructuredData data={structuredData} />}
      <ProductPageClient id={id} />
    </>
  );
}
