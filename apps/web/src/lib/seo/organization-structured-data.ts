import { COMPANY, COMPANY_ORGANIZATION_SAME_AS } from "@/config/company";
import type { Locale } from "@/config/i18n";
import { SITE_LOGO_URL, SITE_URL } from "@/lib/site-metadata";

const PHONE_DISPLAY_BY_LOCALE: Record<Locale, string> = {
  de: COMPANY.contact.phoneDisplayDe,
  en: COMPANY.contact.phoneDisplayEn,
};

export function createOrganizationStructuredData(locale: Locale) {
  return {
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}#organization`,
    name: COMPANY.brandName,
    url: SITE_URL,
    logo: SITE_LOGO_URL,
    image: SITE_LOGO_URL,
    address: {
      "@type": "PostalAddress",
      streetAddress: COMPANY.address.street,
      postalCode: COMPANY.address.postalCode,
      addressLocality: COMPANY.address.city,
      addressCountry: COMPANY.address.countryCode,
    },
    email: COMPANY.contact.email,
    telephone: PHONE_DISPLAY_BY_LOCALE[locale],
    sameAs: COMPANY_ORGANIZATION_SAME_AS,
  };
}
