import { pool } from "../config/db.js";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
}

export async function findTenantBySlug(slug: string): Promise<Tenant | null> {
  const result = await pool.query<Tenant>(
    "SELECT id, name, slug FROM tenants WHERE slug = $1",
    [slug],
  );
  return result.rows[0] ?? null;
}
