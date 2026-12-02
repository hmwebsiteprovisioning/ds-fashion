'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import PublicPageLayout from '@/components/PublicPageLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { translations } from '@/lib/translations';
import { Target, Users, Award, Heart } from 'lucide-react';

export default function AboutPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const { language } = useLanguage();
  const { theme } = useTheme();
  const { settings, isLoading: settingsLoading } = useStoreSettings();
  const t = translations[language];

  useEffect(() => {
    const pageTitle = t.aboutUs || (language === 'bg' ? 'За нас' : 'About Us');
    const storeName = settings?.storename || '';
    document.title = storeName ? `${pageTitle} - ${storeName}` : pageTitle;
  }, [language, t, settings?.storename]);

  useEffect(() => {
    const adminState = localStorage.getItem('isAdmin');
    if (adminState === 'true') {
      setIsAdmin(true);
    }
  }, []);

  // Show loading screen while StoreSettings is loading (prevents showing backup content)
  if (settingsLoading) {
    return <LoadingScreen />;
  }

  const handleSetIsAdmin = (value: boolean) => {
    setIsAdmin(value);
    localStorage.setItem('isAdmin', value.toString());
  };

  const isGradientTheme = theme.id === 'gradient';

  return (
    <PublicPageLayout isAdmin={isAdmin} setIsAdmin={handleSetIsAdmin}>
      <div
        className="flex-1 transition-colors duration-300"
        style={{
          background: isGradientTheme ? theme.colors.background : theme.colors.background
        }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-12 sm:py-16 lg:py-24">
          <div className="text-center mb-12 sm:mb-16">
            <h1
              className="font-serif-display text-4xl sm:text-5xl lg:text-6xl mb-4 sm:mb-6 transition-colors duration-300 text-balance"
              style={{ color: theme.colors.text }}
            >
              {t.aboutUs || 'About Us'}
            </h1>
          </div>

          {/* About Us Content Section - Photo and Text */}
          {(settings?.aboutusphoto || settings?.aboutustext) && (
            <section className="mb-12 sm:mb-16">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
                {/* Text Content - Left on desktop, below on mobile */}
                {settings?.aboutustext && (
                  <div 
                    className="order-2 md:order-1 prose prose-lg max-w-none transition-colors duration-300"
                    style={{ 
                      color: theme.colors.text,
                    }}
                    dangerouslySetInnerHTML={{ __html: settings.aboutustext }}
                  />
                )}

                {/* Photo - Right on desktop, top on mobile */}
                {settings?.aboutusphoto && (
                  <div className="order-1 md:order-2">
                    <div className="relative w-full aspect-square rounded-lg overflow-hidden">
                      <Image
                        src={settings.aboutusphoto}
                        alt="About Us"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Default Content - Only show if no custom content */}
          {!settings?.aboutustext && (
            <>
              <div className="text-center mb-12 sm:mb-16">
                <p 
                  className="text-lg sm:text-xl transition-colors duration-300"
                  style={{ color: theme.colors.textSecondary }}
                >
                  {t.ourMission || 'Our Mission'}
                </p>
              </div>

          {/* Mission Section */}
          <section className="mb-12 sm:mb-16">
            <div 
              className="p-6 sm:p-8 lg:p-10 rounded-lg mb-8 transition-colors duration-300"
              style={{
                backgroundColor: theme.colors.cardBg,
                border: `1px solid ${theme.colors.border}`
              }}
            >
              <div className="flex items-start gap-4 mb-4">
                <Target 
                  size={32} 
                  style={{ color: theme.colors.primary }}
                  className="flex-shrink-0 mt-1"
                />
                <div>
                  <h2 
                    className="text-2xl sm:text-3xl font-semibold mb-4 transition-colors duration-300"
                    style={{ color: theme.colors.text }}
                  >
                    {t.ourMission || 'Our Mission'}
                  </h2>
                  <p 
                    className="text-base sm:text-lg leading-relaxed transition-colors duration-300"
                    style={{ color: theme.colors.textSecondary }}
                  >
                    {t.missionDescription || 'Our mission is to provide high-quality fashion products that help our customers express their unique style and personality. We are committed to offering exceptional value, outstanding customer service, and a seamless shopping experience.'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Values Section */}
          <section className="mb-12 sm:mb-16">
            <h2 
              className="text-2xl sm:text-3xl font-semibold mb-8 text-center transition-colors duration-300"
              style={{ color: theme.colors.text }}
            >
              {t.ourValues || 'Our Values'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              <div 
                className="p-6 sm:p-8 rounded-lg transition-all duration-300"
                style={{
                  backgroundColor: theme.colors.cardBg,
                  border: `1px solid ${theme.colors.border}`
                }}
              >
                <Users 
                  size={40} 
                  className="mb-4"
                  style={{ color: theme.colors.primary }}
                />
                <h3 
                  className="text-xl font-semibold mb-3 transition-colors duration-300"
                  style={{ color: theme.colors.text }}
                >
                  {t.customerFocus || 'Customer Focus'}
                </h3>
                <p 
                  className="text-sm sm:text-base transition-colors duration-300"
                  style={{ color: theme.colors.textSecondary }}
                >
                  {t.customerFocusDesc || 'We put our customers at the heart of everything we do, ensuring their needs and satisfaction are our top priority.'}
                </p>
              </div>

              <div 
                className="p-6 sm:p-8 rounded-lg transition-all duration-300"
                style={{
                  backgroundColor: theme.colors.cardBg,
                  border: `1px solid ${theme.colors.border}`
                }}
              >
                <Award 
                  size={40} 
                  className="mb-4"
                  style={{ color: theme.colors.primary }}
                />
                <h3 
                  className="text-xl font-semibold mb-3 transition-colors duration-300"
                  style={{ color: theme.colors.text }}
                >
                  {t.qualityExcellence || 'Quality & Excellence'}
                </h3>
                <p 
                  className="text-sm sm:text-base transition-colors duration-300"
                  style={{ color: theme.colors.textSecondary }}
                >
                  {t.qualityExcellenceDesc || 'We are dedicated to maintaining the highest standards of quality in all our products and services.'}
                </p>
              </div>

              <div 
                className="p-6 sm:p-8 rounded-lg transition-all duration-300"
                style={{
                  backgroundColor: theme.colors.cardBg,
                  border: `1px solid ${theme.colors.border}`
                }}
              >
                <Heart 
                  size={40} 
                  className="mb-4"
                  style={{ color: theme.colors.primary }}
                />
                <h3 
                  className="text-xl font-semibold mb-3 transition-colors duration-300"
                  style={{ color: theme.colors.text }}
                >
                  {t.integrity || 'Integrity'}
                </h3>
                <p 
                  className="text-sm sm:text-base transition-colors duration-300"
                  style={{ color: theme.colors.textSecondary }}
                >
                  {t.integrityDesc || 'We conduct our business with honesty, transparency, and ethical practices in all our interactions.'}
                </p>
              </div>

              <div 
                className="p-6 sm:p-8 rounded-lg transition-all duration-300"
                style={{
                  backgroundColor: theme.colors.cardBg,
                  border: `1px solid ${theme.colors.border}`
                }}
              >
                <Target 
                  size={40} 
                  className="mb-4"
                  style={{ color: theme.colors.primary }}
                />
                <h3 
                  className="text-xl font-semibold mb-3 transition-colors duration-300"
                  style={{ color: theme.colors.text }}
                >
                  {t.innovation || 'Innovation'}
                </h3>
                <p 
                  className="text-sm sm:text-base transition-colors duration-300"
                  style={{ color: theme.colors.textSecondary }}
                >
                  {t.innovationDesc || 'We continuously strive to improve and innovate, bringing you the latest trends and best shopping experience.'}
                </p>
              </div>
            </div>
          </section>

          {/* Contact Section */}
          <section 
            className="p-6 sm:p-8 lg:p-10 rounded-lg text-center transition-colors duration-300"
            style={{
              backgroundColor: theme.colors.cardBg,
              border: `1px solid ${theme.colors.border}`
            }}
          >
            <h2 
              className="text-2xl sm:text-3xl font-semibold mb-4 transition-colors duration-300"
              style={{ color: theme.colors.text }}
            >
              {t.getInTouch || 'Get in Touch'}
            </h2>
            <p 
              className="text-base sm:text-lg mb-6 transition-colors duration-300"
              style={{ color: theme.colors.textSecondary }}
            >
              {t.getInTouchDesc || 'We would love to hear from you. If you have any questions or feedback, please don\'t hesitate to contact us.'}
            </p>
            <p 
              className="text-sm sm:text-base transition-colors duration-300"
              style={{ color: theme.colors.textSecondary }}
            >
              {t.contact || 'Contact'}
            </p>
          </section>
            </>
          )}

          {/* AEO / GEO Question-Led FAQ & Structured Delivery/Payment Summary */}
          <section className="mt-12 sm:mt-16 space-y-8" aria-labelledby="faq-heading">
            <div className="text-center">
              <h2
                id="faq-heading"
                className="font-serif-display text-2xl sm:text-3xl mb-3 text-balance"
                style={{ color: theme.colors.text }}
              >
                {language === 'bg' ? 'Често задавани въпроси' : 'Frequently Asked Questions'}
              </h2>
              <p className="text-sm sm:text-base max-w-2xl mx-auto text-pretty" style={{ color: theme.colors.textSecondary }}>
                {language === 'bg'
                  ? 'Ясна и актуална информация за начините на доставка, плащане и условията за връщане.'
                  : 'Clear details on delivery methods, payment options, and our 14-day return policy.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article
                className="p-6 rounded-lg border"
                style={{ backgroundColor: theme.colors.cardBg, borderColor: theme.colors.border }}
              >
                <h3 className="text-base font-semibold mb-2 text-balance" style={{ color: theme.colors.text }}>
                  {language === 'bg' ? 'Какви са начините и сроковете за доставка?' : 'What are the delivery methods and timeframes?'}
                </h3>
                <p className="text-sm leading-relaxed text-pretty" style={{ color: theme.colors.textSecondary }}>
                  {language === 'bg'
                    ? 'Предлагаме Експресна доставка до адрес за 1 работен ден и доставка до Офис на Еконт за 1–2 работни дни на територията на България. Поръчките над 100 лв. са с безплатна доставка.'
                    : 'We offer Express Delivery to your address in 1 business day and Econt Office pickup in 1–2 business days across Bulgaria. Orders over 100 BGN qualify for free shipping.'}
                </p>
              </article>

              <article
                className="p-6 rounded-lg border"
                style={{ backgroundColor: theme.colors.cardBg, borderColor: theme.colors.border }}
              >
                <h3 className="text-base font-semibold mb-2 text-balance" style={{ color: theme.colors.text }}>
                  {language === 'bg' ? 'Как мога да платя поръчката си?' : 'Which payment methods are accepted?'}
                </h3>
                <p className="text-sm leading-relaxed text-pretty" style={{ color: theme.colors.textSecondary }}>
                  {language === 'bg'
                    ? 'Всички поръчки се заплащат сигурно онлайн с дебитна или кредитна карта (Visa, Mastercard, Maestro през myPOS) или чрез банков превод по сметка на магазина.'
                    : 'All orders are paid securely online by debit or credit card (Visa, Mastercard, Maestro via myPOS) or by bank transfer.'}
                </p>
              </article>

              <article
                className="p-6 rounded-lg border"
                style={{ backgroundColor: theme.colors.cardBg, borderColor: theme.colors.border }}
              >
                <h3 className="text-base font-semibold mb-2 text-balance" style={{ color: theme.colors.text }}>
                  {language === 'bg' ? 'Какъв е срокът за връщане или замяна?' : 'What is the return and exchange policy?'}
                </h3>
                <p className="text-sm leading-relaxed text-pretty" style={{ color: theme.colors.textSecondary }}>
                  {language === 'bg'
                    ? 'Можете да върнете или замените всеки артикул в срок до 14 календарни дни от получаването, стига продуктът да е в запазен търговски вид с оригиналните си етикети.'
                    : 'You can return or exchange any item within 14 calendar days of delivery, provided it is unworn and in its original condition with tags attached.'}
                </p>
              </article>
            </div>

            <div
              className="rounded-lg border overflow-hidden"
              style={{ backgroundColor: theme.colors.cardBg, borderColor: theme.colors.border }}
            >
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                    <th className="px-5 py-3 font-medium" style={{ color: theme.colors.text }}>
                      {language === 'bg' ? 'Метод на доставка' : 'Delivery Option'}
                    </th>
                    <th className="px-5 py-3 font-medium" style={{ color: theme.colors.text }}>
                      {language === 'bg' ? 'Срок' : 'Estimated Time'}
                    </th>
                    <th className="px-5 py-3 font-medium" style={{ color: theme.colors.text }}>
                      {language === 'bg' ? 'Условия' : 'Details'}
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  <tr style={{ borderBottom: `1px solid ${theme.colors.border}` }}>
                    <td className="px-5 py-3 font-medium" style={{ color: theme.colors.text }}>
                      {language === 'bg' ? 'Експресна доставка' : 'Express Delivery'}
                    </td>
                    <td className="px-5 py-3" style={{ color: theme.colors.textSecondary }}>
                      {language === 'bg' ? '1 работен ден' : '1 business day'}
                    </td>
                    <td className="px-5 py-3" style={{ color: theme.colors.textSecondary }}>
                      {language === 'bg' ? 'Доставка до посочен адрес; безплатна над 100 лв.' : 'Direct to address; free over 100 BGN'}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium" style={{ color: theme.colors.text }}>
                      {language === 'bg' ? 'Офис на Еконт' : 'Econt Office'}
                    </td>
                    <td className="px-5 py-3" style={{ color: theme.colors.textSecondary }}>
                      {language === 'bg' ? '1–2 работни дни' : '1–2 business days'}
                    </td>
                    <td className="px-5 py-3" style={{ color: theme.colors.textSecondary }}>
                      {language === 'bg' ? 'Получаване в избран офис на Еконт; безплатна над 100 лв.' : 'Pickup at chosen Econt office; free over 100 BGN'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </PublicPageLayout>
  );
}


