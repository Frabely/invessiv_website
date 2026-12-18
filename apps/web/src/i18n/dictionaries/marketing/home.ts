import {
  CONTACT_EMAIL_SECTION_HREF,
  PRIMARY_NAVIGATION,
  SECTION_HREFS,
  type SectionId,
} from "@/config/navigation/home";
import { SITE_ROUTES } from "@/config/routes";
import type { Locale } from "@/config/i18n";
import type {
  QnaDisclosureCopy,
  QnaIntroCopy,
  QnaItemCopy,
  QnaSecondaryContactCopy,
} from "@/common/contracts/marketing/qna-copy";
import type { ReferenceTestimonialKey } from "@/common/constants/marketing/reference-testimonial-authors";
import type { ReferenceCaseStudyContent } from "@/common/contracts/marketing/reference-case-study";
import type { ReferenceCaseStudyLabels } from "@/common/contracts/marketing/reference-case-study-labels";
import { createLocalePathname } from "@/lib/navigation/locale-pathname";
import {
  CONTACT_PROJECT_SCOPE,
  type ContactProjectScope,
} from "@invessiv/common/constants/contact/contact-project-scopes";
import processDe from "./home-process.de.json";
import processEn from "./home-process.en.json";
import homeUiDe from "./home-ui.de.json";
import homeUiEn from "./home-ui.en.json";
import { getReferencesPageContent } from "./references";
import { getSiteHeaderUiContent } from "./site-header-ui";

type PrimaryServiceCardKey = "landing" | "process" | "upgrade" | "web";
type SecondaryServiceCardKey = "maintenance";
type ServiceCardKey = PrimaryServiceCardKey | SecondaryServiceCardKey;

type BaseServiceCard = {
  key: ServiceCardKey;
  iconSrc?: string;
  iconAlt?: string;
  title: string;
  fit?: string;
  isRecommended?: boolean;
};

type StandardServiceCardBase = BaseServiceCard & {
  description?: string;
  highlight: string;
  pricingHint: string;
  delivery: string;
  deliveryLabel?: string;
  included: string[];
  details?: string[];
};

type PrimaryServiceCard = StandardServiceCardBase & {
  key: PrimaryServiceCardKey;
};

type SecondaryServiceCard = StandardServiceCardBase & {
  key: SecondaryServiceCardKey;
  description: string;
};

export type ServiceCardCopy = PrimaryServiceCard | SecondaryServiceCard;

export type ProcessStepCopy = {
  step: string;
  title: string;
  effort: string;
  result: string;
};

export type ProcessCtaCopy = {
  label: string;
  href: string;
};

export type ContactPortraitCopy = {
  imageAlt: string;
};

export type ContactFormCopy = {
  nameLabel: string;
  emailLabel: string;
  projectScopeLabel: string;
  projectScopeOptions: Record<ContactProjectScope, string>;
  messageLabel: string;
  messagePlaceholder: string;
  consentLabel: string;
  privacyLabel: string;
  privacySuffix: string;
  requiredHint: string;
  honeypotLabel: string;
  fieldErrorInvalidEmail: string;
  fieldErrorRequired: string;
  fieldErrorConsentRequired: string;
  submitErrorRateLimited: string;
  submitErrorGeneric: string;
  callSubmitLabel: string;
  callSubmittingLabel: string;
  callSubmitSuccess: string;
  emailQuestion: string;
  emailNote: string;
  emailSubmitLabel: string;
  emailSubmittingLabel: string;
  emailSubmitSuccess: string;
  emailSubmitErrorDelivery: string;
};

export type FooterColumnCopy = {
  title: string;
  links: Array<{
    label: string;
    href: string;
  }>;
};

type HeroSectionCopy = {
  title: string;
  description: string;
};

type ServicesSectionCopy = {
  title: string;
  serviceCards: ServiceCardCopy[];
};

// Project copy, shots and quotes come from the references dictionary, so the home only picks and orders them.
type ReferencesSectionSource = {
  kicker: string;
  linkLabel: string;
  referenceKeys: ReferenceTestimonialKey[];
  title: string;
};

type ReferencesSectionCopy = {
  kicker: string;
  labels: ReferenceCaseStudyLabels;
  linkLabel: string;
  references: ReferenceCaseStudyContent[];
  title: string;
};

type ProcessSectionCopy = {
  title: string;
  processSteps: ProcessStepCopy[];
  processCta: ProcessCtaCopy;
};

type ProcessDictionaryContent = {
  title: string;
  processSteps: ProcessStepCopy[];
  processCtaLabel: string;
};

function createProcessSectionCopy({
  processCtaLabel,
  ...content
}: ProcessDictionaryContent): ProcessSectionCopy {
  return {
    ...content,
    processCta: {
      label: processCtaLabel,
      href: SECTION_HREFS.contact,
    },
  };
}

type QnaSectionCopy = {
  title: string;
  qnaIntro: QnaIntroCopy;
  qnaAvatarAlt: string;
  qnaVisitorAlt: string;
  qnaItems: QnaItemCopy[];
  qnaDisclosure: QnaDisclosureCopy;
  qnaSecondaryContact: QnaSecondaryContactCopy;
};

type ContactSectionCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  portrait: ContactPortraitCopy;
  contactForm: ContactFormCopy;
};

type FooterSectionCopy = {
  description: string;
  navColumn: FooterColumnCopy;
};

type ContentSectionMap = {
  hero: HeroSectionCopy;
  services: ServicesSectionCopy;
  references: ReferencesSectionCopy;
  process: ProcessSectionCopy;
  faq: QnaSectionCopy;
  contact: ContactSectionCopy;
  footer: FooterSectionCopy;
};

type SourceSectionMap = Omit<ContentSectionMap, "references"> & {
  references: ReferencesSectionSource;
};

type ContentSectionId = Exclude<SectionId, "problem" | "usp">;

type LocalizedLandingSection<Id extends ContentSectionId> = {
  id: Id;
  copy: Record<Locale, SourceSectionMap[Id]>;
};

export type LandingSection = {
  [Id in ContentSectionId]: LocalizedLandingSection<Id>;
}[ContentSectionId];

export type HomeSectionContent = {
  [Id in ContentSectionId]: { id: Id } & ContentSectionMap[Id];
}[ContentSectionId];

const LOCALIZED_PAGE_HREFS: Record<Locale, Partial<Record<string, string>>> = {
  de: {
    [SITE_ROUTES.HOME]: createLocalePathname(SITE_ROUTES.HOME, "de"),
    [SITE_ROUTES.IMPRINT]: createLocalePathname(SITE_ROUTES.IMPRINT, "de"),
    [SITE_ROUTES.PRIVACY]: createLocalePathname(SITE_ROUTES.PRIVACY, "de"),
    [SITE_ROUTES.TERMS]: createLocalePathname(SITE_ROUTES.TERMS, "de"),
    [SITE_ROUTES.LANDING_PAGE_SERVICE]: createLocalePathname(
      SITE_ROUTES.LANDING_PAGE_SERVICE,
      "de",
    ),
    [SITE_ROUTES.LINKEDIN_POST_SERVICE]: createLocalePathname(
      SITE_ROUTES.LINKEDIN_POST_SERVICE,
      "de",
    ),
  },
  en: {
    [SITE_ROUTES.HOME]: createLocalePathname(SITE_ROUTES.HOME, "en"),
    [SITE_ROUTES.IMPRINT]: createLocalePathname(SITE_ROUTES.IMPRINT, "en"),
    [SITE_ROUTES.PRIVACY]: createLocalePathname(SITE_ROUTES.PRIVACY, "en"),
    [SITE_ROUTES.TERMS]: createLocalePathname(SITE_ROUTES.TERMS, "en"),
    [SITE_ROUTES.LANDING_PAGE_SERVICE]: createLocalePathname(
      SITE_ROUTES.LANDING_PAGE_SERVICE,
      "en",
    ),
    [SITE_ROUTES.LINKEDIN_POST_SERVICE]: createLocalePathname(
      SITE_ROUTES.LINKEDIN_POST_SERVICE,
      "en",
    ),
  },
};

const HOME_SECTIONS = [
  {
    id: "hero",
    copy: {
      de: {
        title: "Webseiten, die Vertrauen schaffen und dir Anfragen bringen.",
        description: homeUiDe.heroDescription,
      },
      en: {
        title: "Websites that build trust and bring you inquiries.",
        description: homeUiEn.heroDescription,
      },
    },
  },
  {
    id: "references",
    copy: {
      de: {
        kicker: "Projekte & Kundenstimmen",
        title: "Was entsteht, wenn wir zusammenarbeiten?",
        linkLabel: "Webprojekt für {client} ansehen",
        referenceKeys: ["allmacher", "kolja"],
      },
      en: {
        kicker: "Projects & client voices",
        title: "What can we create together?",
        linkLabel: "Explore the website project for {client}",
        referenceKeys: ["allmacher", "kolja"],
      },
    },
  },
  {
    id: "services",
    copy: {
      de: {
        title: "Was hast du mit deiner Webseite vor?",
        serviceCards: [
          {
            key: "landing",
            iconSrc: "/services/landing-page.svg",
            iconAlt: "Landingpage Icon",
            title: "Landingpage",
            ...homeUiDe.servicesLandingPageCard,
            isRecommended: true,
            highlight: "ein klarer Auftritt mit einem eindeutigen Ziel",
            pricingHint: "Individuelles Angebot nach Ziel und Umfang",
            delivery: "1–2 Wochen",
          },
          {
            key: "upgrade",
            iconSrc: "/services/compact-site.svg",
            iconAlt: "Kompakte Webseite Icon",
            title: "Kompakte Webseite",
            ...homeUiDe.servicesCompactWebsiteCard,
            highlight: "alle wichtigen Inhalte in einem stimmigen Webauftritt",
            pricingHint: "Individuelles Angebot nach Aufbau und Umfang",
            delivery: "2–4 Wochen",
          },
          {
            key: "web",
            iconSrc: "/services/business-website.svg",
            iconAlt: "Business-Webseite Icon",
            title: "Business-Webseite",
            ...homeUiDe.servicesBusinessWebsiteCard,
            highlight:
              "eine starke digitale Basis, die mit dem Unternehmen wachsen kann",
            pricingHint: "Individuelles Angebot nach Anforderungen und Tiefe",
            delivery: "ab 4 Wochen",
          },
          {
            key: "maintenance",
            iconSrc: "/services/customer-service-icon.svg",
            iconAlt: "Wartung und Support Icon",
            title: "Wartung & Support",
            description:
              "Planbare Pflege, technische Betreuung und kleinere Weiterentwicklungen für deine Webseite.",
            fit: "Webseiten, die nach dem Launch verlässlich betreut und weiterentwickelt werden sollen.",
            highlight: "verlässliche Hilfe für laufende Anpassungen",
            pricingHint: "Nach Aufwand oder abgestimmtem Betreuungspaket",
            delivery: "ca. 24h",
            deliveryLabel: "Antwortzeit",
            included: [
              "Kleine Inhalts- und Layoutänderungen",
              "Bugfixes und technische Korrekturen",
              "Kleinere Erweiterungen nach Aufwand",
              "Optional regelmäßige Qualitäts- und Funktionschecks",
              "Priorisierung nach Dringlichkeit und Business-Nutzen",
            ],
            details: [
              "Du zahlst nur den abgestimmten oder tatsächlich erfassten Aufwand mit klarer Aufstellung.",
              "Notfallanfragen werden nach Verfügbarkeit priorisiert; feste Reaktionszeiten nur mit abgestimmtem Support-Paket.",
            ],
          },
        ],
      },
      en: {
        title: "What are you planning for your website?",
        serviceCards: [
          {
            key: "landing",
            iconSrc: "/services/landing-page.svg",
            iconAlt: "Landing page icon",
            title: "Landing page",
            ...homeUiEn.servicesLandingPageCard,
            isRecommended: true,
            highlight: "a focused presence built around one clear goal",
            pricingHint: "Individual quote based on goal and scope",
            delivery: "1–2 weeks",
          },
          {
            key: "upgrade",
            iconSrc: "/services/compact-site.svg",
            iconAlt: "Compact website icon",
            title: "Compact Website",
            ...homeUiEn.servicesCompactWebsiteCard,
            highlight: "all essential content in one coherent web presence",
            pricingHint: "Individual quote based on structure and scope",
            delivery: "2–4 weeks",
          },
          {
            key: "web",
            iconSrc: "/services/business-website.svg",
            iconAlt: "Business website icon",
            title: "Business Website",
            ...homeUiEn.servicesBusinessWebsiteCard,
            highlight:
              "a strong digital foundation that can grow with your business",
            pricingHint: "Individual quote based on requirements and depth",
            delivery: "from 4 weeks",
          },
          {
            key: "maintenance",
            iconSrc: "/services/customer-service-icon.svg",
            iconAlt: "Maintenance and support icon",
            title: "Maintenance & support",
            description:
              "Planned upkeep, technical support, and smaller enhancements for your website.",
            fit: "Websites that should remain reliable and continue to evolve after launch.",
            highlight: "reliable help for ongoing changes",
            pricingHint: "By effort or an agreed support retainer",
            delivery: "approx. 24h",
            deliveryLabel: "Response time",
            included: [
              "Small content and layout changes",
              "Bugfixes and technical corrections",
              "Smaller extensions by effort",
              "Optional recurring quality and function checks",
              "Prioritization by urgency and business value",
            ],
            details: [
              "You only pay for the agreed or actually logged effort with a clear breakdown.",
              "Urgent requests are prioritized by availability; fixed response times require an agreed support package.",
            ],
          },
        ],
      },
    },
  },
  {
    id: "process",
    copy: {
      de: createProcessSectionCopy(processDe),
      en: createProcessSectionCopy(processEn),
    },
  },
  {
    id: "faq",
    copy: {
      de: {
        title: "Q&A",
        qnaIntro: {
          primary: "Hast du noch Fragen?",
          secondary: "Hier sind Fragen, die mir häufig gestellt werden.",
        },
        qnaAvatarAlt: "Moritz Hecht, Webentwickler aus Chemnitz",
        qnaVisitorAlt: "Ein Mann blickt nachdenklich auf seinen Laptop.",
        qnaDisclosure: {
          moreLabel: "Weitere Fragen anzeigen",
          lessLabel: "Weniger anzeigen",
        },
        qnaSecondaryContact: {
          hint: "Frage nicht dabei?",
          label: "Schreib mir direkt per Mail.",
          href: CONTACT_EMAIL_SECTION_HREF,
        },
        qnaItems: [
          {
            question: "Was ist mit dem kostenlosen Startseitenentwurf gemeint?",
            answer:
              "Ich gestalte vorab den ersten Bereich deiner Webseite, also das, was Besucher ohne zu scrollen sehen. Er zeigt auf einen Blick, wer du bist, was du anbietest, wie du deinen Besuchern hilfst und wie sie dich erreichen. So siehst du, wie deine Webseite wirken kann, bevor du dich für eine Zusammenarbeit entscheidest.",
          },
          {
            question: "Was kostet es, eine Webseite erstellen zu lassen?",
            answer:
              "Der Preis hängt vom Umfang ab, deshalb nenne ich dir keinen Preis ins Blaue hinein. Wir sprechen vorher über dein Ziel und den nötigen Aufwand, danach bekommst du ein schriftliches Festpreisangebot ohne versteckte Posten. Alles, was später dazukommt, stimme ich vorher mit dir ab.",
          },
          {
            question: "Was ist, wenn mir der Entwurf nicht gefällt?",
            answer:
              "Dann sagst du es mir einfach. Der Entwurf ist kostenlos und verpflichtet dich zu nichts. Du entscheidest danach frei, ob wir zusammenarbeiten.",
          },
          {
            question: "Wem gehört die Webseite danach?",
            answer:
              "Dir. Domain, Hosting-Zugänge, Inhalte und der fertige Code laufen über Accounts auf deinen Namen und werden sauber übergeben. Du behältst die volle Kontrolle über deine Webseite.",
          },
          {
            question: "Was passiert nach dem Launch?",
            answer:
              "Nach dem Go-live bist du nicht von mir abhängig. Üblicherweise geht das in eine laufende Wartung oder Betreuung über, wenn du das möchtest. Mir ist wichtig, Kunden auch nach dem Launch verlässlich und professionell weiter zu begleiten. Theoretisch kannst du die Webseite aber auch einfach übernehmen und ohne weitere Zusammenarbeit weiterlaufen lassen. Wir entscheiden dann gemeinsam, was für dich sinnvoll ist.",
          },
          {
            question: "Welche Tools setzt du ein?",
            answer:
              "Deine Webseite entsteht nicht in einem Baukasten wie WordPress, Wix oder Jimdo, sondern wird individuell programmiert, in der Regel mit Next.js. So bist du an keine Vorlage und keine Plattform gebunden, und die Seite lädt schnell. KI nutze ich als Werkzeug, um schneller umzusetzen. Konzept, Gestaltung und Qualitätskontrolle bleiben bei mir.",
          },
          {
            question: "Kann ich Inhalte später selbst ändern?",
            answer:
              "Ja. Meistens übernehme ich Änderungen für dich: Du schreibst mir kurz, was angepasst werden soll, und ich kümmere mich darum. Für viele ist das der schnellere Weg. Wenn du Inhalte selbst pflegen willst, bauen wir ein CMS ein und sprechen das vor dem Start ab.",
          },
          {
            question: "Was ist im Angebot typischerweise nicht enthalten?",
            answer:
              "Typisch nicht enthalten sind Hosting, Domain, externe Tool- oder Lizenzkosten sowie Integrationen außerhalb des vereinbarten Umfangs. Texte schreibe ich normalerweise selbst, außer du möchtest es ausdrücklich anders. Bilder und Videos kommen idealerweise von dir; wenn noch nichts da ist, arbeite ich nach Absprache vorerst mit KI- oder Stockmaterial.",
          },
          {
            question:
              "Kümmerst du dich um Impressum, Datenschutz und Cookie-Hinweis?",
            answer:
              "Ich baue Impressum und Datenschutzerklärung als eigene Seiten ein und verlinke sie überall, wo sie hingehören. Einen Cookie-Hinweis braucht deine Webseite nur, wenn sie Cookies oder Tracking nutzt; das klären wir vorher. Die rechtlichen Texte selbst lieferst du, zum Beispiel aus einem Generator, denn eine Rechtsberatung ersetze ich nicht.",
          },
          {
            question: "Was brauche ich von dir für einen sauberen Start?",
            answer:
              "Ich brauche von dir zeitnahes Feedback, Freigaben, die nötigen Zugänge und, wenn vorhanden, Texte, Bilder und Videos. Der größte Teil davon fällt einmalig beim Onboarding an. Wenn Rückmeldungen länger dauern, verschiebt sich der Zeitplan entsprechend.",
          },
          {
            question: "Wie gehst du mit Zusatzwünschen um?",
            answer:
              "Zusatzwünsche außerhalb des vereinbarten Rahmens setze ich nicht einfach stillschweigend um. Ich sage dir vorher, was sie für Aufwand, Timing und Preis bedeuten, und starte erst nach kurzer Freigabe per E-Mail.",
          },
        ],
      },
      en: {
        title: "Q&A",
        qnaIntro: {
          primary: "Still have questions?",
          secondary: "Here are the questions I get asked most often.",
        },
        qnaAvatarAlt: "Moritz Hecht, web developer from Chemnitz",
        qnaVisitorAlt: "A man looks thoughtfully at his laptop.",
        qnaDisclosure: {
          moreLabel: "Show more questions",
          lessLabel: "Show fewer",
        },
        qnaSecondaryContact: {
          hint: "Question not listed?",
          label: "Write to me directly by email.",
          href: CONTACT_EMAIL_SECTION_HREF,
        },
        qnaItems: [
          {
            question: "What exactly is the free homepage draft?",
            answer:
              "Before you commit, I design the first section of your website, the part visitors see without scrolling. At a glance, it shows who you are, what you offer, how you help your visitors, and how they can get in touch. That way you see how your website could come across before you decide to work with me.",
          },
          {
            question: "How much does a custom website cost?",
            answer:
              "The price depends on the project range, so I never pull a number out of thin air. We talk about your goal and the actual effort first, then you receive a written fixed-price offer with no hidden items. Anything that comes up later is agreed with you in advance.",
          },
          {
            question: "What if I don't like the draft?",
            answer:
              "Then just tell me. The draft is free and comes with no obligation. You decide afterwards whether we work together.",
          },
          {
            question: "Who owns the website afterwards?",
            answer:
              "You do. Domain, hosting access, content, and the finished code run through accounts registered in your name and are handed over to you. You keep full control of your website.",
          },
          {
            question: "What happens after launch?",
            answer:
              "I do not disappear after go-live. Usually that moves into ongoing maintenance or support if you want it. It matters to me to keep supporting clients reliably and professionally after launch. In theory, though, you can also take over the website and keep it running without any further collaboration. What comes next depends on what makes sense for you.",
          },
          {
            question: "Which tools do you use?",
            answer:
              "Your website isn't built with a site builder like WordPress, Wix, or Squarespace; it is custom-coded, usually with Next.js. That way you aren't tied to a template or a platform, and the site loads fast. I use AI as a tool to build faster. Concept, design, and quality control stay with me.",
          },
          {
            question: "Can I edit the content myself later?",
            answer:
              "Yes. As a rule I handle changes for you: you send me a short message about what needs updating and I take care of it. For most clients that is the faster route. If you would rather maintain content yourself, we build in a CMS and discuss that before the project starts.",
          },
          {
            question: "What is typically not included in the offer?",
            answer:
              "What is usually not included: hosting, domain, external tool or license costs, and integrations outside the agreed project range. I normally write the texts myself unless you explicitly want it differently. Images and videos are ideally provided by you; if nothing is available yet, I can use AI or stock material for the time being.",
          },
          {
            question:
              "Do you take care of the legal notice, privacy policy, and cookie notice?",
            answer:
              "I build the legal notice and privacy policy as separate pages and link them wherever they belong. Your website only needs a cookie notice if it uses cookies or tracking; we clarify that beforehand. The legal texts themselves come from you, for example from a generator, because I can't replace legal advice.",
          },
          {
            question: "What do I need from you for a clean start?",
            answer:
              "I need timely feedback, approvals, the required access, and, where available, your texts, images, and videos. Most of that happens once, during onboarding. If responses take longer, the timeline shifts accordingly.",
          },
          {
            question: "How are additional requests handled?",
            answer:
              "Requests outside the agreed frame are not implemented silently. I first share the impact on effort, timeline, and price, and proceed only after short written confirmation by email.",
          },
        ],
      },
    },
  },
  {
    id: "contact",
    copy: {
      de: {
        eyebrow: "Kontakt",
        title: "Lass uns über dein Vorhaben sprechen.",
        intro:
          "Im 15-minütigen Videocall klären wir deine Ziele und den Kostenrahmen. Bevor du zusagst, zeige ich dir kostenlos einen Entwurf für deine Startseite.",
        portrait: {
          imageAlt: "Porträt von Moritz Hecht",
        },
        contactForm: {
          nameLabel: "Name",
          emailLabel: "E-Mail",
          projectScopeLabel: "Leistungsmodell (optional)",
          projectScopeOptions: {
            [CONTACT_PROJECT_SCOPE.LandingPage]: "Landingpage",
            [CONTACT_PROJECT_SCOPE.CompactWebsite]: "Kompakte Webseite",
            [CONTACT_PROJECT_SCOPE.BusinessWebsite]: "Business-Webseite",
          },
          messageLabel: "Worum geht es? (optional)",
          messagePlaceholder: "Zwei Sätze reichen.",
          consentLabel: "Ich stimme der Verarbeitung meiner Angaben gemäß",
          privacyLabel: "Datenschutzerklärung",
          privacySuffix: " zu.",
          requiredHint: "* Pflichtfelder",
          honeypotLabel: "Bitte nicht ausfüllen",
          fieldErrorInvalidEmail: "Bitte gib eine gültige E-Mail-Adresse ein.",
          fieldErrorRequired: "Dieses Feld ist erforderlich.",
          fieldErrorConsentRequired:
            "Bitte bestätige die Datenschutzerklärung.",
          submitErrorRateLimited:
            "Zu viele Anfragen in kurzer Zeit. Bitte versuche es gleich noch einmal.",
          submitErrorGeneric:
            "Das hat gerade nicht geklappt. Bitte versuche es später erneut.",
          callSubmitLabel: "Termin buchen",
          callSubmittingLabel: "Terminauswahl wird geöffnet ...",
          callSubmitSuccess:
            "Die Terminauswahl öffnet sich mit deinen Angaben.",
          emailQuestion: "Doch lieber schreiben?",
          emailNote:
            "Dann geht das ausgefüllte Formular direkt an mich, ohne Terminauswahl. Ich antworte in der Regel innerhalb von 24 Stunden.",
          emailSubmitLabel: "Anfrage senden",
          emailSubmittingLabel: "Wird gesendet ...",
          emailSubmitSuccess: "Anfrage ist da. Ich melde mich bei dir.",
          emailSubmitErrorDelivery:
            "Die Nachricht konnte gerade nicht zugestellt werden. Bitte versuch es später noch einmal.",
        },
      },
      en: {
        eyebrow: "Contact",
        title: "Let's talk about your project.",
        intro:
          "We’ll discuss your goals and estimated costs in a free 15-minute video call. You’ll see a free homepage preview before you commit.",
        portrait: {
          imageAlt: "Portrait of Moritz Hecht",
        },
        contactForm: {
          nameLabel: "Name",
          emailLabel: "Email",
          projectScopeLabel: "Service (optional)",
          projectScopeOptions: {
            [CONTACT_PROJECT_SCOPE.LandingPage]: "Landing page",
            [CONTACT_PROJECT_SCOPE.CompactWebsite]: "Compact website",
            [CONTACT_PROJECT_SCOPE.BusinessWebsite]: "Business website",
          },
          messageLabel: "What's it about? (optional)",
          messagePlaceholder: "Two sentences are enough.",
          consentLabel:
            "I agree to the processing of my information according to the",
          privacyLabel: "privacy policy",
          privacySuffix: ".",
          requiredHint: "* Required fields",
          honeypotLabel: "Please leave this empty",
          fieldErrorInvalidEmail: "Please enter a valid email address.",
          fieldErrorRequired: "This field is required.",
          fieldErrorConsentRequired: "Please confirm the privacy policy.",
          submitErrorRateLimited:
            "Too many requests in a short time. Please try again in a moment.",
          submitErrorGeneric:
            "That did not work just now. Please try again later.",
          callSubmitLabel: "Book a call",
          callSubmittingLabel: "Opening the calendar ...",
          callSubmitSuccess: "The calendar is opening with your details.",
          emailQuestion: "Rather write instead?",
          emailNote:
            "Then the form above goes straight to me, without booking a time. I usually reply within 24 hours.",
          emailSubmitLabel: "Send inquiry",
          emailSubmittingLabel: "Sending ...",
          emailSubmitSuccess: "Got it. I'll get back to you.",
          emailSubmitErrorDelivery:
            "The message could not be delivered right now. Please try again later.",
        },
      },
    },
  },
  {
    id: "footer",
    copy: {
      de: {
        description:
          "Ich gestalte Webseiten für Dienstleister und kleine Unternehmen. Deine Besucher verstehen dein Angebot und finden einen direkten Weg für ihre Anfragen.",
        navColumn: { title: "Menü", links: [] },
      },
      en: {
        description:
          "I design websites for service providers and small businesses. Clear service pages help visitors find what they need and bring you more relevant inquiries.",
        navColumn: { title: "Menu", links: [] },
      },
    },
  },
] satisfies LandingSection[];

export function getHomeSections(locale: Locale): HomeSectionContent[] {
  const siteHeaderUi = getSiteHeaderUiContent(locale);
  const primaryNavigationLinks = PRIMARY_NAVIGATION.map((item) => ({
    href: item.href,
    label: siteHeaderUi.labelsByHref[item.href] ?? item.href,
  }));

  const localizeInternalHref = (href: string) => {
    if (!href.startsWith("/")) {
      return href;
    }

    const hashIndex = href.indexOf("#");
    const pathname = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
    const hash = hashIndex >= 0 ? href.slice(hashIndex) : "";
    const localizedPathname = LOCALIZED_PAGE_HREFS[locale][pathname];

    return localizedPathname ? `${localizedPathname}${hash}` : href;
  };

  return HOME_SECTIONS.map((section): HomeSectionContent => {
    if (section.id === "references") {
      const { referenceKeys, ...copy } = section.copy[locale];
      const { labels, projects } = getReferencesPageContent(locale);

      return {
        id: section.id,
        ...copy,
        labels,
        references: referenceKeys.flatMap((key) =>
          projects.filter((project) => project.imageKey === key),
        ),
      };
    }

    if (section.id !== "footer") {
      const localizedSection = {
        id: section.id,
        ...section.copy[locale],
      } as HomeSectionContent;

      if (localizedSection.id !== "faq") {
        return localizedSection;
      }

      return {
        ...localizedSection,
        qnaItems: localizedSection.qnaItems.map((item) => ({
          ...item,
          link: item.link
            ? {
                ...item.link,
                href: localizeInternalHref(item.link.href),
              }
            : undefined,
        })),
      } as HomeSectionContent;
    }

    const localizedSection = {
      id: section.id,
      ...section.copy[locale],
    };

    return {
      ...localizedSection,
      navColumn: {
        ...localizedSection.navColumn,
        links: primaryNavigationLinks,
      },
    };
  });
}
