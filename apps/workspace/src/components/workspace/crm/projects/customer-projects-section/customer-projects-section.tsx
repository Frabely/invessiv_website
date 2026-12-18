"use client";

import { useId, useState } from "react";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ProjectDto } from "@invessiv/common/contracts/crm/project.dto";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import type { WorkspaceMemberDto } from "@invessiv/common/contracts/auth/workspace-member.dto";
import { ButtonSize } from "@invessiv/common/constants/ui/button-sizes";
import { ButtonVariant } from "@invessiv/common/constants/ui/button-variants";
import { ButtonControl, PrimaryCtaButton } from "@invessiv/ui";
import type { ProjectLineItemsViewModel } from "@/common/contracts/crm/project-line-items-view-model";
import type { TasksViewModel } from "@/common/contracts/crm/tasks-view-model";
import type { Locale } from "@/config/i18n";
import type {
  CrmCockpitDictionary,
  CrmFeedbackRoundsDictionary,
  CrmFilesDictionary,
  CrmHoursDictionary,
  CrmOnboardingDictionary,
  CrmProjectLineItemsDictionary,
  CrmTasksDictionary,
} from "@/i18n/dictionaries/workspace/crm";
import type { OnboardingViewModel } from "@/common/contracts/crm/onboarding/onboarding-view-model";
import type { FeedbackRoundsViewModel } from "@/common/contracts/crm/feedback-rounds-view-model";
import { useCockpitSelection } from "@/hooks/workspace/crm/use-cockpit-selection";
import { ProjectEditorDialog } from "@/components/workspace/crm/projects/project-editor-dialog/project-editor-dialog";
import { ProjectOverview } from "@/components/workspace/crm/projects/project-overview/project-overview";
import { ProjectSwitcherTabs } from "@/components/workspace/crm/projects/project-switcher-tabs/project-switcher-tabs";
import type { FilesViewModel } from "@/common/contracts/crm/files/files-view-model";
import type { HoursViewModel } from "@/common/contracts/crm/hours/hours-view-model";
import type { CrmQuestionnaireErrorsDictionary } from "@/common/contracts/crm/questionnaire/crm-questionnaire-errors-dictionary";
import { ProjectAreas } from "@/components/workspace/crm/projects/project-areas/project-areas";
import styles from "./customer-projects-section.module.css";

type EditorState = {
  project: ProjectDto | null;
  nextCurrentStep?: string;
  key: number;
};

type CustomerProjectsSectionProps = {
  content: CrmCockpitDictionary;
  customerId: string;
  canWrite: boolean;
  locale: Locale;
  projects: readonly CockpitProjectDto[];
  accessMembers?: readonly WorkspaceMemberDto[];
  ownerHasAccess?: Readonly<Record<string, boolean>>;
  onGrantAccessAction?: (memberId: string) => void;
  /** Absent when the actor may not read project line items anywhere; the area is then not shown. */
  projectLineItems?: ProjectLineItemsViewModel;
  projectLineItemsContent?: CrmProjectLineItemsDictionary;
  /** Absent when the actor may not read tasks anywhere; the area is then not shown. */
  tasks?: TasksViewModel;
  tasksContent?: CrmTasksDictionary;
  /** Absent without `files.read` anywhere; a project outside `read.projectIds` shows no files. */
  files?: FilesViewModel;
  filesContent?: CrmFilesDictionary;
  filesRevision?: number;
  onFilesChangedAction?: () => void;
  /** Absent without `hours.read` anywhere on the customer; a project outside its list shows no hours. */
  hours?: HoursViewModel;
  hoursContent?: CrmHoursDictionary;
  /** Project tab from the URL; an unknown or foreign id falls back to the first project. */
  selectedProjectId?: string | null;
  /** Rounds of the open tab; absent without `projects.read` there, the section then does not exist. */
  feedback?: FeedbackRoundsViewModel;
  feedbackContent?: CrmFeedbackRoundsDictionary;
  /** Onboarding of the open tab; absent without `projects.read` there, the section then does not exist. */
  onboarding?: OnboardingViewModel;
  onboardingContent?: CrmOnboardingDictionary;
  /** Error texts of the questionnaire kit, which a start of an onboarding can answer with. */
  questionnaireErrors?: CrmQuestionnaireErrorsDictionary;
};

/** Project context rendered inside the existing customer cockpit, not as a second detail view. */
export function CustomerProjectsSection({
  content,
  customerId,
  canWrite,
  locale,
  projects,
  accessMembers,
  ownerHasAccess,
  onGrantAccessAction,
  projectLineItems,
  projectLineItemsContent,
  tasks,
  tasksContent,
  files,
  filesContent,
  filesRevision = 0,
  onFilesChangedAction,
  hours,
  hoursContent,
  selectedProjectId: requestedProjectId = null,
  feedback,
  feedbackContent,
  onboarding,
  onboardingContent,
  questionnaireErrors,
}: CustomerProjectsSectionProps) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const selection = useCockpitSelection(customerId);
  const selectedProjectId = requestedProjectId ?? projects[0]?.id ?? null;
  const activeProject =
    projects.find((project) => project.id === selectedProjectId) ??
    projects[0] ??
    null;
  const activeProjectDetails = activeProject?.project ?? null;
  const headingId = useId();
  const tabIdPrefix = useId();
  const panelId = useId();
  const tabIdFor = (projectId: string) => `${tabIdPrefix}-${projectId}`;
  const activeOwner = accessMembers?.find(
    (member) => member.id === activeProjectDetails?.ownerMemberId,
  );
  // Rounds of a tab that is still loading are never shown under another project.
  const activeFeedback =
    feedback && feedback.projectId === activeProject?.id ? feedback : null;
  const activeOnboarding =
    onboarding && onboarding.projectId === activeProject?.id
      ? onboarding
      : null;

  function selectProject(projectId: string) {
    selection.select({ projectId });
  }

  function openEditor(project: ProjectDto | null, nextCurrentStep?: string) {
    setEditor({ project, nextCurrentStep, key: (editor?.key ?? 0) + 1 });
  }

  return (
    <section aria-labelledby={headingId} className={styles.projects}>
      <h2 className="sr-only" id={headingId}>
        {content.sections.projects}
      </h2>
      {projects.length > 0 ? (
        <div className={styles.tabBar}>
          <ProjectSwitcherTabs
            activeProjectId={activeProject?.id ?? null}
            onSelectAction={selectProject}
            panelId={panelId}
            projects={projects}
            statusLabels={content.projects.status}
            tabIdForAction={tabIdFor}
            tabsLabel={content.projects.tabsLabel}
          />
          {canWrite ? (
            <span className={styles.createAction}>
              <ButtonControl
                aria-label={content.projects.create}
                onClick={() => openEditor(null)}
                size={ButtonSize.Icon}
                title={content.projects.create}
                type="button"
                variant={ButtonVariant.Quiet}
              >
                <FontAwesomeIcon aria-hidden="true" icon={faPlus} />
              </ButtonControl>
            </span>
          ) : null}
        </div>
      ) : null}
      {activeProject ? (
        <div
          aria-labelledby={tabIdFor(activeProject.id)}
          className={styles.projectCanvas}
          id={panelId}
          role="tabpanel"
        >
          <ProjectOverview
            content={content}
            onEditAction={canWrite ? openEditor : undefined}
            onGrantAccessAction={onGrantAccessAction}
            owner={activeOwner}
            ownerWithoutAccess={ownerHasAccess?.[activeProject.id] === false}
            project={activeProjectDetails}
            roundProgress={activeFeedback?.roundProgress}
            title={activeProject.title}
          />
          <ProjectAreas
            content={content}
            customerId={customerId}
            feedback={activeFeedback ?? undefined}
            feedbackContent={feedbackContent}
            files={files}
            filesContent={filesContent}
            filesRevision={filesRevision}
            hours={hours}
            hoursContent={hoursContent}
            key={activeProject.id}
            locale={locale}
            onboarding={activeOnboarding ?? undefined}
            onboardingContent={onboardingContent}
            onFilesChangedAction={onFilesChangedAction}
            project={activeProject}
            projectLineItems={projectLineItems}
            projectLineItemsContent={projectLineItemsContent}
            questionnaireErrors={questionnaireErrors}
            tasks={tasks}
            tasksContent={tasksContent}
          />
        </div>
      ) : (
        <div className={styles.emptyState}>
          <p className={styles.empty}>{content.projects.empty}</p>
          {canWrite ? (
            <PrimaryCtaButton onClick={() => openEditor(null)} type="button">
              <FontAwesomeIcon aria-hidden="true" icon={faPlus} />
              {content.projects.create}
            </PrimaryCtaButton>
          ) : null}
        </div>
      )}
      {editor ? (
        <ProjectEditorDialog
          content={content.projects}
          customerId={customerId}
          key={editor.key}
          nextCurrentStep={editor.nextCurrentStep}
          runningFeedbackRound={
            activeFeedback && activeFeedback.projectId === editor.project?.id
              ? activeFeedback.roundProgress.activeRoundNumber
              : null
          }
          onCloseAction={() => setEditor(null)}
          project={editor.project}
        />
      ) : null}
    </section>
  );
}
