import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { withTenantTransaction } from "../config/db.js";
import { findTenantBySlug } from "../repositories/tenantRepository.js";
import {
  createRider,
  findRiderByEmail,
} from "../repositories/riderRepository.js";
import {
  createDriver,
  findDriverByEmail,
} from "../repositories/driverRepository.js";
import type { SignupInput } from "../dtos/signup.dto.js";
import type { LoginInput } from "../dtos/login.dto.js";
import {
  NotFoundError,
  UnauthorizedError,
  ConflictError,
} from "../errors/AppError.js";

const JWT_SECRET = process.env.JWT_SECRET!;
const SALT_ROUNDS = 10;
const UNIQUE_VIOLATION = "23505";

type Role = "rider" | "driver";

function signToken(actor: { id: string; tenant_id: string }, role: Role): string {
  return jwt.sign(
    { sub: actor.id, tenantId: actor.tenant_id, role },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === UNIQUE_VIOLATION
  );
}

export async function signupRider(input: SignupInput) {
  const tenant = await findTenantBySlug(input.tenantSlug);
  if (!tenant) {
    throw new NotFoundError("Tenant not found");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  let rider;
  try {
    rider = await withTenantTransaction(tenant.id, async (client) => {
      return createRider(client, {
        tenantId: tenant.id,
        email: input.email,
        passwordHash,
        name: input.name,
      });
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError("Email already registered for this tenant");
    }
    throw err;
  }

  return { rider, token: signToken(rider, "rider") };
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

  return { rider, token: signToken(rider, "rider") };
}

export async function signupDriver(input: SignupInput) {
  const tenant = await findTenantBySlug(input.tenantSlug);
  if (!tenant) {
    throw new NotFoundError("Tenant not found");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  let driver;
  try {
    driver = await withTenantTransaction(tenant.id, async (client) => {
      return createDriver(client, {
        tenantId: tenant.id,
        email: input.email,
        passwordHash,
        name: input.name,
      });
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError("Email already registered for this tenant");
    }
    throw err;
  }

  return { driver, token: signToken(driver, "driver") };
}

export async function loginDriver(input: LoginInput) {
  const tenant = await findTenantBySlug(input.tenantSlug);
  if (!tenant) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const driverWithHash = await withTenantTransaction(tenant.id, async (client) => {
    return findDriverByEmail(client, input.email);
  });

  if (!driverWithHash) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    driverWithHash.password_hash,
  );
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid credentials");
  }

  const { password_hash: _passwordHash, ...driver } = driverWithHash;

  return { driver, token: signToken(driver, "driver") };
}
