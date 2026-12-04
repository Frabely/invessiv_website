// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TabListVariant } from "@invessiv/common/constants/ui/tab-list-variants";
import { TabList } from "@invessiv/ui";

describe("TabList", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  it("selects and focuses tabs with arrow and boundary keys", () => {
    const onSelectAction = vi.fn();
    render(
      <TabList
        activeValue="first"
        ariaLabel="Sections"
        items={[
          {
            value: "first",
            id: "first-tab",
            panelId: "first-panel",
            label: "First",
          },
          {
            value: "second",
            id: "second-tab",
            panelId: "second-panel",
            label: "Second",
          },
        ]}
        onSelectAction={onSelectAction}
      />,
    );

    const first = screen.getByRole("tab", { name: "First" });
    const second = screen.getByRole("tab", { name: "Second" });
    expect(first).toHaveAttribute("aria-controls", "first-panel");
    expect(first).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(onSelectAction).toHaveBeenCalledWith("second");
    expect(second).toHaveFocus();
    fireEvent.keyDown(second, { key: "Home" });
    expect(onSelectAction).toHaveBeenCalledWith("first");
    expect(first).toHaveFocus();
  });

  it("locks mouse and keyboard navigation until enabled again", () => {
    const onSelectAction = vi.fn();
    const props = {
      activeValue: "first",
      ariaLabel: "Sections",
      items: [
        { value: "first", id: "a", panelId: "pa", label: "First" },
        { value: "second", id: "b", panelId: "pb", label: "Second" },
      ],
      onSelectAction,
    };
    const view = render(<TabList {...props} disabled />);
    const first = screen.getByRole("tab", { name: "First" });
    const second = screen.getByRole("tab", { name: "Second" });
    expect(first).toBeDisabled();
    expect(second).toBeDisabled();
    fireEvent.click(second);
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(onSelectAction).not.toHaveBeenCalled();

    view.rerender(<TabList {...props} />);
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(onSelectAction).toHaveBeenCalledWith("second");
    expect(second).toHaveFocus();
  });

  it("marks only invalid tabs", () => {
    render(
      <TabList
        activeValue="first"
        ariaLabel="Sections"
        items={[
          { value: "first", id: "a", panelId: "pa", label: "First" },
          {
            value: "second",
            id: "b",
            panelId: "pb",
            label: "Second",
            invalid: true,
          },
        ]}
        onSelectAction={vi.fn()}
      />,
    );

    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "data-invalid",
      "true",
    );
    expect(screen.getByRole("tab", { name: "First" })).not.toHaveAttribute(
      "data-invalid",
    );
  });

  it("names prominent tabs by label and sublabel and follows the current orientation", () => {
    const mediaQuery = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal("matchMedia", () => mediaQuery);
    const onSelectAction = vi.fn();
    render(
      <TabList
        activeValue="first"
        ariaLabel="Goals"
        items={[
          {
            value: "first",
            id: "a",
            panelId: "pa",
            label: "Sell one offer",
            sublabel: "Landing page",
          },
          {
            value: "second",
            id: "b",
            panelId: "pb",
            label: "Look professional",
            sublabel: "Compact website",
          },
        ]}
        onSelectAction={onSelectAction}
        variant={TabListVariant.Prominent}
      />,
    );

    expect(screen.getByRole("tablist")).toHaveAttribute(
      "data-variant",
      TabListVariant.Prominent,
    );
    const first = screen.getByRole("tab", {
      name: "Sell one offer Landing page",
    });
    const second = screen.getByRole("tab", {
      name: "Look professional Compact website",
    });
    const list = screen.getByRole("tablist");
    expect(list).toHaveAttribute("aria-orientation", "vertical");
    expect(fireEvent.keyDown(first, { key: "ArrowRight" })).toBe(true);
    expect(onSelectAction).not.toHaveBeenCalled();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(onSelectAction).toHaveBeenLastCalledWith("second");
    expect(second).toHaveFocus();
    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(onSelectAction).toHaveBeenLastCalledWith("second");
    act(() => {
      mediaQuery.matches = false;
      mediaQuery.dispatchEvent(new Event("change"));
    });
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
    onSelectAction.mockClear();
    expect(fireEvent.keyDown(first, { key: "ArrowDown" })).toBe(true);
    expect(fireEvent.keyDown(first, { key: "ArrowUp" })).toBe(true);
    expect(onSelectAction).not.toHaveBeenCalled();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(onSelectAction).toHaveBeenCalledWith("second");
  });

  it("ignores vertical arrows in the default variant", () => {
    const onSelectAction = vi.fn();
    render(
      <TabList
        activeValue="first"
        ariaLabel="Sections"
        items={[
          { value: "first", id: "a", panelId: "pa", label: "First" },
          { value: "second", id: "b", panelId: "pb", label: "Second" },
        ]}
        onSelectAction={onSelectAction}
      />,
    );

    expect(screen.getByRole("tablist")).toHaveAttribute(
      "data-variant",
      TabListVariant.Default,
    );
    fireEvent.keyDown(screen.getByRole("tab", { name: "First" }), {
      key: "ArrowDown",
    });
    expect(onSelectAction).not.toHaveBeenCalled();
  });

  it("keeps its own styling when a layout class is added", () => {
    render(
      <TabList
        activeValue="first"
        ariaLabel="Sections"
        className="layout"
        items={[{ value: "first", id: "a", panelId: "pa", label: "First" }]}
        onSelectAction={vi.fn()}
      />,
    );

    const list = screen.getByRole("tablist");
    expect(list).toHaveClass("layout");
    expect(list.classList.length).toBeGreaterThan(1);
  });
});
