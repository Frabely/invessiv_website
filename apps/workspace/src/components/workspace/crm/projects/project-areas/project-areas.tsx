"use client";

import { type ReactNode, useId, useState } from "react";
import { faCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { TabList } from "@invessiv/ui";
import {
  COCKPIT_PROJECT_AREA_VALUES,
  CockpitProjectArea,
} from "@/common/constants/crm/cockpit-project-areas";
import { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";
import { CustomerListQueryParam } from "@/common/constants/crm/list/customer-list-query-params";
import type { CrmCockpitAreasDictionary } from "@/common/contracts/crm/crm-cockpit-areas-dictionary";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import type { FeedbackRoundsViewModel } from "@/common/contracts/crm/feedback-rounds-view-model";
import type { CustomerFilesFilter } from "@/common/contracts/crm/files/customer-files-filter";
import type { FilesViewModel } from "@/common/contracts/crm/files/files-view-model";
import type { HoursViewModel } from "@/common/contracts/crm/hours/hours-view-model";
import type { OnboardingViewModel } from "@/common/contracts/crm/onboarding/onboarding-view-model";
import type { ProjectLineItemsViewModel } from "@/common/contracts/crm/project-line-items-view-model";
import type { CrmQuestionnaireErrorsDictionary } from "@/common/contracts/crm/questionnaire/crm-questionnaire-errors-dictionary";
import type { TasksViewModel } from "@/common/contracts/crm/tasks-view-model";
import { readCockpitProjectArea } from "@/common/patterns/crm/customer-dialog-query";
import { resolveCockpitProjectArea } from "@/common/patterns/crm/resolve-cockpit-project-area";
import { taskDueStateService } from "@/common/patterns/tasks/task-due-state";
import type { Locale } from "@/config/i18n";
import { useUrlSearch } from "@/hooks/shared/use-url-search";
import type {
  CrmCockpitDictionary,
  CrmFeedbackRoundsDictionary,
  CrmFilesDictionary,
  CrmHoursDictionary,
  CrmOnboardingDictionary,
  CrmProjectLineItemsDictionary,
  CrmTasksDictionary,
} from "@/i18n/dictionaries/workspace/crm";
import { CustomerFilesSection } from "@/components/workspace/crm/files/customer-files-section/customer-files-section";
import { ProjectFeedbackSection } from "@/components/workspace/crm/feedback-rounds/project-feedback-section/project-feedback-section";
import { ProjectHoursCanvas } from "@/components/workspace/crm/hours/project-hours-canvas/project-hours-canvas";
import { ProjectOnboardingSection } from "@/components/workspace/crm/onboarding/project/project-onboarding-section/project-onboarding-section";
import { ProjectLineItemsSection } from "@/components/workspace/crm/projects/project-line-items-section/project-line-items-section";
import { ProjectTasksSection } from "@/components/workspace/crm/tasks/project-tasks-section/project-tasks-section";
import styles from "./project-areas.module.css";

// Stable reference: useUrlSearch resubscribes when its options change.
const AREA_PARAMS = [CustomerListQueryParam.ProjectArea] as const;

export type ProjectAreasProps = {
  content: CrmCockpitDictionary;
  customerId: string;
  locale: Locale;
  project: CockpitProjectDto;
  tasks?: TasksViewModel;
  tasksContent?: CrmTasksDictionary;
  files?: FilesViewModel;
  filesContent?: CrmFilesDictionary;
  filesRevision?: number;
  onFilesChangedAction?: () => void;
  hours?: HoursViewModel;
  hoursContent?: CrmHoursDictionary;
  projectLineItems?: ProjectLineItemsViewModel;
  projectLineItemsContent?: CrmProjectLineItemsDictionary;
  /** Already narrowed to this project by the caller. */
  feedback?: FeedbackRoundsViewModel;
  feedbackContent?: CrmFeedbackRoundsDictionary;
  /** Already narrowed to this project by the caller. */
  onboarding?: OnboardingViewModel;
  onboardingContent?: CrmOnboardingDictionary;
  questionnaireErrors?: CrmQuestionnaireErrorsDictionary;
};

const AREA_TEXT: Record<
  CockpitProjectArea,
  (areas: CrmCockpitAreasDictionary) => string
> = {
  [CockpitProjectArea.Tasks]: (areas) => areas.tasks,
  [CockpitProjectArea.Files]: (areas) => areas.files,
  [CockpitProjectArea.Feedback]: (areas) => areas.feedback,
  [CockpitProjectArea.Onboarding]: (areas) => areas.onboarding,
  [CockpitProjectArea.Hours]: (areas) => areas.hours,
  [CockpitProjectArea.LineItems]: (areas) => areas.lineItems,
};

/**
 * The work areas of one project as tabs, ordered by daily use. Only the open area is mounted, so
 * what an area does on display (marking a feedback round read) only happens when it is visible.
 */
export function ProjectAreas({
  content,
  customerId,
  locale,
  project,
  tasks,
  tasksContent,
  files,
  filesContent,
  filesRevision = 0,
  onFilesChangedAction,
  hours,
  hoursContent,
  projectLineItems,
  projectLineItemsContent,
  feedback,
  feedbackContent,
  onboarding,
  onboardingContent,
  questionnaireErrors,
}: ProjectAreasProps) {
  const areas = content.projects.areas;
  const idPrefix = useId();
  const [pendingChanges, setPendingChanges] = useState(0);
  const closedTasksState = useState(false);
  const fileFilterState = useState<CustomerFilesFilter>({
    projectId: project.id,
    search: "",
  });
  const { search, replace } = useUrlSearch({ localParams: AREA_PARAMS });
  const areaValues = new URLSearchParams(search).getAll(
    CustomerListQueryParam.ProjectArea,
  );
  const projectTasks =
    tasks && tasks.readableProjectIds.includes(project.id)
      ? tasks.tasks.filter((task) => task.projectId === project.id)
      : null;
  const openTasks =
    tasks && projectTasks
      ? taskDueStateService.summarize(projectTasks, tasks.today).open
      : 0;
  const hasNewFeedback = Boolean(
    feedback?.overview.rounds.some((round) => round.unread),
  );

  // Different task rows can save concurrently. Keep the panel and its live region mounted.
  function trackStatusChange(request: Promise<void>) {
    setPendingChanges((count) => count + 1);
    const release = () => setPendingChanges((count) => count - 1);
    void request.then(release, release);
  }

  function selectArea(area: CockpitProjectArea) {
    replace((params) => params.set(CustomerListQueryParam.ProjectArea, area));
  }

  function tabLabel(area: CockpitProjectArea): {
    label: ReactNode;
    accessibleName?: string;
  } {
    const text = AREA_TEXT[area](areas);
    if (area === CockpitProjectArea.Tasks && openTasks > 0)
      return {
        label: (
          <>
            {text}
            <span aria-hidden="true" className={styles.tabCount}>
              {openTasks}
            </span>
          </>
        ),
        accessibleName: formatMessage(areas.openCount, {
          area: text,
          count: String(openTasks),
        }),
      };
    if (area === CockpitProjectArea.Feedback && hasNewFeedback)
      return {
        label: (
          <>
            {text}
            <span aria-hidden="true" className={styles.tabNew}>
              <FontAwesomeIcon icon={faCircle} />
              {areas.newBadge}
            </span>
          </>
        ),
        accessibleName: formatMessage(areas.withNew, {
          area: text,
        }),
      };
    return { label: text };
  }

  return (
    <ProjectHoursCanvas
      content={hoursContent}
      customerId={customerId}
      hours={hours}
      locale={locale}
      projectId={project.id}
      sectionVariant={CollapsibleSectionVariant.Panel}
      tasks={tasks}
    >
      {({ taskHours, hoursSection }) => {
        const panels: Partial<Record<CockpitProjectArea, () => ReactNode>> = {};
        if (tasks && projectTasks && tasksContent)
          panels[CockpitProjectArea.Tasks] = () => (
            <ProjectTasksSection
              trackStatusChangeAction={trackStatusChange}
              closedTasksState={closedTasksState}
              canWrite={tasks.writableProjectIds.includes(project.id)}
              content={tasksContent}
              hours={taskHours}
              locale={locale}
              members={tasks.members}
              projectId={project.id}
              tasks={projectTasks}
              today={tasks.today}
              variant={CollapsibleSectionVariant.Panel}
            />
          );
        if (files && filesContent && files.read.projectIds.includes(project.id))
          panels[CockpitProjectArea.Files] = () => (
            <CustomerFilesSection
              filterState={fileFilterState}
              content={filesContent}
              customerId={customerId}
              locale={locale}
              onChangedAction={onFilesChangedAction ?? (() => undefined)}
              projectId={project.id}
              revision={filesRevision}
              variant={CollapsibleSectionVariant.Panel}
              viewModel={files}
            />
          );
        if (feedback && feedbackContent && filesContent)
          panels[CockpitProjectArea.Feedback] = () => (
            <ProjectFeedbackSection
              trackStatusChangeAction={trackStatusChange}
              content={feedbackContent}
              customerId={customerId}
              filesContent={filesContent}
              locale={locale}
              variant={CollapsibleSectionVariant.Panel}
              viewModel={feedback}
            />
          );
        if (onboarding && onboardingContent && questionnaireErrors)
          panels[CockpitProjectArea.Onboarding] = () => (
            <ProjectOnboardingSection
              content={onboardingContent}
              kitErrors={questionnaireErrors}
              labelCollapse={formatMessage(content.collapse.collapse, {
                section: onboardingContent.project.title,
              })}
              labelExpand={formatMessage(content.collapse.expand, {
                section: onboardingContent.project.title,
              })}
              locale={locale}
              variant={CollapsibleSectionVariant.Panel}
              viewModel={onboarding}
            />
          );
        if (hoursSection !== null)
          panels[CockpitProjectArea.Hours] = () => hoursSection;
        if (
          projectLineItems &&
          projectLineItemsContent &&
          projectLineItems.readableProjectIds.includes(project.id)
        )
          panels[CockpitProjectArea.LineItems] = () => (
            <ProjectLineItemsSection
              blockers={
                projectLineItems.assignmentBlockersByProjectId[project.id]
              }
              canWrite={projectLineItems.writableProjectIds.includes(
                project.id,
              )}
              catalogHref={projectLineItems.catalogHref}
              content={projectLineItemsContent}
              locale={locale}
              projectId={project.id}
              services={projectLineItems.services.filter(
                (service) => service.projectId === project.id,
              )}
              templates={projectLineItems.assignableTemplates}
              value={
                projectLineItems.valuesByProjectId[project.id] ?? {
                  oneTimeCents: 0,
                  monthlyCents: 0,
                }
              }
              variant={CollapsibleSectionVariant.Panel}
            />
          );

        const available = COCKPIT_PROJECT_AREA_VALUES.filter(
          (area) => panels[area] !== undefined,
        );
        const active = resolveCockpitProjectArea({
          requested: readCockpitProjectArea({
            [CustomerListQueryParam.ProjectArea]:
              areaValues.length === 1 ? areaValues[0] : undefined,
          }),
          available,
          roundRequested: Boolean(feedback?.detail),
        });
        if (!active) return null;
        const tabId = (area: CockpitProjectArea) => `${idPrefix}-tab-${area}`;
        const panelId = (area: CockpitProjectArea) =>
          `${idPrefix}-panel-${area}`;

        return (
          <div className={styles.areas}>
            <TabList
              activeValue={active}
              disabled={pendingChanges > 0}
              ariaLabel={formatMessage(areas.label, { project: project.title })}
              items={available.map((area) => ({
                value: area,
                id: tabId(area),
                panelId: panelId(area),
                ...tabLabel(area),
              }))}
              onSelectAction={selectArea}
            />
            {available.map((area) => (
              <div
                aria-labelledby={tabId(area)}
                className={styles.panel}
                hidden={area !== active}
                id={panelId(area)}
                key={area}
                role="tabpanel"
              >
                {area === active ? panels[area]?.() : null}
              </div>
            ))}
          </div>
        );
      }}
    </ProjectHoursCanvas>
  );
}
