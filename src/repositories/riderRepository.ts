import type { PoolClient } from "pg";

export interface Rider {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
}

export interface RiderWithPasswordHash extends Rider {
  password_hash: string;
}

export async function createRider(
  client: PoolClient,
  params: { tenantId: string; email: string; passwordHash: string; name: string },
): Promise<Rider> {
  const result = await client.query<Rider>(
    `INSERT INTO riders (tenant_id, email, password_hash, name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, tenant_id, email, name`,
    [params.tenantId, params.email, params.passwordHash, params.name],
  );
  return result.rows[0];
}

export async function findRiderByEmail(
  client: PoolClient,
  email: string,
): Promise<RiderWithPasswordHash | null> {
  const result = await client.query<RiderWithPasswordHash>(
    "SELECT id, tenant_id, email, name, password_hash FROM riders WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}
