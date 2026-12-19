import { DataSource } from "typeorm";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { randomBytes } from "node:crypto";
import * as bcrypt from "bcrypt";

import { User } from "../src/modules/auth/entity/user.entity.js";
import { Role } from "../src/modules/role/entity/role.entity.js";
import { Payroll } from "../src/modules/payroll/entity/payroll.entity.js";
import { Attendance } from "../src/modules/attendance/entity/attendance.entity.js";
import { UserRolesEnum } from "../src/shared/enums/roles.enum.js";

export const uniqueMobile = () => `09${randomDigits(9)}`;
export const uniqueEmail = () => `user${randomDigits(12)}@example.com`;

function randomDigits(length: number): string {
    // Use modulo on random bytes to force decimal digits (avoids hex letters),
    // guaranteeing an exact length.
    const bytes = randomBytes(length);
    return Array.from(bytes, (b) => b % 10).join("");
}
export const TEST_PASSWORD = "11111111";

interface TokenResult {
    id: number;
    token: string;
}

/**
 * Resolves the persisted Role entity for the given role name. Roles are
 * inserted by the seeder on app bootstrap.
 */
export async function resolveRole(
    datasource: DataSource,
    roleName: UserRolesEnum,
): Promise<Role> {
    const role = await datasource
        .getRepository(Role)
        .findOne({ where: { role_name: roleName } });
    if (!role) {
        throw new Error(`Role '${roleName}' does not exist in the database.`);
    }
    return role;
}

/**
 * Creates a user directly in the database (no password.select issues) and
 * returns their id + a valid access token obtained through the real auth flow.
 */
export async function createUserWithToken(
    app: INestApplication,
    datasource: DataSource,
    role: UserRolesEnum,
): Promise<TokenResult> {
    const roleEntity = await resolveRole(datasource, role);
    const user = await datasource.getRepository(User).save({
        email: uniqueEmail(),
        mobile: uniqueMobile(),
        password: await bcrypt.hash(TEST_PASSWORD, 10),
        role: roleEntity,
    });

    const loginRes = await request(app.getHttpServer())
        .post("/api/v1/auth/login")
        .send({ mobile: user.mobile, password: TEST_PASSWORD, email: user.email })
        .expect(200);

    return { id: user.id, token: loginRes.body.data.accessToken };
}

/** Deletes a user and any rows referencing it (payroll, attendance) to satisfy FK constraints. */
export async function cleanupUser(datasource: DataSource, userId?: number): Promise<void> {
    if (!userId) return;
    const attendanceRepo = datasource.getRepository(Attendance);
    // delete via raw FK column name (nullable user relation)
    await attendanceRepo.createQueryBuilder().delete().where("userId = :id", { id: userId }).execute();
    await datasource.getRepository(Payroll).createQueryBuilder().delete().where("userId = :id", { id: userId }).execute();
    await datasource.getRepository(User).delete({ id: userId });
}
