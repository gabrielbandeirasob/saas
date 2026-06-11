import type { SlaPolicyCandidate, TicketPolicyContext } from "./types";

function matchesOptional<T>(policyValue: T | null | undefined, contextValue: T | null | undefined) {
  return policyValue == null || policyValue === contextValue;
}

function matchesTags(policyTags: string[] | undefined, contextTags: string[] | undefined) {
  if (!policyTags?.length) return true;
  const context = new Set(contextTags ?? []);
  return policyTags.every((tag) => context.has(tag));
}

export function selectSlaPolicy(
  policies: SlaPolicyCandidate[],
  context: TicketPolicyContext
) {
  return policies
    .filter((policy) =>
      matchesOptional(policy.departmentId, context.departmentId) &&
      matchesOptional(policy.category, context.category) &&
      matchesOptional(policy.subcategory, context.subcategory) &&
      matchesOptional(policy.channel, context.channel) &&
      matchesOptional(policy.ticketPriority, context.priority) &&
      matchesOptional(policy.ticketType, context.ticketType) &&
      matchesTags(policy.tags, context.tags)
    )
    .sort((left, right) => left.priorityOrder - right.priorityOrder || left.name.localeCompare(right.name))[0] ?? null;
}
