-- Up Migration
ALTER TABLE riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE riders FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_riders ON riders
USING (tenant_id = current_setting('app.tenant_id')::uuid);


ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_drivers ON drivers
USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- Down Migration

DROP POLICY tenant_isolation_riders ON riders;
ALTER TABLE riders DISABLE ROW LEVEL SECURITY;

DROP POLICY tenant_isolation_drivers ON drivers;
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;