export type TenantScopedRecord = {
  tenant_id: string;
};

export function assertSameTenant<T extends TenantScopedRecord>(
  expectedTenantId: string,
  record: T
) {
  if (record.tenant_id !== expectedTenantId) {
    throw new Error("Cross-tenant access denied.");
  }
  return record;
}
