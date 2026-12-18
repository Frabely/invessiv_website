"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  faArrowUpFromBracket,
  faLink,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { AssetKind } from "@invessiv/common/constants/files/asset-kind";
import { UPLOAD_ACCEPT_ATTRIBUTE } from "@invessiv/common/constants/files/upload-accept";
import { formatMessage } from "@invessiv/common/patterns/i18n/format-message";
import { FileDropZoneVariant } from "@invessiv/common/constants/ui/file-drop-zone-variants";
import type { FileDto } from "@invessiv/common/contracts/files/file.dto";
import { ButtonSize } from "@invessiv/common/constants/ui/button-sizes";
import {
  ButtonControl,
  FileArchiveToolbar,
  FileDropZone,
  FileLightbox,
  SecondaryCtaButton,
  useFileDragTarget,
} from "@invessiv/ui";
import type { ProjectAreaState } from "@/common/contracts/crm/project-area-state";
import { CustomerListQueryParam } from "@/common/constants/crm/list/customer-list-query-params";
import { filePreviewSelection } from "@/common/patterns/files/file-preview-selection";
import { FileListLoadStatus } from "@/common/constants/files/file-list-load-status";
import type { FilesViewModel } from "@/common/contracts/crm/files/files-view-model";
import type { CustomerFilesFilter } from "@/common/contracts/crm/files/customer-files-filter";
import { customerFilesFilter } from "@/common/patterns/crm/files/customer-files-filter";
import { crmScopeRights } from "@/common/patterns/crm/crm-scope-rights";
import { fileArchiveSelection } from "@/common/patterns/files/file-archive-selection";
import { CustomerFilesQueryParam } from "@/common/constants/crm/files/customer-files-query-params";
import { MAX_ARCHIVE_FILES } from "@/common/constants/files/file-archive-limits";
import { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";
import { filesApiService } from "@/client/crm/files-api-service";
import type { Locale } from "@/config/i18n";
import { useCustomerFiles } from "@/hooks/workspace/crm/use-customer-files";
import { useCustomerFilesFilter } from "@/hooks/workspace/crm/use-customer-files-filter";
import { useFileSelection } from "@/hooks/shared/use-file-selection";
import { useFileDownloads } from "@/hooks/shared/use-file-downloads";
import type { CrmFilesDictionary } from "@/i18n/dictionaries/workspace/crm";
import { CollapsibleSection } from "@/components/workspace/crm/shared/collapsible-section/collapsible-section";
import { FileDeleteDialog } from "../file-delete-dialog/file-delete-dialog";
import { FileEditDialog } from "../file-edit-dialog/file-edit-dialog";
import { FileLinkDialog } from "../file-link-dialog/file-link-dialog";
import { FilesToolbar } from "../files-toolbar/files-toolbar";
import { FileUploadDialog } from "../file-upload-dialog/file-upload-dialog";
import { CustomerFilesList } from "../customer-files-list/customer-files-list";
import styles from "./customer-files-section.module.css";

type CustomerFilesSectionProps = {
  content: CrmFilesDictionary;
  customerId: string;
  locale: Locale;
  /** Pins the section to one project; filters by project and the project column disappear. */
  projectId?: string;
  /** Bumped by the cockpit after any file change, so every files section reloads. */
  revision: number;
  viewModel: FilesViewModel;
  onChangedAction: () => void;
  filterState?: ProjectAreaState<CustomerFilesFilter>;
  variant?: CollapsibleSectionVariant;
};

type FileOverlay =
  | { kind: "upload"; files: File[] }
  | { kind: "link" }
  | { kind: "edit"; file: FileDto }
  | { kind: "delete"; file: FileDto }
  | { kind: "preview"; fileId: string };

/**
 * The files and links of a customer, or of one project. The list loads through the API; every
 * write action appears only for scopes the page resolved as writable.
 */
export function CustomerFilesSection({
  content,
  customerId,
  locale,
  projectId,
  revision,
  viewModel,
  onChangedAction,
  filterState,
  variant,
}: CustomerFilesSectionProps) {
  const params = useSearchParams();
  const openCustomerFiles =
    projectId === undefined &&
    params.get(CustomerListQueryParam.CustomerFiles) === "1";
  const filters = useCustomerFilesFilter({
    readableProjectIds: viewModel.read.projectIds,
    syncUrl: projectId === undefined,
    fixedProjectId: projectId,
    filterState,
  });
  const list = useCustomerFiles(customerId, filters.filter, revision);
  const selection = useFileSelection(
    customerId,
    CustomerFilesQueryParam.Selected,
  );
  const [overlay, setOverlay] = useState<FileOverlay | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const { archiveBusy, actionError, download, loadPreview, downloadArchive } =
    useFileDownloads<FileDto>({
      archiveFilename: content.archive.filename,
      errors: content.errors,
      selectedIds: selection.selectedIds,
      clearSelection: selection.clear,
      getDownloadUrl: filesApiService.getDownloadUrl,
      readText: filesApiService.readText,
      getArchive: (ids) => filesApiService.downloadArchive(customerId, ids),
    });

  const writeTargets = projectId
    ? crmScopeRights.allows(viewModel.write, projectId)
      ? [projectId]
      : []
    : crmScopeRights.targets(viewModel.write, viewModel.projects);
  const moveTargets = crmScopeRights.targets(
    viewModel.write,
    viewModel.projects,
  );
  const canWrite = writeTargets.length > 0;
  const defaultTarget =
    projectId ??
    (filters.filter.projectId !== undefined &&
    writeTargets.includes(filters.filter.projectId)
      ? filters.filter.projectId
      : (writeTargets[0] ?? null));
  const previewable = useMemo(
    () => filePreviewSelection.list(list.files),
    [list.files],
  );
  const memberNames = useMemo(
    () =>
      new Map(
        viewModel.members.map((member) => [member.id, member.displayName]),
      ),
    [viewModel.members],
  );
  // The list can reload (revision bump, filter change) while the lightbox is open. Resolving the
  // index fresh from the live `previewable` list on every render, instead of storing it in state,
  // means a file that disappeared (deleted, filtered out) closes the lightbox instead of silently
  // showing whatever now sits at the old index.
  const previewFileId = overlay?.kind === "preview" ? overlay.fileId : null;
  const previewIndex = filePreviewSelection.indexOf(previewable, previewFileId);
  const previewOpen = previewIndex >= 0;
  const isFileOverlayOpen =
    overlay !== null && (overlay.kind !== "preview" || previewOpen);
  const drag = useFileDragTarget(openUpload, !canWrite || isFileOverlayOpen);

  function rememberFocus() {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }

  function restoreFocus() {
    const target = returnFocusRef.current;
    requestAnimationFrame(() => target?.isConnected && target.focus());
  }

  function openUpload(files: File[] = []) {
    rememberFocus();
    setOverlay({ kind: "upload", files });
  }

  function changed(message: string) {
    setAnnouncement(message);
    onChangedAction();
  }

  return (
    <div
      className={styles.dropTarget}
      data-drop-active={drag.active ? "true" : "false"}
      {...drag.handlers}
    >
      <CollapsibleSection
        defaultExpanded={openCustomerFiles}
        expandOn={
          openCustomerFiles ? CustomerListQueryParam.CustomerFiles : null
        }
        variant={variant}
        action={
          canWrite ? (
            <SecondaryCtaButton
              size={ButtonSize.Control}
              onClick={() => openUpload()}
              type="button"
            >
              <FontAwesomeIcon aria-hidden="true" icon={faArrowUpFromBracket} />
              {content.actions.upload}
            </SecondaryCtaButton>
          ) : null
        }
        after={
          <>
            <p aria-live="polite" className="sr-only" role="status">
              {announcement}
            </p>
            {overlay?.kind === "upload" ? (
              <FileUploadDialog
                content={content}
                customerId={customerId}
                defaultTarget={defaultTarget}
                initialFiles={overlay.files}
                locale={locale}
                onCloseAction={() => {
                  setOverlay(null);
                  restoreFocus();
                }}
                onUploadedAction={(file) =>
                  changed(
                    formatMessage(content.announcements.uploaded, {
                      name: file.displayName,
                    }),
                  )
                }
                projects={viewModel.projects}
                targets={writeTargets}
              />
            ) : null}
            {overlay?.kind === "link" ? (
              <FileLinkDialog
                content={content}
                customerId={customerId}
                defaultTarget={defaultTarget}
                onCloseAction={() => {
                  setOverlay(null);
                  restoreFocus();
                }}
                onCreatedAction={(file) =>
                  changed(
                    formatMessage(content.announcements.linkAdded, {
                      name: file.displayName,
                    }),
                  )
                }
                projects={viewModel.projects}
                targets={writeTargets}
              />
            ) : null}
            {overlay?.kind === "edit" ? (
              <FileEditDialog
                content={content}
                file={overlay.file}
                key={overlay.file.id}
                onCloseAction={() => {
                  setOverlay(null);
                  restoreFocus();
                }}
                onSavedAction={(file) =>
                  changed(
                    formatMessage(content.announcements.saved, {
                      name: file.displayName,
                    }),
                  )
                }
                projects={viewModel.projects}
                targets={moveTargets}
              />
            ) : null}
            {overlay?.kind === "delete" ? (
              <FileDeleteDialog
                content={content}
                file={overlay.file}
                key={overlay.file.id}
                onChangedAction={list.replace}
                onCloseAction={() => {
                  setOverlay(null);
                  restoreFocus();
                }}
                onDeletedAction={(file) => {
                  selection.remove(file.id);
                  changed(
                    formatMessage(content.announcements.deleted, {
                      name: file.displayName,
                    }),
                  );
                }}
              />
            ) : null}
            {previewIndex >= 0 ? (
              <FileLightbox
                files={previewable}
                index={previewIndex}
                labels={content.lightbox}
                loadSourceAction={loadPreview}
                onCloseAction={() => {
                  setOverlay(null);
                  restoreFocus();
                }}
                onDownloadAction={download}
                onIndexChangeAction={(nextIndex) =>
                  setOverlay(
                    previewable[nextIndex]
                      ? { kind: "preview", fileId: previewable[nextIndex].id }
                      : null,
                  )
                }
              />
            ) : null}
          </>
        }
        count={
          list.status === FileListLoadStatus.Ready ||
          list.status === FileListLoadStatus.LoadingMore
            ? list.total === 1
              ? content.section.countOne
              : formatMessage(content.section.count, {
                  count: String(list.total),
                })
            : undefined
        }
        labelCollapse={content.section.collapseLabel}
        labelExpand={content.section.expandLabel}
        title={content.section.title}
      >
        <div className={styles.body}>
          {canWrite ? (
            <div className={styles.intake}>
              <FileDropZone
                accept={UPLOAD_ACCEPT_ATTRIBUTE}
                className={styles.intakeZone}
                hint={content.upload.dropHint}
                label={content.upload.dropLabel}
                multiple
                onFilesSelected={openUpload}
                variant={FileDropZoneVariant.Compact}
              />
              <ButtonControl
                className={styles.linkButton}
                onClick={() => {
                  rememberFocus();
                  setOverlay({ kind: "link" });
                }}
                type="button"
                variant="ghost"
              >
                <FontAwesomeIcon aria-hidden="true" icon={faLink} />
                {content.actions.addLink}
              </ButtonControl>
            </div>
          ) : null}
          <FilesToolbar
            content={content}
            filter={filters.filter}
            onFilterChangeAction={filters.setFilter}
            onResetAction={filters.reset}
            onSearchChangeAction={filters.setSearch}
            projects={projectId ? undefined : viewModel.projects}
            showCustomerWide={viewModel.read.customerWide}
          />
          <FileArchiveToolbar
            busy={archiveBusy}
            hasFiles={list.files.length > 0}
            hasVideo={list.files.some(
              (file) => file.assetKind === AssetKind.Video,
            )}
            labels={content.archive}
            limitReached={selection.selectedIds.length === MAX_ARCHIVE_FILES}
            onClearAction={selection.clear}
            onDownloadAction={downloadArchive}
            onSelectShownAction={() =>
              selection.add(fileArchiveSelection.shownIds(list.files))
            }
            selectedCount={selection.selectedIds.length}
          />
          {actionError ? (
            <p className={styles.actionError} role="alert">
              {actionError}
            </p>
          ) : null}
          <CustomerFilesList
            canDeleteAction={(file) =>
              crmScopeRights.allows(viewModel.remove, file.projectId)
            }
            canEditAction={(file) =>
              crmScopeRights.allows(viewModel.write, file.projectId)
            }
            canWrite={canWrite}
            content={content}
            files={list.files}
            filterIsActive={customerFilesFilter.isFiltered(
              projectId
                ? { ...filters.filter, projectId: undefined }
                : filters.filter,
            )}
            hasMore={list.hasMore}
            locale={locale}
            memberNames={memberNames}
            onDeleteAction={(file) => {
              rememberFocus();
              setOverlay({ kind: "delete", file });
            }}
            onDownloadAction={download}
            onEditAction={(file) => {
              rememberFocus();
              setOverlay({ kind: "edit", file });
            }}
            onLoadMoreAction={list.loadMore}
            onPreviewAction={(file) => {
              rememberFocus();
              setOverlay({ kind: "preview", fileId: file.id });
            }}
            onReloadAction={list.reload}
            onResetAction={filters.reset}
            projectId={projectId}
            projects={viewModel.projects}
            status={list.status}
            total={list.total}
            selectedIds={selection.selectedIds}
            onSelectAction={(file) => selection.toggle(file.id)}
          />
        </div>
      </CollapsibleSection>
      {drag.active ? (
        <div aria-hidden="true" className={styles.dropOverlay}>
          <FontAwesomeIcon icon={faArrowUpFromBracket} />
          <span>{content.section.dropOverlay}</span>
        </div>
      ) : null}
    </div>
  );
}
