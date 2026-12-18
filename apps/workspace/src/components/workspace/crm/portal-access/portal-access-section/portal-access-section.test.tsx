// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PortalAccessDto } from "@invessiv/common/contracts/crm/portal-access.dto";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { getCrmPortalAccessDictionary } from "@/i18n/dictionaries/workspace/crm";
import { getSettingsPermissionsDictionary } from "@/i18n/dictionaries/workspace/settings";
import { PortalAccessSection } from "./portal-access-section";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../invite-portal-contact-dialog/invite-portal-contact-dialog", () => ({
  PortalInviteDialog: () => <div role="dialog" />,
}));
vi.mock(
  "../portal-membership-roles-dialog/portal-membership-roles-dialog",
  () => ({ PortalMembershipRolesDialog: () => null }),
);

afterEach(cleanup);
const emptyAccess: PortalAccessDto = {
  customerId: "customer-a",
  customerVersion: 1,
  previewConfirmedAt: null,
  contacts: [],
  roles: [],
  invitations: [],
  memberships: [],
};

function expandSection() {
  fireEvent.click(
    screen.getByRole("button", {
      name: getCrmPortalAccessDictionary("de").expandLabel,
    }),
  );
}

describe("PortalAccessSection", () => {
  it("starts collapsed and still lets a contact be invited from the header", () => {
    render(
      <PortalAccessSection
        access={emptyAccess}
        content={getCrmPortalAccessDictionary("de")}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );

    expect(screen.queryByText(/Lade einen bestehenden Kontakt ein/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Kontakt einladen" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("explains the purpose of portal access before any contact is invited", () => {
    render(
      <PortalAccessSection
        access={emptyAccess}
        content={getCrmPortalAccessDictionary("de")}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );
    expandSection();
    expect(
      screen.getByRole("heading", { name: "Portalzugang" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Lade einen bestehenden Kontakt ein/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Kontakt einladen" }),
    ).toBeInTheDocument();
  });

  it("does not expose the digest-email setting before mail delivery is available", () => {
    render(
      <PortalAccessSection
        access={{
          ...emptyAccess,
          contacts: [
            { assignmentId: "assignment-a", displayName: "Alex Contact" },
          ],
          memberships: [
            {
              id: "membership-a",
              assignmentId: "assignment-a",
              version: 1,
              roleIds: [],
              activatedAt: "2026-09-24T12:00:00.000Z",
              lastSeenAt: null,
              emailNotificationsEnabled: true,
            },
          ],
        }}
        content={getCrmPortalAccessDictionary("de")}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );
    expandSection();

    expect(screen.getByText("Alex Contact")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Rollen ändern" }),
    ).toBeInTheDocument();
  });

  it("shows an expired invitation as expired rather than pending", () => {
    render(
      <PortalAccessSection
        access={{
          ...emptyAccess,
          contacts: [
            { assignmentId: "assignment-a", displayName: "Alex Contact" },
          ],
          invitations: [
            {
              id: "invitation-a",
              assignmentId: "assignment-a",
              roleIds: [],
              expiresAt: "2026-01-08T00:00:00.000Z",
              expired: true,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        }}
        content={getCrmPortalAccessDictionary("de")}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );
    expandSection();

    expect(screen.getByText("Einladung abgelaufen")).toBeInTheDocument();
    expect(screen.queryByText(/Einladung offen/)).not.toBeInTheDocument();
  });

  it.each(["de", "en"] as const)(
    "counts only pending invitations in %s",
    (locale) => {
      const content = getCrmPortalAccessDictionary(locale);
      const expired = {
        id: "old",
        assignmentId: "a",
        roleIds: [],
        expiresAt: "2026-01-08T00:00:00.000Z",
        expired: true,
        createdAt: "2026-01-01T00:00:00.000Z",
      };
      const section = (mixed: boolean) => (
        <PortalAccessSection
          access={{
            ...emptyAccess,
            invitations: mixed
              ? [
                  expired,
                  { ...expired, id: "new", assignmentId: "b", expired: false },
                ]
              : [expired],
          }}
          content={content}
          permissionsContent={getSettingsPermissionsDictionary(locale)}
          locale={locale}
        />
      );
      const view = render(section(false));
      expect(screen.getByText(content.summary.none)).toBeVisible();
      view.rerender(section(true));
      expect(
        screen.getByText(
          formatMessage(content.summary.invited, { count: "1" }),
        ),
      ).toBeVisible();
    },
  );

  it("summarizes active and invited contacts in the collapsed head", () => {
    const content = getCrmPortalAccessDictionary("de");
    const membership = (id: string) => ({
      id,
      assignmentId: `assignment-${id}`,
      version: 1,
      roleIds: [],
      activatedAt: "2026-09-24T12:00:00.000Z",
      lastSeenAt: null,
      emailNotificationsEnabled: true,
    });
    const view = render(
      <PortalAccessSection
        access={{
          ...emptyAccess,
          memberships: [membership("a"), membership("b")],
          invitations: [
            {
              id: "invitation-c",
              assignmentId: "assignment-c",
              roleIds: [],
              expiresAt: "2026-01-08T00:00:00.000Z",
              expired: false,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        }}
        content={content}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );

    expect(
      screen.getByText(
        `${formatMessage(content.summary.active, { count: "2" })} · ${formatMessage(content.summary.invited, { count: "1" })}`,
      ),
    ).toBeVisible();

    view.rerender(
      <PortalAccessSection
        access={emptyAccess}
        content={content}
        permissionsContent={getSettingsPermissionsDictionary("de")}
        locale="de"
      />,
    );
    expect(screen.getByText(content.summary.none)).toBeVisible();
  });
});
