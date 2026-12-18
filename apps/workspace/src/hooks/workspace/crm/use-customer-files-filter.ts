"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CustomerFilesFilter } from "@/common/contracts/crm/files/customer-files-filter";
import type { ProjectAreaState } from "@/common/contracts/crm/project-area-state";
import { customerFilesFilter } from "@/common/patterns/crm/files/customer-files-filter";
import { useUrlSearch } from "@/hooks/shared/use-url-search";

/**
 * Filter state of a files section. With `syncUrl` the project, type and origin filters live in
 * the URL; they are written through `useUrlSearch` without a server round trip, so filtering
 * never re-renders the cockpit. A fixed project pins the project filter.
 * The search debounce lives in `ListSearchField`; this hook only ever sees the committed value.
 */
export function useCustomerFilesFilter(options: {
  readableProjectIds: readonly string[];
  syncUrl: boolean;
  fixedProjectId?: string;
  filterState?: ProjectAreaState<CustomerFilesFilter>;
}) {
  const { readableProjectIds, syncUrl, fixedProjectId } = options;
  const searchParams = useSearchParams();
  const { replace } = useUrlSearch();
  const localState = useState<CustomerFilesFilter>(() =>
    fixedProjectId
      ? { projectId: fixedProjectId, search: "" }
      : syncUrl
        ? customerFilesFilter.read(
            new URLSearchParams(searchParams.toString()),
            readableProjectIds,
          )
        : { search: "" },
  );

  const [filter, setFilterState] = options.filterState ?? localState;

  function setSearch(search: string) {
    setFilterState((current) => ({ ...current, search }));
  }

  function setFilter(next: Omit<CustomerFilesFilter, "search">) {
    const merged = {
      ...next,
      projectId: fixedProjectId ?? next.projectId,
      search: filter.search,
    };
    setFilterState(merged);
    if (!syncUrl) return;
    replace((params) => {
      const next = customerFilesFilter.write(params, merged);
      for (const key of [...params.keys()]) params.delete(key);
      for (const [key, value] of next) params.append(key, value);
    });
  }

  function reset() {
    setFilter({});
    setFilterState((current) => ({ ...current, search: "" }));
  }

  return { filter, setFilter, setSearch, reset };
}
