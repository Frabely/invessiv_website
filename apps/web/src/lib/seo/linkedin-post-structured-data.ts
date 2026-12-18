import type { Locale } from "@/config/i18n";
import { getLinkedInPostMetaContent } from "@/i18n/dictionaries/linkedin-post/meta";
import { createOrganizationStructuredData } from "@/lib/seo/organization-structured-data";
import { SITE_URL } from "@/lib/site-metadata";

export function createLinkedInPostStructuredData(locale: Locale) {
  const organization = createOrganizationStructuredData(locale);
  const organizationId = organization["@id"];
  const pageUrl = `${SITE_URL}/${locale}/services/linkedin-post`;
  const servicesUrl = `${SITE_URL}/${locale}#services`;
  const applicationId = `${pageUrl}#application`;
  const breadcrumbId = `${pageUrl}#breadcrumb`;
  const meta = getLinkedInPostMetaContent(locale);
  const { structuredData } = meta;

  return {
    "@context": "https://schema.org",
    "@graph": [
      { ...organization },
      {
        "@type": "SoftwareApplication",
        "@id": applicationId,
        name: structuredData.applicationName,
        applicationCategory: structuredData.applicationCategory,
        operatingSystem: structuredData.operatingSystem,
        url: pageUrl,
        description: meta.description,
        provider: {
          "@id": organizationId,
        },
        featureList: structuredData.featureList,
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: structuredData.breadcrumbs.home,
            item: `${SITE_URL}/${locale}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: structuredData.breadcrumbs.services,
            item: servicesUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: structuredData.breadcrumbs.service,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}
