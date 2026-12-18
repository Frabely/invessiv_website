// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "./site-header";
import { LOCALE_SCROLL_RESTORE_STORAGE_KEY } from "@/common/constants/navigation/locale-scroll-restore-storage-key";

const mockUseLanguage = vi.fn();
const mockUseTheme = vi.fn();
const mockUseScrolledHeader = vi.fn();
const mockRouterReplace = vi.fn();
const mockTrackAnalyticsEvent = vi.fn();

vi.mock("next/image", () => ({
  default: () => <span data-testid="mock-next-image" />,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/de/imprint",
  useRouter: () => ({
    replace: mockRouterReplace,
  }),
}));

vi.mock("@invessiv/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@invessiv/ui")>()),
  useLanguage: () => mockUseLanguage(),
  useTheme: () => mockUseTheme(),
}));

vi.mock("@/hooks/marketing/use-scrolled-header", () => ({
  useScrolledHeader: (...args: unknown[]) => mockUseScrolledHeader(...args),
}));

vi.mock("@/lib/analytics/track-analytics-event", () => ({
  trackAnalyticsEvent: (...args: unknown[]) => mockTrackAnalyticsEvent(...args),
}));

vi.mock(
  "@/components/marketing/shared/reading-progress/reading-progress",
  () => ({
    ReadingProgress: () => <div data-testid="reading-progress" />,
  }),
);

describe("SiteHeader", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  beforeEach(() => {
    mockUseScrolledHeader.mockReturnValue(false);
    mockRouterReplace.mockReset();
    window.history.replaceState({}, "", "/de/imprint");
    window.sessionStorage.clear();
  });

  it("renders localized navigation labels and cta for german locale", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    render(
      <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
    );

    expect(screen.getAllByText("Warum mit mir").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Leistungsmodelle").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Kostenlose Startseite besprechen").length,
    ).toBeGreaterThan(0);
    expect(screen.getByTestId("reading-progress")).toBeTruthy();
  });

  it.each([
    ["de", "#references", "Referenzen", "/de/references"],
    ["en", "/en#references", "References", "/en/references"],
  ])(
    "links both %s menus directly to the references page",
    (locale, href, label, destination) => {
      mockUseLanguage.mockReturnValue({ locale, setLocale: vi.fn() });
      mockUseTheme.mockReturnValue({ theme: "dark", toggleTheme: vi.fn() });

      render(<SiteHeader navigation={[{ href }]} />);

      const links = screen.getAllByText(label);
      expect(links).toHaveLength(2);
      for (const link of links) {
        expect(link.getAttribute("href")).toBe(destination);
      }
    },
  );

  it("triggers locale and theme actions", () => {
    const setLocale = vi.fn();
    const toggleTheme = vi.fn();
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale,
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme,
    });

    render(
      <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Zu Light wechseln" })[0],
    );

    expect(setLocale).toHaveBeenCalledWith("en");
    expect(toggleTheme).toHaveBeenCalledTimes(1);
    expect(mockTrackAnalyticsEvent).toHaveBeenCalledWith("preference_changed", {
      type: "language",
      value: "en",
    });
    expect(mockTrackAnalyticsEvent).toHaveBeenCalledWith("preference_changed", {
      type: "theme",
      value: "light",
    });
    expect(mockRouterReplace).toHaveBeenCalledWith("/en/imprint", {
      scroll: false,
    });
  });

  it("can hide the theme switch for focused landing pages", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    render(<SiteHeader navigation={[]} showThemeSwitch={false} />);

    expect(
      screen.queryByRole("button", { name: "Zu Light wechseln" }),
    ).toBeNull();
  });

  it("does not carry a stale section hash into the locale switch", () => {
    const setLocale = vi.fn();
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale,
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });
    window.history.replaceState({}, "", "/de/imprint?ref=nav#services");

    render(
      <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(mockRouterReplace).toHaveBeenCalledWith("/en/imprint?ref=nav", {
      scroll: false,
    });
    expect(
      window.sessionStorage.getItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY),
    ).toContain('"url":"/en/imprint?ref=nav"');
  });

  it("does not track or navigate when selecting the active locale", () => {
    const setLocale = vi.fn();
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale,
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    const { container } = render(
      <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
    );

    const desktopLocaleMenu = container.querySelector("details");
    if (!(desktopLocaleMenu instanceof HTMLDetailsElement)) {
      throw new Error("Expected locale menu to be rendered");
    }

    desktopLocaleMenu.setAttribute("open", "");
    fireEvent.click(screen.getAllByRole("button", { name: "DE" })[0]);

    expect(setLocale).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(mockTrackAnalyticsEvent).not.toHaveBeenCalled();
    expect(
      window.sessionStorage.getItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY),
    ).toBeNull();
    expect(desktopLocaleMenu.hasAttribute("open")).toBe(false);
  });

  it("closes the mobile menu when a section link is clicked", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    const { container } = render(
      <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
    );

    const mobileMenu = container.querySelector(".site-header__mobile-menu");
    if (!(mobileMenu instanceof HTMLDetailsElement)) {
      throw new Error("Expected mobile menu to be rendered");
    }

    mobileMenu.setAttribute("open", "");

    fireEvent.click(
      within(mobileMenu).getByRole("link", { name: "Warum mit mir" }),
    );

    expect(mobileMenu.hasAttribute("open")).toBe(false);
  });

  it("carries a valid section hash into the locale switch", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });
    window.history.replaceState({}, "", "/de/imprint?ref=nav#services");

    render(
      <>
        <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />
        <section id="services" />
      </>,
    );
    const services = document.getElementById("services");
    if (!services) {
      throw new Error("Expected the services section to be rendered");
    }
    services.getBoundingClientRect = () =>
      ({ top: 72, bottom: 900 }) as DOMRect;

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(mockRouterReplace).toHaveBeenCalledWith(
      "/en/imprint?ref=nav#services",
      { scroll: false },
    );
  });

  it("drops a section hash whose section was scrolled away before the locale switch", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });
    window.history.replaceState({}, "", "/de/imprint?ref=nav#services");

    render(
      <>
        <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />
        <section id="services" />
      </>,
    );
    const services = document.getElementById("services");
    if (!services) {
      throw new Error("Expected the services section to be rendered");
    }
    services.getBoundingClientRect = () =>
      ({ top: -2128, bottom: -100 }) as DOMRect;

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(mockRouterReplace).toHaveBeenCalledWith("/en/imprint?ref=nav", {
      scroll: false,
    });
  });

  describe("mobile menu", () => {
    const ctaLabel = "Kostenlose Startseite besprechen";

    const renderWithOpenMobileMenu = () => {
      mockUseLanguage.mockReturnValue({
        locale: "de",
        setLocale: vi.fn(),
      });
      mockUseTheme.mockReturnValue({
        isMounted: true,
        theme: "dark",
        toggleTheme: vi.fn(),
      });

      const { container } = render(
        <SiteHeader navigation={[{ href: "#usp" }, { href: "#services" }]} />,
      );

      const mobileMenu = container.querySelector(".site-header__mobile-menu");
      if (!(mobileMenu instanceof HTMLDetailsElement)) {
        throw new Error("Expected mobile menu to be rendered");
      }
      mobileMenu.setAttribute("open", "");

      return mobileMenu;
    };

    it.each(["icon", "menu"] as const)(
      "closes the mobile menu when the %s cta is clicked",
      (cta) => {
        const mobileMenu = renderWithOpenMobileMenu();

        fireEvent.click(
          cta === "icon"
            ? screen.getAllByTitle(ctaLabel)[0]
            : within(mobileMenu).getByRole("link", { name: ctaLabel }),
        );

        expect(mobileMenu.hasAttribute("open")).toBe(false);
      },
    );

    it("closes the mobile menu on Escape and returns focus to its summary", () => {
      const mobileMenu = renderWithOpenMobileMenu();
      const menuLink = within(mobileMenu).getByRole("link", {
        name: "Warum mit mir",
      });
      menuLink.focus();

      fireEvent.keyDown(menuLink, { key: "Escape" });

      expect(mobileMenu.open).toBe(false);
      expect(document.activeElement).toBe(mobileMenu.querySelector("summary"));
    });

    it("closes the mobile menu on an outside pointer interaction", () => {
      const mobileMenu = renderWithOpenMobileMenu();

      fireEvent.pointerDown(document.body);

      expect(mobileMenu.open).toBe(false);
    });
  });
  it("keeps non-cta contact links visible in the mobile menu", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    const { container } = render(
      <SiteHeader
        ctaHref="#generator"
        navigation={[{ href: "#example" }, { href: "#contact" }]}
        uiContent={{
          actionsAriaLabel: "Actions",
          brandLabel: "Invessiv",
          brandLogoAlt: "Invessiv Logo",
          ctaLabel: "Post generieren",
          labelsByHref: {
            "#contact": "Workflow anfragen",
            "#example": "Beispiel",
            "#generator": "Post generieren",
          },
          localeMenuLabel: "Sprache öffnen",
          localeSwitchLabel: "Sprache wählen",
          mobileMenuLabel: "Menü",
          navAriaLabel: "Navigation",
        }}
      />,
    );

    const mobileMenu = container.querySelector(".site-header__mobile-menu");
    if (!(mobileMenu instanceof HTMLDetailsElement)) {
      throw new Error("Expected mobile menu to be rendered");
    }

    expect(
      within(mobileMenu).getByRole("link", { name: "Workflow anfragen" }),
    ).toBeTruthy();
  });

  it("renders only brand and locale switch in minimal mode", () => {
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale: vi.fn(),
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    const { container } = render(
      <SiteHeader isMinimalHeader brandHref="/de" />,
    );

    expect(screen.getByText("Invessiv")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(
      container.querySelector('[data-analytics-event="cta_clicked"]'),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Zu Light wechseln" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Zu Dark wechseln" }),
    ).toBeNull();
    expect(container.querySelector(".site-header__mobile-menu")).toBeNull();
    expect(screen.queryByTestId("reading-progress")).toBeNull();
    expect(screen.getAllByRole("button", { name: "DE" }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: "EN" }).length).toBe(2);
  });

  it("still allows locale switching in minimal mode", () => {
    const setLocale = vi.fn();
    mockUseLanguage.mockReturnValue({
      locale: "de",
      setLocale,
    });
    mockUseTheme.mockReturnValue({
      isMounted: true,
      theme: "dark",
      toggleTheme: vi.fn(),
    });

    render(<SiteHeader isMinimalHeader brandHref="/de" />);

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(setLocale).toHaveBeenCalledWith("en");
    expect(mockRouterReplace).toHaveBeenCalledWith("/en/imprint", {
      scroll: false,
    });
  });
});
