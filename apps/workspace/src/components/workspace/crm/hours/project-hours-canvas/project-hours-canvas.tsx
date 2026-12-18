import type { ReactNode } from "react";
import type { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";
import type { HoursViewModel } from "@/common/contracts/crm/hours/hours-view-model";
import type { TaskHoursContext } from "@/common/contracts/crm/hours/task-hours-context";
import type { TasksViewModel } from "@/common/contracts/crm/tasks-view-model";
import { projectHoursCanvasContext } from "@/common/patterns/crm/hours/project-hours-canvas-context";
import type { Locale } from "@/config/i18n";
import { useProjectHoursCanvas } from "@/hooks/workspace/crm/use-project-hours-canvas";
import type { CrmHoursDictionary } from "@/i18n/dictionaries/workspace/crm";
import { ProjectHoursSection } from "../project-hours-section/project-hours-section";
import { TimeEntryFormDialog } from "../time-entry-form-dialog/time-entry-form-dialog";

type ProjectHoursCanvasParts = {
  taskHours: TaskHoursContext | undefined;
  /** Null when the project has no hours the actor may read. */
  hoursSection: ReactNode;
};

export type ProjectHoursCanvasProps = {
  content?: CrmHoursDictionary;
  customerId: string;
  hours?: HoursViewModel;
  locale: Locale;
  projectId: string;
  tasks?: TasksViewModel;
  sectionVariant?: CollapsibleSectionVariant;
  children: (parts: ProjectHoursCanvasParts) => ReactNode;
};

/**
 * Binds task shortcuts and the hours section to the same booking form. The caller places both
 * parts; the booking dialog stays here so it outlives switching between them.
 */
export function ProjectHoursCanvas({
  content,
  customerId,
  hours,
  locale,
  projectId,
  tasks,
  sectionVariant,
  children,
}: ProjectHoursCanvasProps) {
  const canvas = useProjectHoursCanvas();
  const context = projectHoursCanvasContext(projectId, hours, tasks);
  if (!context || !content)
    return children({ taskHours: undefined, hoursSection: null });

  const taskHours: TaskHoursContext = {
    bookedMinutesByTaskId: context.bookedMinutesByTaskId,
    content: content.task,
    onBookTimeAction: context.canBook
      ? (task) => canvas.open(null, task.id)
      : undefined,
  };
  return (
    <>
      {children({
        taskHours,
        hoursSection: (
          <ProjectHoursSection
            canManage={context.canManage}
            canWrite={context.canWrite}
            content={content}
            customerId={customerId}
            freeMinutes={context.freeMinutes}
            locale={locale}
            onBookAction={() => canvas.open(null)}
            onChangedAction={canvas.changed}
            onEditAction={(entry) => canvas.open(entry)}
            project={context.project}
            revision={canvas.revision}
            tasks={context.tasks}
            variant={sectionVariant}
          />
        ),
      })}
      {canvas.dialog ? (
        <TimeEntryFormDialog
          content={content}
          entry={canvas.dialog.entry}
          initialTaskId={canvas.dialog.taskId}
          locale={locale}
          onCloseAction={canvas.close}
          onSavedAction={canvas.changed}
          project={context.project}
          projectTitle={context.project.title}
          tasks={context.tasks}
          today={context.today}
        />
      ) : null}
    </>
  );
}
