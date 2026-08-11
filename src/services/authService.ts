import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { withTenantTransaction } from "../config/db.js";
import { findTenantBySlug } from "../repositories/tenantRepository.js";
import {
  createRider,
  findRiderByEmail,
  type Rider,
} from "../repositories/riderRepository.js";
import type { SignupInput } from "../dtos/signup.dto.js";
import type { LoginInput } from "../dtos/login.dto.js";
import { NotFoundError, UnauthorizedError } from "../errors/AppError.js";

const JWT_SECRET = process.env.JWT_SECRET!;
const SALT_ROUNDS = 10;

function signRiderToken(rider: Rider): string {
  return jwt.sign(
    { sub: rider.id, tenantId: rider.tenant_id, role: "rider" },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

export async function signupRider(input: SignupInput) {
  const tenant = await findTenantBySlug(input.tenantSlug);
  if (!tenant) {
    throw new NotFoundError("Tenant not found");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const rider = await withTenantTransaction(tenant.id, async (client) => {
    return createRider(client, {
      tenantId: tenant.id,
      email: input.email,
      passwordHash,
      name: input.name,
    });
  });

  return { rider, token: signRiderToken(rider) };
}

export async function loginRider(input: LoginInput) {
  const tenant = await findTenantBySlug(input.tenantSlug);
  if (!tenant) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const riderWithHash = await withTenantTransaction(tenant.id, async (client) => {
    return findRiderByEmail(client, input.email);
  });

  if (!riderWithHash) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    riderWithHash.password_hash,
  );
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const { password_hash: _passwordHash, ...rider } = riderWithHash;

  return { rider, token: signRiderToken(rider) };
}
