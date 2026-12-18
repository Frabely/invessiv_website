"use client";

import { CustomerServiceRequestsSection } from "@/components/workspace/crm/service-requests/customer-service-requests-section/customer-service-requests-section";
import type { ServiceRequestsViewModel } from "@/common/contracts/crm/service-requests-view-model";
import type { CrmServiceRequestsDictionary } from "@/i18n/dictionaries/workspace/crm";
import { useId, useState } from "react";
import {
  faArrowRight,
  faEnvelope,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { CustomerCockpitDto } from "@invessiv/common/contracts/crm/customer-cockpit.dto";
import type { PortalAccessDto } from "@invessiv/common/contracts/crm/portal-access.dto";
import type { InternalConversationDto } from "@invessiv/common/contracts/crm/internal-conversation.dto";
import { CustomerConversation } from "@/components/workspace/crm/messages/customer-conversation/customer-conversation";
import { describeUnreadBadge } from "@/common/patterns/crm/describe-unread-badge";
import { PortalAccessSection } from "@/components/workspace/crm/portal-access/portal-access-section/portal-access-section";
import type { AccessScopeEntryDto } from "@invessiv/common/contracts/auth/access-scope-entry.dto";
import type { AccessProjectOptionDto } from "@invessiv/common/contracts/auth/access-project-option.dto";
import type { RoleAssignmentOptionDto } from "@invessiv/common/contracts/auth/role-assignment-option.dto";
import type { WorkspaceMemberDto } from "@invessiv/common/contracts/auth/workspace-member.dto";
import { CustomerProjectsSection } from "@/components/workspace/crm/projects/customer-projects-section/customer-projects-section";
import { CustomerAccessSection } from "@/components/workspace/crm/detail/customer-access-section/customer-access-section";
import { ChatDock, QuaternaryCta, SecondaryCtaLink } from "@invessiv/ui";
import { ButtonSize } from "@invessiv/common/constants/ui/button-sizes";
import { OwnerWithoutAccessBadge } from "@/components/workspace/crm/shared/owner-without-access-badge/owner-without-access-badge";
import { CustomerStatusBadge } from "@/components/workspace/crm/list/customer-status-badge/customer-status-badge";
import { formatCustomerNumber } from "@invessiv/common/patterns/crm/format-customer-number";
import type {
  CrmAccessDictionary,
  CrmCockpitDictionary,
  CrmCredentialsDictionary,
  CrmHoursDictionary,
  CrmFilesDictionary,
  CrmMessagesDictionary,
  CrmPortalAccessDictionary,
  CrmProjectLineItemsDictionary,
  CrmTasksDictionary,
  CrmFeedbackRoundsDictionary,
  CrmOnboardingDictionary,
} from "@/i18n/dictionaries/workspace/crm";
import type { SettingsPermissionsDictionary } from "@/i18n/dictionaries/workspace/settings";
import type { ProjectLineItemsViewModel } from "@/common/contracts/crm/project-line-items-view-model";
import type { FeedbackRoundsViewModel } from "@/common/contracts/crm/feedback-rounds-view-model";
import type { OnboardingViewModel } from "@/common/contracts/crm/onboarding/onboarding-view-model";
import type { OpenFeedbackKpiViewModel } from "@/common/contracts/crm/open-feedback-kpi-view-model";
import { useCockpitSelection } from "@/hooks/workspace/crm/use-cockpit-selection";
import Link from "next/link";
import type { TasksViewModel } from "@/common/contracts/crm/tasks-view-model";
import type { CredentialsViewModel } from "@/common/contracts/crm/credentials/credentials-view-model";
import type { HoursViewModel } from "@/common/contracts/crm/hours/hours-view-model";
import { CustomerHoursSection } from "@/components/workspace/crm/hours/customer-hours-section/customer-hours-section";
import { formatDuration } from "@invessiv/common/patterns/time/format-duration";
import type { FilesViewModel } from "@/common/contracts/crm/files/files-view-model";
import { CustomerCredentialsSection } from "@/components/workspace/crm/credentials/customer-credentials-section/customer-credentials-section";
import { CustomerFilesSection } from "@/components/workspace/crm/files/customer-files-section/customer-files-section";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import type { Locale } from "@/config/i18n";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { formatEuroCents } from "@/lib/workspace/crm/format-service-price";
import { taskDueStateService } from "@/common/patterns/tasks/task-due-state";
import { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";
import styles from "./customer-cockpit-view.module.css";
import type { CrmQuestionnaireErrorsDictionary } from "@/common/contracts/crm/questionnaire/crm-questionnaire-errors-dictionary";

type CustomerCockpitViewProps = {
  accessContent?: CrmAccessDictionary;
  accessProjects?: readonly AccessProjectOptionDto[];
  accessRoles?: readonly RoleAssignmentOptionDto[];
  accessScopes?: readonly AccessScopeEntryDto[];
  accessMembers?: readonly WorkspaceMemberDto[];
  content: CrmCockpitDictionary;
  /** Undefined without `chat.read` on the customer: the dock is then not rendered at all. */
  conversation?: InternalConversationDto | null;
  /** True only with `chat.redact`. */
  canRedactConversation?: boolean;
  canWriteConversation?: boolean;
  messagesContent?: CrmMessagesDictionary;
  viewerMemberId: string;
  customer: CustomerCockpitDto;
  /** Absent without `credentials.read` in any scope of the customer; the area then does not exist. */
  credentials?: CredentialsViewModel;
  credentialsContent?: CrmCredentialsDictionary;
  /** Absent without `hours.read` anywhere on the customer; the area then does not exist. */
  hours?: HoursViewModel;
  hoursContent?: CrmHoursDictionary;
  serviceRequests?: ServiceRequestsViewModel;
  serviceRequestsContent?: CrmServiceRequestsDictionary;
  /** Shared line item labels for the request dialogs; passed together with `serviceRequests`. */
  serviceRequestLineItemsContent?: CrmProjectLineItemsDictionary;
  /** Absent without `files.read` in any scope of the customer; the area then does not exist. */
  files?: FilesViewModel;
  filesContent?: CrmFilesDictionary;
  isWorkspaceOwner?: boolean;
  portalHref?: string;
  customerOwnerHasAccess?: boolean;
  customerOwnerMemberId?: string;
  locale: Locale;
  canWriteProjects?: boolean;
  projects?: CockpitProjectDto[] | null;
  permissionsContent?: SettingsPermissionsDictionary;
  projectOwnerHasAccess?: Readonly<Record<string, boolean>>;
  projectLineItems?: ProjectLineItemsViewModel;
  projectLineItemsContent?: CrmProjectLineItemsDictionary;
  rolesHref?: string;
  /** False inside the dialog, whose chrome already names the customer. */
  showHeading?: boolean;
  /** Rounds the team is on turn in; absent without a readable project of the customer. */
  openFeedback?: OpenFeedbackKpiViewModel;
  tasks?: TasksViewModel;
  tasksContent?: CrmTasksDictionary;
  /** Project tab from the URL. */
  selectedProjectId?: string | null;
  /** Rounds of the open project tab; absent without `projects.read` there. */
  feedback?: FeedbackRoundsViewModel;
  feedbackContent?: CrmFeedbackRoundsDictionary;
  onboarding?: OnboardingViewModel;
  onboardingContent?: CrmOnboardingDictionary;
  questionnaireErrors?: CrmQuestionnaireErrorsDictionary;
  portalAccess?: PortalAccessDto;
  portalAccessContent?: CrmPortalAccessDictionary;
};

/** The shared customer detail content for the CRM dialog and future dashboard view. */
export function CustomerCockpitView({
  accessContent,
  accessMembers,
  accessProjects,
  accessRoles,
  accessScopes,
  content,
  conversation,
  canRedactConversation = false,
  canWriteConversation = false,
  messagesContent,
  viewerMemberId,
  customer,
  credentials,
  credentialsContent,
  hours,
  hoursContent,
  serviceRequests,
  serviceRequestsContent,
  serviceRequestLineItemsContent,
  files,
  filesContent,
  isWorkspaceOwner = false,
  portalHref,
  customerOwnerHasAccess,
  customerOwnerMemberId,
  locale,
  canWriteProjects = false,
  projects = null,
  permissionsContent,
  projectOwnerHasAccess,
  projectLineItems,
  projectLineItemsContent,
  rolesHref,
  showHeading = true,
  openFeedback,
  tasks,
  tasksContent,
  selectedProjectId,
  feedback,
  feedbackContent,
  onboarding,
  onboardingContent,
  questionnaireErrors,
  portalAccess,
  portalAccessContent,
}: CustomerCockpitViewProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [filesRevision, setFilesRevision] = useState(0);
  const bumpFilesRevision = () => setFilesRevision((current) => current + 1);
  const [requestedAccessMemberId, setRequestedAccessMemberId] = useState<
    string | null
  >(null);
  const collaborationLabelId = useId();
  const accessSecurityLabelId = useId();
  const canOpenAccessDialog = Boolean(
    accessContent &&
    accessMembers &&
    accessProjects &&
    accessRoles &&
    accessScopes &&
    permissionsContent &&
    rolesHref,
  );
  const canGrantCustomerOwnerAccess = Boolean(
    customerOwnerMemberId &&
    accessMembers?.some(
      (member) => member.id === customerOwnerMemberId && member.active,
    ),
  );
  const selection = useCockpitSelection(customer.id);
  const nextFeedbackRound = openFeedback?.next ?? null;
  const taskSummary = tasks
    ? taskDueStateService.summarize(tasks.tasks, tasks.today)
    : null;
  // Null without customer-wide read access: a project-bound reader gets no customer figure.
  const hoursBalance = hours?.hours.balance ?? null;

  return (
    <div className={styles.view}>
      <div className={styles.content}>
        <header className={styles.head}>
          {showHeading ? (
            <div className={styles.identity}>
              <span className={styles.number}>
                {formatCustomerNumber(customer.customerNumber)}
              </span>
              <h2 className={styles.customerName}>{customer.displayName}</h2>
            </div>
          ) : null}
          <dl className={styles.meta}>
            <div className={styles.metaItem}>
              <dt>{content.sections.status}</dt>
              <dd>
                <CustomerStatusBadge
                  label={content.status[customer.status]}
                  status={customer.status}
                />
              </dd>
            </div>
            <div className={styles.metaItem}>
              <dt>{content.sections.owner}</dt>
              <dd>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className={styles.metaIcon}
                  icon={faUserTie}
                />
                {customer.ownerDisplayName}
                {customerOwnerHasAccess === false &&
                customerOwnerMemberId &&
                canOpenAccessDialog ? (
                  <OwnerWithoutAccessBadge
                    content={content.ownerAccess}
                    onGrantAccessAction={
                      canGrantCustomerOwnerAccess
                        ? () =>
                            setRequestedAccessMemberId(customerOwnerMemberId)
                        : undefined
                    }
                  />
                ) : null}
              </dd>
            </div>
            <div className={styles.metaItem}>
              <dt>{content.sections.primaryContact}</dt>
              <dd>
                <FontAwesomeIcon
                  aria-hidden="true"
                  className={styles.metaIcon}
                  icon={faEnvelope}
                />
                <span>{customer.primaryContactName}</span>
                {customer.primaryContactEmail ? (
                  <a href={`mailto:${customer.primaryContactEmail}`}>
                    {customer.primaryContactEmail}
                  </a>
                ) : (
                  <span className={styles.empty}>{content.noEmail}</span>
                )}
              </dd>
            </div>
          </dl>
          <ul aria-label={content.kpis.label} className={styles.kpis}>
            {projectLineItems && projectLineItemsContent ? (
              <li className={styles.kpi}>
                <span className={styles.kpiLabel}>
                  {content.kpis.customerValue}
                </span>
                <span className={styles.kpiValue}>
                  {formatEuroCents(
                    projectLineItems.customerValue.oneTimeCents,
                    locale,
                  )}
                </span>
                <span className={styles.kpiNote}>
                  {content.kpis.oneTime}
                  {projectLineItems.customerValue.monthlyCents > 0
                    ? ` + ${formatEuroCents(projectLineItems.customerValue.monthlyCents, locale)} ${content.kpis.monthly}`
                    : null}
                </span>
              </li>
            ) : null}
            {taskSummary ? (
              <li className={styles.kpi}>
                <span className={styles.kpiLabel}>
                  {content.kpis.openTasks}
                </span>
                <span className={styles.kpiValue}>{taskSummary.open}</span>
                {taskSummary.overdue > 0 ? (
                  <span className={styles.kpiNote} data-tone="attention">
                    {formatMessage(content.kpis.overdueTasks, {
                      count: String(taskSummary.overdue),
                    })}
                  </span>
                ) : null}
              </li>
            ) : null}
            {hoursBalance && hoursContent ? (
              <li className={styles.kpi}>
                <span className={styles.kpiLabel}>
                  {content.kpis.hoursLeft}
                </span>
                <span className={styles.kpiValue}>
                  {formatDuration(hoursBalance.remainingMinutes)}
                </span>
                <span
                  className={styles.kpiNote}
                  data-tone={
                    hoursBalance.remainingMinutes < 0 ? "attention" : undefined
                  }
                >
                  {hoursBalance.remainingMinutes < 0
                    ? hoursContent.kpi.overdrawn
                    : formatMessage(hoursContent.kpi.free, {
                        duration: formatDuration(hoursBalance.freeMinutes),
                      })}
                </span>
              </li>
            ) : null}
            {openFeedback ? (
              <li className={styles.kpi}>
                <span className={styles.kpiLabel}>
                  {content.kpis.openFeedback}
                </span>
                <span className={styles.kpiValue}>
                  {openFeedback.openCount}
                </span>
                {openFeedback.unreadCount > 0 ? (
                  <span className={styles.kpiNote} data-tone="attention">
                    {formatMessage(content.kpis.newFeedback, {
                      count: String(openFeedback.unreadCount),
                    })}
                  </span>
                ) : null}
                {nextFeedbackRound ? (
                  <QuaternaryCta
                    arrow
                    className={styles.kpiAction}
                    href={selection.hrefFor({
                      projectId: nextFeedbackRound.projectId,
                      feedbackRoundId: nextFeedbackRound.roundId,
                    })}
                    linkComponent={Link}
                    linkComponentProps={{ scroll: false }}
                  >
                    {content.kpis.openNextRound}
                  </QuaternaryCta>
                ) : null}
              </li>
            ) : null}
          </ul>
          {isWorkspaceOwner && portalHref ? (
            <SecondaryCtaLink
              className={styles.portalAction}
              href={portalHref}
              size={ButtonSize.Control}
            >
              {content.portal.view}
              <FontAwesomeIcon aria-hidden="true" icon={faArrowRight} />
            </SecondaryCtaLink>
          ) : null}
        </header>
        <div className={styles.columns}>
          <div className={styles.main}>
            {projects ? (
              <CustomerProjectsSection
                accessMembers={accessMembers}
                canWrite={canWriteProjects}
                content={content}
                customerId={customer.id}
                locale={locale}
                files={files}
                filesContent={filesContent}
                filesRevision={filesRevision}
                hours={hours}
                hoursContent={hoursContent}
                onFilesChangedAction={bumpFilesRevision}
                onGrantAccessAction={setRequestedAccessMemberId}
                ownerHasAccess={projectOwnerHasAccess}
                projectLineItems={projectLineItems}
                projectLineItemsContent={projectLineItemsContent}
                projects={projects}
                tasks={tasks}
                tasksContent={tasksContent}
                selectedProjectId={selectedProjectId}
                feedback={feedback}
                feedbackContent={feedbackContent}
                onboarding={onboarding}
                onboardingContent={onboardingContent}
                questionnaireErrors={questionnaireErrors}
              />
            ) : null}
          </div>
          <div className={styles.aside}>
            <div
              aria-labelledby={collaborationLabelId}
              className={styles.group}
              role="group"
            >
              <p className={styles.groupLabel} id={collaborationLabelId}>
                {content.groups.collaboration}
              </p>
              {serviceRequests &&
              serviceRequestsContent &&
              serviceRequestLineItemsContent ? (
                <CustomerServiceRequestsSection
                  viewModel={serviceRequests}
                  content={serviceRequestsContent}
                  lineItemsContent={serviceRequestLineItemsContent}
                  locale={locale}
                  variant={CollapsibleSectionVariant.Card}
                />
              ) : null}
              {files && filesContent ? (
                <CustomerFilesSection
                  content={filesContent}
                  customerId={customer.id}
                  locale={locale}
                  onChangedAction={bumpFilesRevision}
                  revision={filesRevision}
                  variant={CollapsibleSectionVariant.Card}
                  viewModel={files}
                />
              ) : null}
              {hours && hoursContent ? (
                <CustomerHoursSection
                  content={hoursContent}
                  customerId={customer.id}
                  locale={locale}
                  variant={CollapsibleSectionVariant.Card}
                  viewModel={hours}
                />
              ) : null}
            </div>
            <div
              aria-labelledby={accessSecurityLabelId}
              className={styles.group}
              role="group"
            >
              <p className={styles.groupLabel} id={accessSecurityLabelId}>
                {content.groups.accessSecurity}
              </p>
              {credentials && credentialsContent ? (
                <CustomerCredentialsSection
                  content={credentialsContent}
                  customerId={customer.id}
                  locale={locale}
                  variant={CollapsibleSectionVariant.Card}
                  viewModel={credentials}
                />
              ) : null}
              {portalAccess && portalAccessContent && permissionsContent ? (
                <PortalAccessSection
                  access={portalAccess}
                  content={portalAccessContent}
                  permissionsContent={permissionsContent}
                  locale={locale}
                  variant={CollapsibleSectionVariant.Card}
                />
              ) : null}
              {accessContent &&
              accessMembers &&
              accessProjects &&
              accessRoles &&
              accessScopes &&
              permissionsContent &&
              rolesHref ? (
                <CustomerAccessSection
                  accessScopes={accessScopes}
                  content={accessContent}
                  customer={{
                    id: customer.id,
                    customerNumber: customer.customerNumber,
                    displayName: customer.displayName,
                  }}
                  key={requestedAccessMemberId ?? "customer-access"}
                  members={accessMembers}
                  permissionsContent={permissionsContent}
                  projects={accessProjects}
                  roles={accessRoles}
                  rolesHref={rolesHref}
                  requestedMemberId={requestedAccessMemberId}
                  onRequestedDialogCloseAction={() =>
                    setRequestedAccessMemberId(null)
                  }
                  variant={CollapsibleSectionVariant.Card}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {conversation !== undefined && messagesContent && filesContent ? (
        <div className={styles.chatSlot}>
          <ChatDock
            badgeLabel={describeUnreadBadge(
              conversation?.unreadCount ?? 0,
              messagesContent.dock.unread,
            )}
            content={content.chat}
            expanded={chatOpen}
            onExpandedChangeAction={setChatOpen}
            unreadCount={conversation?.unreadCount ?? 0}
          >
            <CustomerConversation
              active={chatOpen}
              canRedact={canRedactConversation}
              canWrite={canWriteConversation}
              content={messagesContent}
              customerId={customer.id}
              filesContent={filesContent}
              initialConversation={conversation}
              key={`${viewerMemberId}:${customer.id}`}
              locale={locale}
              viewerMemberId={viewerMemberId}
            />
          </ChatDock>
        </div>
      ) : null}
    </div>
  );
}
