import type { PoolClient } from "pg";

export interface Driver {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
}

export interface DriverWithPasswordHash extends Driver {
  password_hash: string;
}

export async function createDriver(
  client: PoolClient,
  params: { tenantId: string; email: string; passwordHash: string; name: string },
): Promise<Driver> {
  const result = await client.query<Driver>(
    `INSERT INTO drivers (tenant_id, email, password_hash, name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, tenant_id, email, name`,
    [params.tenantId, params.email, params.passwordHash, params.name],
  );
  return result.rows[0];
}

export async function findDriverByEmail(
  client: PoolClient,
  email: string,
): Promise<DriverWithPasswordHash | null> {
  const result = await client.query<DriverWithPasswordHash>(
    "SELECT id, tenant_id, email, name, password_hash FROM drivers WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}
