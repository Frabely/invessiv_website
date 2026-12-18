import { CockpitProjectArea } from "@/common/constants/crm/cockpit-project-areas";

/**
 * Decides which project area the cockpit shows: the requested one when readable, feedback for a
 * requested round, otherwise the first readable area.
 */
export function resolveCockpitProjectArea(options: {
  requested: CockpitProjectArea | null;
  available: readonly CockpitProjectArea[];
  roundRequested: boolean;
}): CockpitProjectArea | null {
  const { requested, available, roundRequested } = options;
  if (requested && available.includes(requested)) return requested;
  if (roundRequested && available.includes(CockpitProjectArea.Feedback))
    return CockpitProjectArea.Feedback;
  return available[0] ?? null;
}
