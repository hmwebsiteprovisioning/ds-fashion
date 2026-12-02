import type { Metadata } from 'next';
import { STORE_NAME } from '@/lib/branding';
import StructuredData from '@/components/StructuredData';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ds-fashion.eu').replace(/\/$/, '');

export const metadata: Metadata = {
  title: `За нас – ${STORE_NAME}`,
  description:
    `Научете повече за ${STORE_NAME} – вашият онлайн магазин за дамска и мъжка мода. Доставка с Еконт, начини на плащане, връщане до 14 дни и често задавани въпроси.`,
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: `За нас | ${STORE_NAME}`,
    description: `Научете повече за ${STORE_NAME} – дамска и мъжка мода с експресна доставка и доставка до офис на Еконт.`,
    url: `${SITE_URL}/about`,
    siteName: STORE_NAME,
    locale: 'bg_BG',
    type: 'website',
  },
};

const FAQ_SCHEMA = {
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: `Какви са начините и сроковете за доставка от ${STORE_NAME}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `${STORE_NAME} предлага две опции за доставка в България: Експресна доставка до адрес (1 работен ден) и доставка до Офис на Еконт (1–2 работни дни). Поръчките над 100 лв. са с безплатна доставка.`,
      },
    },
    {
      '@type': 'Question',
      name: `Какви методи на плащане приема ${STORE_NAME}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Всички поръчки в ${STORE_NAME} се заплащат сигурно онлайн с банкова карта (Visa, Mastercard, Maestro през myPOS) или по банков път.`,
      },
    },
    {
      '@type': 'Question',
      name: `Какъв е срокът за връщане или замяна на продукт?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Можете да върнете или замените закупен артикул в срок до 14 календарни дни от датата на получаване, при условие че продуктът е в запазен търговски вид с оригинални етикети.`,
      },
    },
  ],
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StructuredData
        data={[
          FAQ_SCHEMA,
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Начало', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: 'За нас', item: `${SITE_URL}/about` },
            ],
          },
        ]}
      />
      {children}
    </>
  );
}
