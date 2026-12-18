// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { AssetKind } from "@invessiv/common/constants/files/asset-kind";
import { FeedbackRoundErrorCode } from "@invessiv/common/constants/crm/errors/feedback-round-error-codes";
import { TaskStatus } from "@invessiv/common/constants/crm/task-statuses";
import { ProjectStatus } from "@invessiv/common/constants/crm/project-statuses";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import type { FeedbackRoundsViewModel } from "@/common/contracts/crm/feedback-rounds-view-model";
import type { FilesViewModel } from "@/common/contracts/crm/files/files-view-model";
import type { HoursViewModel } from "@/common/contracts/crm/hours/hours-view-model";
import type { TasksViewModel } from "@/common/contracts/crm/tasks-view-model";
import { tasksApiService } from "@/client/crm/tasks-api-service";
import { filesApiService } from "@/client/crm/files-api-service";
import { feedbackRoundsApiService } from "@/client/crm/feedback-rounds-api-service";
import {
  getCrmCockpitDictionary,
  getCrmFeedbackRoundsDictionary,
  getCrmFilesDictionary,
  getCrmHoursDictionary,
  getCrmTasksDictionary,
} from "@/i18n/dictionaries/workspace/crm";
import {
  projectFixture,
  taskFixture,
  TEST_CUSTOMER_ID,
} from "@/server/tests/workspace/crm/support/crm-fixtures";
import {
  feedbackRoundDetailFixture,
  feedbackRoundSummaryFixture,
  feedbackRoundsViewModelFixture,
} from "@/test/fixtures/crm/feedback-rounds-view-model-fixture";
import { ProjectAreas } from "./project-areas";

vi.mock("@/client/crm/tasks-api-service", () => ({
  tasksApiService: { changeTaskStatus: vi.fn() },
}));

vi.mock("@/client/crm/files-api-service", () => ({
  filesApiService: {
    listFiles: vi.fn().mockResolvedValue({
      ok: true,
      value: { files: [], total: 0, page: 1, pageSize: 25 },
    }),
  },
}));

const navigation = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  usePathname: () => "/de/crm",
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

vi.mock("@/client/crm/feedback-rounds-api-service", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/client/crm/feedback-rounds-api-service")
    >();
  return {
    feedbackRoundsApiService: {
      ...original.feedbackRoundsApiService,
      markRead: vi.fn().mockResolvedValue(false),
      changeStatus: vi.fn(),
    },
  };
});

const content = getCrmCockpitDictionary("de");
const areas = content.projects.areas;
const website = projectFixture({ id: "project-website", title: "Website" });
const project: CockpitProjectDto = {
  id: website.id,
  title: website.title,
  project: website,
};

const tasks: TasksViewModel = {
  tasks: [
    taskFixture({ projectId: website.id }),
    taskFixture({
      id: "closed",
      projectId: website.id,
      status: TaskStatus.Done,
      title: "Finished task",
    }),
  ],
  readableProjectIds: [website.id],
  writableProjectIds: [],
  members: [],
  today: "2026-10-11",
};

const noRights = { customerWide: false, projectIds: [] };
const files: FilesViewModel = {
  projects: [],
  read: { customerWide: false, projectIds: [website.id] },
  write: noRights,
  remove: noRights,
  members: [],
};

const hours: HoursViewModel = {
  canManage: false,
  writableProjectIds: [website.id],
  bookedMinutesByTaskId: {},
  today: "2026-10-11",
  hours: {
    balance: null,
    purchases: [],
    allocations: [],
    projects: [
      {
        projectId: website.id,
        title: website.title,
        status: ProjectStatus.Active,
        allocatedMinutes: 60,
        usedMinutes: 0,
        goodwillMinutes: 0,
        remainingMinutes: 60,
        releasableMinutes: 60,
      },
    ],
  },
};

function feedback(
  overrides: Partial<FeedbackRoundsViewModel> = {},
): FeedbackRoundsViewModel {
  return feedbackRoundsViewModelFixture(
    { projectId: website.id, ...overrides },
    {
      projectId: website.id,
      rounds: [feedbackRoundSummaryFixture({ unread: true })],
      canHandOver: false,
    },
  );
}

function renderAreas(
  feedbackViewModel: FeedbackRoundsViewModel = feedback(),
  taskModel = tasks,
) {
  return render(
    <ProjectAreas
      content={content}
      customerId={TEST_CUSTOMER_ID}
      feedback={feedbackViewModel}
      feedbackContent={getCrmFeedbackRoundsDictionary("de")}
      files={files}
      filesContent={getCrmFilesDictionary("de")}
      hours={hours}
      hoursContent={getCrmHoursDictionary("de")}
      locale="de"
      project={project}
      tasks={taskModel}
      tasksContent={getCrmTasksDictionary("de")}
    />,
  );
}

function selectedTab() {
  return screen.getByRole("tab", { selected: true });
}

describe("ProjectAreas", () => {
  beforeAll(() => {
    // jsdom has no layout; the phase scale scrolls its current step into view.
    Element.prototype.scrollIntoView = vi.fn();
  });
  beforeEach(() => {
    window.history.replaceState(null, "", "/de/crm");
    navigation.replace.mockReset();
    vi.mocked(feedbackRoundsApiService.markRead).mockClear();
  });
  afterEach(cleanup);

  it("shows the readable areas in order of daily use and opens tasks first", () => {
    renderAreas();

    const tabs = within(
      screen.getByRole("tablist", {
        name: formatMessage(areas.label, { project: "Website" }),
      }),
    ).getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAccessibleName(
      formatMessage(areas.openCount, { area: areas.tasks, count: "1" }),
    );
    expect(tabs[1]).toHaveAccessibleName(areas.files);
    expect(tabs[2]).toHaveAccessibleName(
      formatMessage(areas.withNew, { area: areas.feedback }),
    );
    expect(tabs[3]).toHaveAccessibleName(areas.hours);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: /Zeit buchen:/ })).toBeVisible();
  });

  it("falls back from an unknown or unreadable area", () => {
    window.history.replaceState(null, "", "/de/crm?area=line-items");
    renderAreas();
    expect(selectedTab()).toHaveAccessibleName(
      formatMessage(areas.openCount, { area: areas.tasks, count: "1" }),
    );
    cleanup();

    window.history.replaceState(null, "", "/de/crm?area=bogus");
    renderAreas();
    expect(selectedTab()).toHaveAccessibleName(
      formatMessage(areas.openCount, { area: areas.tasks, count: "1" }),
    );
  });

  it("writes the area to the URL without a server roundtrip", () => {
    renderAreas();

    fireEvent.click(screen.getByRole("tab", { name: /^Feedback/ }));

    expect(new URLSearchParams(window.location.search).get("area")).toBe(
      "feedback",
    );
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: /^Feedback/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("keeps the task area mounted until all status requests settle", async () => {
    const first = Promise.withResolvers<void>();
    const second = Promise.withResolvers<void>();
    const change = vi.mocked(tasksApiService.changeTaskStatus);
    change
      .mockImplementationOnce(async () => {
        await first.promise;
        return {
          ok: true,
          task: taskFixture({ status: TaskStatus.InProgress }),
        };
      })
      .mockImplementationOnce(async () => {
        await second.promise;
        throw new Error("Offline");
      });
    renderAreas(feedback(), {
      ...tasks,
      writableProjectIds: [website.id],
      tasks: ["Alpha", "Beta"].map((title) =>
        taskFixture({ id: title, title, projectId: website.id }),
      ),
    });
    const target = screen.getByRole("tab", { name: /^Feedback/ });
    for (const name of ["Alpha", "Beta"]) {
      fireEvent.click(
        screen.getByRole("button", {
          name: new RegExp("^Status von .*" + name),
        }),
      );
      fireEvent.click(screen.getByRole("option", { name: "In Arbeit" }));
    }
    expect(target).toBeDisabled();
    fireEvent.click(target);
    expect(selectedTab()).toHaveAccessibleName(/^Aufgaben/);
    first.resolve();
    await screen.findByText(/Alpha.*in arbeit/);
    expect(target).toBeDisabled();
    second.resolve();
    await screen.findByText(/Beta.*konnte nicht/);
    expect(change).toHaveBeenCalledTimes(2);
    expect(target).toBeEnabled();
    fireEvent.click(target);
    expect(selectedTab()).toBe(target);
  });

  it("keeps feedback mounted through a failed status change and then unlocks", async () => {
    const response = Promise.withResolvers<void>();
    const change = vi.mocked(feedbackRoundsApiService.changeStatus);
    change.mockImplementationOnce(async () => {
      await response.promise;
      return { ok: false, code: FeedbackRoundErrorCode.Internal };
    });
    renderAreas(
      feedback({
        detail: feedbackRoundDetailFixture({ projectId: website.id }),
      }),
    );
    const target = screen.getByRole("tab", { name: /^Aufgaben/ });
    const start = screen.getByRole("button", { name: "Umsetzung starten" });
    fireEvent.click(start);
    expect(target).toBeDisabled();
    fireEvent.click(target);
    fireEvent.click(start);
    expect(change).toHaveBeenCalledTimes(1);
    expect(selectedTab()).toHaveAccessibleName(/^Feedback/);
    response.resolve();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      getCrmFeedbackRoundsDictionary("de").processingErrors.internal,
    );
    expect(target).toBeEnabled();
    fireEvent.click(target);
    expect(selectedTab()).toBe(target);
  });

  it("restores the project file filter after leaving the tab", async () => {
    const labels = getCrmFilesDictionary("de");
    renderAreas();
    const openFiles = () =>
      fireEvent.click(screen.getByRole("tab", { name: areas.files }));
    openFiles();
    fireEvent.click(
      await screen.findByRole("button", { name: labels.toolbar.kind }),
    );
    fireEvent.click(
      screen.getByRole("option", { name: labels.kinds[AssetKind.Image] }),
    );
    fireEvent.click(screen.getByRole("tab", { name: /^Aufgaben/ }));
    vi.mocked(filesApiService.listFiles).mockClear();
    openFiles();
    await waitFor(() =>
      expect(filesApiService.listFiles).toHaveBeenCalledWith(
        TEST_CUSTOMER_ID,
        expect.objectContaining({
          assetKind: AssetKind.Image,
          projectId: website.id,
        }),
      ),
    );
  });

  it("keeps closed tasks visible across area changes", () => {
    renderAreas();
    fireEvent.click(
      screen.getByRole("button", {
        name: getCrmTasksDictionary("de").section.showClosedOne,
      }),
    );
    fireEvent.click(screen.getByRole("tab", { name: /^Feedback/ }));
    fireEvent.click(screen.getByRole("tab", { name: /^Aufgaben/ }));
    expect(screen.getByText("Finished task")).toBeVisible();
  });

  it.each(["", "&area=files&area=tasks"])(
    "opens the requested round and links back to feedback for %s",
    async (suffix) => {
      window.history.replaceState(
        null,
        "",
        "/de/crm?cockpit=" +
          TEST_CUSTOMER_ID +
          "&project=" +
          website.id +
          "&feedbackRound=round" +
          suffix,
      );
      renderAreas(
        feedback({
          detail: feedbackRoundDetailFixture({ projectId: website.id }),
        }),
      );

      expect(screen.getByRole("tab", { name: /^Feedback/ })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      const back = new URL(
        screen.getByRole("link", { name: "Alle Runden" }).getAttribute("href")!,
        window.location.origin,
      );
      expect(back.searchParams.get("area")).toBe("feedback");
      expect(back.searchParams.has("feedbackRound")).toBe(false);
      await waitFor(() =>
        expect(feedbackRoundsApiService.markRead).toHaveBeenCalled(),
      );
    },
  );

  it("does not mount the round detail while another area is open", () => {
    window.history.replaceState(null, "", "/de/crm?area=tasks");
    // Same feedback with detail; the positive control is the test above.
    renderAreas(
      feedback({
        detail: feedbackRoundDetailFixture({ projectId: website.id }),
      }),
    );

    expect(feedbackRoundsApiService.markRead).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: /^Aufgaben/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
