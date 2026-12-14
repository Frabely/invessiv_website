// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "@invessiv/ui";

const mockSetTheme = vi.fn();
const mockUseNextTheme = vi.fn();

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="next-themes-provider">{children}</div>
  ),
  useTheme: () => mockUseNextTheme(),
}));

const STORAGE_KEY = "test-theme";

function ThemeConsumer() {
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <span>{theme}</span>
      <button onClick={toggleTheme} type="button">
        toggle
      </button>
    </>
  );
}

describe("ThemeProvider", () => {
  afterEach(() => {
    cleanup();
    document.cookie = `${STORAGE_KEY}=; Path=/; Max-Age=0`;
    vi.clearAllMocks();
    document.head.innerHTML = "";
  });

  beforeEach(() => {
    mockUseNextTheme.mockReturnValue({
      resolvedTheme: "dark",
      setTheme: mockSetTheme,
    });
  });

  it("hydrates static markup before applying the stored theme", () => {
    mockUseNextTheme.mockReturnValue({
      resolvedTheme: "light",
      setTheme: mockSetTheme,
    });
    const tree = (
      <ThemeProvider initialTheme="dark" storageKey={STORAGE_KEY}>
        <ThemeConsumer />
      </ThemeProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    expect(container.textContent).toContain("dark");
    const onRecoverableError = vi.fn();
    render(tree, { container, hydrate: true, onRecoverableError });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.textContent).toContain("light");
  });

  it("renders the next-themes provider wrapper", () => {
    render(
      <ThemeProvider initialTheme="dark" storageKey={STORAGE_KEY}>
        <div>content</div>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("next-themes-provider")).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
  });

  it("exposes the resolved theme and toggle handler", () => {
    render(
      <ThemeProvider initialTheme="dark" storageKey={STORAGE_KEY}>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByText("dark")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "toggle" }));

    expect(mockSetTheme).toHaveBeenCalledWith("light");
  });

  it("maps light as the active theme and stores it under the given key", () => {
    mockUseNextTheme.mockReturnValue({
      resolvedTheme: "light",
      setTheme: mockSetTheme,
    });

    render(
      <ThemeProvider initialTheme="dark" storageKey={STORAGE_KEY}>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByText("light")).toBeTruthy();
    expect(document.cookie).toContain(`${STORAGE_KEY}=light`);
  });

  it("leaves an existing cookie untouched when cookie sync is disabled", () => {
    document.cookie = `${STORAGE_KEY}=light; Path=/`;
    render(
      <ThemeProvider
        initialTheme="dark"
        storageKey={STORAGE_KEY}
        syncCookie={false}
      >
        <ThemeConsumer />
      </ThemeProvider>,
    );
    expect(screen.getByText("dark")).toBeTruthy();
    expect(document.cookie).toContain(`${STORAGE_KEY}=light`);
  });

  it("syncs the browser theme color only when colors are passed", () => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = "initial";
    document.head.append(meta);

    const { unmount } = render(
      <ThemeProvider initialTheme="dark" storageKey={STORAGE_KEY}>
        <ThemeConsumer />
      </ThemeProvider>,
    );
    expect(meta.content).toBe("initial");
    unmount();

    render(
      <ThemeProvider
        initialTheme="dark"
        storageKey={STORAGE_KEY}
        themeColors={{ dark: "#000000", light: "#ffffff" }}
      >
        <ThemeConsumer />
      </ThemeProvider>,
    );
    expect(meta.content).toBe("#000000");
  });
});
