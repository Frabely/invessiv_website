// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CollapsibleSection } from "./collapsible-section";
import { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";

describe("CollapsibleSection", () => {
  afterEach(cleanup);
  it("keeps the header action available while the body is collapsed", () => {
    const onAction = vi.fn();
    render(
      <CollapsibleSection
        action={<button onClick={onAction}>Add</button>}
        count="2 entries"
        description="Section explanation"
        labelCollapse="Collapse"
        labelExpand="Expand"
        title="Tasks"
      >
        <p>Task list</p>
      </CollapsibleSection>,
    );

    expect(screen.queryByText("Task list")).not.toBeInTheDocument();
    expect(screen.queryByText("Section explanation")).not.toBeInTheDocument();
    expect(screen.getByText("2 entries")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAction).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(screen.getByText("Task list")).toBeVisible();
    expect(screen.getByText("Section explanation")).toBeVisible();
    expect(screen.getByRole("button", { name: "Collapse" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("renders a panel without a toggle and keeps its title for assistive technology", () => {
    render(
      <CollapsibleSection
        action={<button>Add</button>}
        count="2 open"
        labelCollapse="Collapse"
        labelExpand="Expand"
        title="Tasks"
        variant={CollapsibleSectionVariant.Panel}
      >
        <p>Task list</p>
      </CollapsibleSection>,
    );

    expect(screen.queryByRole("button", { name: "Expand" })).toBeNull();
    expect(screen.getByText("Task list")).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 3, name: "Tasks" }),
    ).toHaveClass("sr-only");
    expect(screen.getByRole("button", { name: "Add" })).toBeVisible();
  });

  it("shows a collapsed card with its status and reveals the action after expanding", () => {
    render(
      <CollapsibleSection
        action={<button>Add</button>}
        after={<p>Dialog host</p>}
        count="2 entries"
        labelCollapse="Collapse"
        labelExpand="Expand"
        title="Files"
        variant={CollapsibleSectionVariant.Card}
      >
        <p>File list</p>
      </CollapsibleSection>,
    );

    expect(screen.getByText("2 entries")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add" })).toBeNull();
    expect(screen.getByText("Dialog host")).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Expand" });
    expect(toggle).toHaveAttribute("data-stretched", "true");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Add" })).toBeVisible();
    expect(screen.getByText("File list")).toBeVisible();
  });
});
