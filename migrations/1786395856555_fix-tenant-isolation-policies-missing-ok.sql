-- Up Migration
ALTER POLICY tenant_isolation_riders ON riders
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

ALTER POLICY tenant_isolation_drivers ON drivers
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

-- Down Migration
ALTER POLICY tenant_isolation_riders ON riders
  USING (tenant_id = current_setting('app.tenant_id')::uuid);

ALTER POLICY tenant_isolation_drivers ON drivers
  USING (tenant_id = current_setting('app.tenant_id')::uuid);
