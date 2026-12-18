// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceMemberDto } from "@invessiv/common/contracts/auth/workspace-member.dto";
import {
  getCrmAccessDictionary,
  getCrmCockpitDictionary,
  getCrmCredentialsDictionary,
  getCrmHoursDictionary,
  getCrmFilesDictionary,
  getCrmMessagesDictionary,
  getCrmPortalAccessDictionary,
  getCrmProjectLineItemsDictionary,
  getCrmServiceRequestsDictionary,
} from "@/i18n/dictionaries/workspace/crm";
import {
  serviceRequestFixture,
  serviceRequestsViewModelFixture,
} from "@/server/tests/support/service-request-fixtures";
import {
  MessageSenderSide,
  MessageType,
} from "@invessiv/common/constants/crm/message-types";
import type { InternalConversationDto } from "@invessiv/common/contracts/crm/internal-conversation.dto";
import { getSettingsPermissionsDictionary } from "@/i18n/dictionaries/workspace/settings";
import { TaskStatus } from "@invessiv/common/constants/crm/task-statuses";
import {
  customerDetailFixture,
  taskFixture,
} from "@/server/tests/workspace/crm/support/crm-fixtures";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { CustomerCockpitView } from "./customer-cockpit-view";

vi.mock("next/navigation", () => ({
  usePathname: () => "/en/crm",
  useRouter: () => ({ refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const filesApiMocks = vi.hoisted(() => ({ listFiles: vi.fn() }));
vi.mock("@/client/crm/files-api-service", () => ({
  filesApiService: filesApiMocks,
}));

const messagesApiMocks = vi.hoisted(() => ({
  getConversation: vi.fn(),
  markRead: vi.fn(),
  sendMessage: vi.fn(),
  redactMessage: vi.fn(),
  updateOwner: vi.fn(),
}));
vi.mock("@/client/crm/messages-api-service", () => ({
  messagesApiService: messagesApiMocks,
}));

vi.mock("@/client/crm/credentials-api-service", () => ({
  credentialsApiService: {
    list: vi.fn().mockReturnValue(new Promise(() => {})),
    reveal: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

describe("CustomerCockpitView", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    messagesApiMocks.getConversation.mockReturnValue(new Promise(() => {}));
    messagesApiMocks.markRead.mockReturnValue(new Promise(() => {}));
  });

  it("replaces the files placeholder with the real section only when files are readable", async () => {
    filesApiMocks.listFiles.mockResolvedValue({
      ok: true,
      value: { files: [], total: 0, page: 1, pageSize: 25 },
    });
    const content = getCrmCockpitDictionary("en");
    const filesContent = getCrmFilesDictionary("en");
    const none = { customerWide: false, projectIds: [] };
    const { rerender } = render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customerDetailFixture()}
        locale="en"
      />,
    );
    expect(
      screen.queryByRole("heading", { name: filesContent.section.title }),
    ).toBeNull();
    rerender(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customerDetailFixture()}
        files={{
          projects: [],
          read: { customerWide: true, projectIds: [] },
          write: none,
          remove: none,
          members: [],
        }}
        filesContent={filesContent}
        locale="en"
      />,
    );
    expect(
      screen.getByRole("heading", { name: filesContent.section.title }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: filesContent.section.expandLabel }),
    );
    expect(await screen.findByText(filesContent.empty.title)).toBeVisible();
  });

  it("renders the empty projects state without a dialog shell", () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("en");

    render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        locale="en"
        customer={customer}
        projects={[]}
      />,
    );

    expect(screen.getAllByText(content.projects.empty)).toHaveLength(1);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Access" })).toBeNull();
  });

  it("names the customer once when the surrounding dialog already does", () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("en");
    const { rerender } = render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
      />,
    );
    expect(
      screen.getByRole("heading", { name: customer.displayName }),
    ).toBeVisible();

    rerender(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
        showHeading={false}
      />,
    );
    expect(
      screen.queryByRole("heading", { name: customer.displayName }),
    ).toBeNull();
    const statusBadge = screen
      .getByText(content.status[customer.status])
      .closest('[data-kind="status"]');
    expect(statusBadge).toHaveAttribute("data-tone", "success");
    expect(statusBadge?.querySelector("svg")).toHaveAttribute(
      "data-icon",
      "circle-check",
    );
  });

  it("shows the portal entry only to the workspace owner", () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("en");
    const { rerender } = render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
        isWorkspaceOwner={false}
        portalHref="/en/portal/customer-1"
      />,
    );

    expect(
      screen.queryByRole("link", { name: content.portal.view }),
    ).not.toBeInTheDocument();

    rerender(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
        isWorkspaceOwner
        portalHref="/en/portal/customer-1"
      />,
    );
    expect(
      screen.getByRole("link", { name: content.portal.view }),
    ).toHaveAttribute("href", "/en/portal/customer-1");
  });

  it("shows real key figures only with data and leaves out open feedback without a readable project", () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("en");
    const { rerender } = render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
      />,
    );
    const figures = () =>
      screen.getByRole("list", { name: content.kpis.label });

    expect(figures()).not.toHaveTextContent(content.kpis.openTasks);
    // Hours are real since Task 27: without a view model the figure does not exist at all.
    expect(figures()).not.toHaveTextContent(content.kpis.hoursLeft);
    expect(figures()).not.toHaveTextContent(content.kpis.openFeedback);
    expect(figures()).not.toHaveTextContent(/\d/);

    rerender(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customer}
        locale="en"
        tasks={{
          tasks: [
            taskFixture({ status: TaskStatus.Open, dueOn: "2026-09-01" }),
            taskFixture({ status: TaskStatus.InProgress, dueOn: null }),
            taskFixture({ status: TaskStatus.Done, dueOn: "2026-09-01" }),
          ],
          readableProjectIds: [],
          writableProjectIds: [],
          members: [],
          today: "2026-09-25",
        }}
      />,
    );
    expect(figures()).toHaveTextContent(content.kpis.openTasks);
    expect(figures()).toHaveTextContent(
      content.kpis.overdueTasks.replace("{count}", "1"),
    );
  });

  it("shows open feedback with new rounds and links the next round", () => {
    const content = getCrmCockpitDictionary("en");
    render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customerDetailFixture()}
        locale="en"
        openFeedback={{
          openCount: 2,
          unreadCount: 1,
          next: { projectId: "project-1", roundId: "round-1" },
        }}
      />,
    );

    const figures = screen.getByRole("list", { name: content.kpis.label });
    expect(figures).toHaveTextContent(content.kpis.openFeedback);
    expect(figures).toHaveTextContent(
      formatMessage(content.kpis.newFeedback, { count: "1" }),
    );
    const link = within(figures).getByRole("link", {
      name: content.kpis.openNextRound,
    });
    const params = new URL(link.getAttribute("href")!, "https://workspace.test")
      .searchParams;
    expect(params.get("project")).toBe("project-1");
    expect(params.get("feedbackRound")).toBe("round-1");
    expect(params.get("area")).toBe("feedback");
  });

  it("hides hours, credentials and chat without access", () => {
    const content = getCrmCockpitDictionary("de");
    render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customerDetailFixture()}
        locale="de"
      />,
    );

    // Without the view models neither area exists: no section, no mock card, no figure.
    expect(
      screen.queryByRole("heading", {
        name: getCrmHoursDictionary("de").section.title,
      }),
    ).toBeNull();
    expect(screen.queryByText(content.kpis.hoursLeft)).toBeNull();
    expect(
      screen.queryByRole("heading", {
        name: getCrmCredentialsDictionary("de").section.title,
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: content.chat.expand }),
    ).toBeNull();
  });

  it("replaces the hours placeholder with the section and a real figure", () => {
    const content = getCrmCockpitDictionary("de");
    const hoursContent = getCrmHoursDictionary("de");
    render(
      <CustomerCockpitView
        viewerMemberId="member-1"
        content={content}
        customer={customerDetailFixture()}
        hours={{
          canManage: false,
          writableProjectIds: [],
          bookedMinutesByTaskId: {},
          today: "2026-10-08",
          hours: {
            balance: {
              purchasedMinutes: 600,
              allocatedMinutes: 300,
              freeMinutes: 300,
              usedMinutes: 90,
              goodwillMinutes: 0,
              remainingMinutes: 510,
            },
            projects: [],
            purchases: [],
            allocations: [],
          },
        }}
        hoursContent={hoursContent}
        locale="de"
      />,
    );

    expect(
      screen.getByRole("heading", { name: hoursContent.section.title }),
    ).toBeVisible();
    const figures = screen.getByRole("list", { name: content.kpis.label });
    expect(figures).toHaveTextContent(content.kpis.hoursLeft);
    expect(figures).toHaveTextContent("8:30");
    expect(figures).toHaveTextContent(
      hoursContent.kpi.free.replace("{duration}", "5:00"),
    );
  });

  describe("customer chat dock", () => {
    function conversation(
      overrides: Partial<InternalConversationDto> = {},
    ): InternalConversationDto {
      return {
        id: "conversation-1",
        customerId: customerDetailFixture().id,
        unreadCount: 0,
        lastMessageAt: "2026-09-25T10:00:00.000Z",
        messages: [
          {
            id: "message-1",
            conversationId: "conversation-1",
            type: MessageType.Text,
            body: "Wann kommt der Entwurf?",
            attachments: [],
            metadata: null,
            senderSide: MessageSenderSide.Customer,
            senderDisplayName: "Anna Berger",
            isOwn: false,
            createdAt: "2026-09-25T10:00:00.000Z",
            redactedAt: null,
          },
        ],
        nextCursor: null,
        attachmentAccess: { pick: false, upload: false },
        ownership: {
          ownerMemberId: "member-1",
          ownerDisplayName: "Moritz",
          version: 1,
        },
        ...overrides,
      };
    }

    function renderDock(
      props: Partial<Parameters<typeof CustomerCockpitView>[0]> = {},
    ) {
      const content = getCrmCockpitDictionary("de");
      render(
        <CustomerCockpitView
          viewerMemberId="member-1"
          content={content}
          conversation={conversation()}
          customer={customerDetailFixture()}
          filesContent={getCrmFilesDictionary("de")}
          locale="de"
          messagesContent={getCrmMessagesDictionary("de")}
          {...props}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", { name: content.chat.expand }),
      );
      return content;
    }

    it("shows the real thread, the read-along notice and a composer with chat.write", () => {
      const content = renderDock({ canWriteConversation: true });

      expect(screen.getByText(content.chat.readAlong)).toBeVisible();
      expect(screen.getByText("Wann kommt der Entwurf?")).toBeVisible();
      expect(
        screen.getByRole("textbox", {
          name: getCrmMessagesDictionary("de").thread.inputLabel,
        }),
      ).toBeVisible();
      expect(messagesApiMocks.getConversation).toHaveBeenCalled();
    });

    it("stays readable without chat.write and offers no edit or delete", () => {
      renderDock({ canWriteConversation: false });

      expect(screen.getByText("Wann kommt der Entwurf?")).toBeVisible();
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(
        screen.queryByRole("button", { name: /bearbeiten|löschen/i }),
      ).toBeNull();
      expect(screen.queryByRole("button", { name: "Ausblenden" })).toBeNull();
    });

    it("offers hiding only with chat.redact", () => {
      renderDock({ canRedactConversation: true });

      expect(screen.getByRole("button", { name: "Ausblenden" })).toBeVisible();
    });

    it("badges unread messages and marks them read on opening", () => {
      const content = getCrmCockpitDictionary("de");
      render(
        <CustomerCockpitView
          viewerMemberId="member-1"
          content={content}
          conversation={conversation({ unreadCount: 2 })}
          customer={customerDetailFixture()}
          filesContent={getCrmFilesDictionary("de")}
          locale="de"
          messagesContent={getCrmMessagesDictionary("de")}
        />,
      );
      expect(screen.getByText("2 ungelesen")).toBeInTheDocument();
      expect(messagesApiMocks.markRead).not.toHaveBeenCalled();

      fireEvent.click(
        screen.getByRole("button", {
          name: `${content.chat.expand} (2 ungelesen)`,
        }),
      );
      expect(messagesApiMocks.markRead).toHaveBeenCalledWith(
        customerDetailFixture().id,
        "message-1",
      );
    });
  });

  it("shows an actionable observation until the owner has access", async () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("de");
    const member: WorkspaceMemberDto = {
      id: customer.ownerMemberId ?? "member-owner",
      userId: "user-1",
      displayName: customer.ownerDisplayName ?? "Owner",
      primaryEmail: "owner@example.test",
      active: true,
      isOwner: false,
      hasActiveRole: true,
      accessScopeCount: 0,
      bookingUrl: null,
      roles: [],
      version: 1,
      createdAt: "2026-09-19T10:00:00.000Z",
    };
    const props = {
      accessContent: getCrmAccessDictionary("de"),
      accessMembers: [member],
      accessProjects: [],
      accessRoles: [],
      accessScopes: [],
      content,
      customer,
      customerOwnerMemberId: member.id,
      locale: "de" as const,
      viewerMemberId: "member-1",
      permissionsContent: getSettingsPermissionsDictionary("de"),
      projects: [],
      rolesHref: "/de/settings?tab=roles",
    };
    const { rerender } = render(
      <CustomerCockpitView {...props} customerOwnerHasAccess={false} />,
    );

    fireEvent.click(
      screen.getAllByRole("button", {
        name: content.ownerAccess.grantAccess,
      })[0],
    );
    expect(await screen.findByRole("dialog")).toBeVisible();
    // The access card stays collapsed; its dialog lives outside the collapsible body.
    expect(
      screen.getByRole("button", {
        name: getCrmAccessDictionary("de").section.expandLabel,
      }),
    ).toHaveAttribute("aria-expanded", "false");

    rerender(<CustomerCockpitView {...props} customerOwnerHasAccess />);
    expect(screen.queryByText(content.ownerAccess.observation)).toBeNull();
  });
  it("orders the customer cards by use and keeps the rare ones collapsed", () => {
    const customer = customerDetailFixture();
    const content = getCrmCockpitDictionary("de");
    const accessContent = getCrmAccessDictionary("de");
    const credentialsContent = getCrmCredentialsDictionary("de");
    const filesContent = getCrmFilesDictionary("de");
    const hoursContent = getCrmHoursDictionary("de");
    const portalAccessContent = getCrmPortalAccessDictionary("de");
    const serviceRequestsContent = getCrmServiceRequestsDictionary("de");
    const all = { customerWide: true, projectIds: [] };
    filesApiMocks.listFiles.mockReturnValue(new Promise(() => {}));
    render(
      <CustomerCockpitView
        accessContent={accessContent}
        accessMembers={[]}
        accessProjects={[]}
        accessRoles={[]}
        accessScopes={[]}
        content={content}
        credentials={{
          projects: [],
          read: all,
          write: all,
          reveal: all,
          configured: true,
        }}
        credentialsContent={credentialsContent}
        customer={customer}
        files={{
          projects: [],
          read: all,
          write: all,
          remove: all,
          members: [],
        }}
        filesContent={filesContent}
        hours={{
          canManage: false,
          writableProjectIds: [],
          bookedMinutesByTaskId: {},
          today: "2026-10-08",
          hours: {
            balance: null,
            projects: [],
            purchases: [],
            allocations: [],
          },
        }}
        hoursContent={hoursContent}
        locale="de"
        permissionsContent={getSettingsPermissionsDictionary("de")}
        portalAccess={{
          customerId: customer.id,
          customerVersion: 1,
          previewConfirmedAt: null,
          contacts: [],
          roles: [],
          invitations: [],
          memberships: [],
        }}
        portalAccessContent={portalAccessContent}
        rolesHref="/de/settings?tab=roles"
        serviceRequestLineItemsContent={getCrmProjectLineItemsDictionary("de")}
        serviceRequests={serviceRequestsViewModelFixture({
          requests: [serviceRequestFixture({ customerId: customer.id })],
        })}
        serviceRequestsContent={serviceRequestsContent}
        viewerMemberId="member-1"
      />,
    );

    const headings = (group: HTMLElement) =>
      within(group)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent);
    expect(
      headings(
        screen.getByRole("group", { name: content.groups.collaboration }),
      ),
    ).toEqual([
      serviceRequestsContent.section.title,
      filesContent.section.title,
      hoursContent.section.title,
    ]);
    expect(
      headings(
        screen.getByRole("group", { name: content.groups.accessSecurity }),
      ),
    ).toEqual([
      credentialsContent.section.title,
      portalAccessContent.title,
      accessContent.section.heading,
    ]);
    expect(
      screen.getByRole("button", { name: hoursContent.section.expandLabel }),
    ).toHaveAttribute("aria-expanded", "false");
  });
});
