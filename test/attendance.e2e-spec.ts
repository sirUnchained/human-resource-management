import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { App } from "supertest/types.js";
import { DataSource } from "typeorm";
import * as bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";

import { AppModule } from "../src/app.module.js";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { JwtAuthGuard } from "../src/common/guards/jwt.guard.js";
import { Reflector } from "@nestjs/core";
import { RoleGuard } from "../src/common/guards/role.guard.js";
import { TransformResponseInterceptor } from "../src/common/interceptors/transform.interceptor.js";
import { User } from "../src/modules/auth/entity/user.entity.js";
import { AuthService } from "../src/modules/auth/services/auth.service.js";
import { UserRolesEnum } from "../src/shared/enums/roles.enum.js";
import request from "supertest";
import { Attendance } from "../src/modules/attendance/entity/attendance.entity.js";
import { resolveRole } from "./test-helpers.js";

describe("Attendance (e2e)", () => {
    let app: INestApplication<App>;
    let datasource: DataSource;
    let employeeId: number;
    let employeeToken: string;

    const J_DATE = "1405/09/02";

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();

        const reflector = app.get(Reflector);
        const authService = app.get(AuthService);
        app.setGlobalPrefix("api/v1");
        app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
        app.useGlobalPipes(new ValidationPipe());
        app.useGlobalGuards(new JwtAuthGuard(reflector, authService));
        app.useGlobalGuards(new RoleGuard(reflector));
        app.useGlobalInterceptors(new TransformResponseInterceptor());
        app.enableCors({ origin: true, credential: true });

        datasource = moduleFixture.get(DataSource);
        await app.init();
    });

    afterAll(async () => {
        // clean up attendances AND the users this spec created
        if (employeeId) {
            await datasource
                .getRepository(Attendance)
                .createQueryBuilder()
                .delete()
                .where("userId = :id", { id: employeeId })
                .execute();
            await datasource.getRepository(User).delete({ id: employeeId });
        }
        await app.close();
    });

    // Each test uses a fresh user => no shared state, no order dependence.
    async function createEmployee(): Promise<void> {
        const password = "11111111";
        const email = `${randomUUID().slice(0, 9)}@gmail.com`; // unique email
        const hashed = await bcrypt.hash(password, 10);
        const user = datasource.getRepository(User).create({
            mobile: `09${randomUUID().slice(0, 9)}`, // unique mobile
            password: hashed,
            email,
            role: await resolveRole(datasource, UserRolesEnum.EMPLOYEE),
        });
        const saved = await datasource.getRepository(User).save(user);
        employeeId = saved.id;

        const res = await request(app.getHttpServer())
            .post("/api/v1/auth/login")
            .send({ mobile: saved.mobile, password });
        employeeToken = res.body.data.accessToken;
    }

    describe("POST /employee/attendance/check-in", () => {
        it("returns 201 and persists an open attendance record with no checkOutTime", async () => {
            await createEmployee();
            const res = await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "test attendance", j_date: J_DATE })
                .expect(201);

            expect(res.body).toMatchObject({ success: true });
            expect(res.body.data).toMatchObject({ j_date: J_DATE, notes: "test attendance" });
            expect(res.body.data.checkInTime).toBeTruthy();
            expect(res.body.data.checkOutTime).toBeNull();
        });

        it("rejects a second check-in while one is still open -> 400", async () => {
            await createEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "first", j_date: J_DATE })
                .expect(201);

            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "second", j_date: J_DATE })
                .expect(400);
        });

        it("returns 401 when no token is provided", async () => {
            await createEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .send({ notes: "test", j_date: J_DATE })
                .expect(401);
        });

        it("returns 400 for an invalid jalali date", async () => {
            await createEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "test", j_date: "invalid jalali date" })
                .expect(400);
        });
    });

    describe("POST /employee/attendance/check-out", () => {
        it("returns 201 and sets checkOutTime on an open record", async () => {
            await createEmployee();
            const checkIn = await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "in", j_date: J_DATE })
                .expect(201);

            const res = await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-out")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "out", j_date: J_DATE })
                .expect(201);

            expect(res.body.data.id).toBe(checkIn.body.data.id);
            expect(res.body.data.checkOutTime).toBeTruthy();
        });

        it("returns 404 when there is no open attendance to check out", async () => {
            await createEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-out")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "out", j_date: J_DATE })
                .expect(404);
        });
    });

    describe("GET /employee/attendance", () => {
        it("returns the employee's own attendance records", async () => {
            await createEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/employee/attendance/check-in")
                .auth(employeeToken, { type: "bearer" })
                .send({ notes: "in", j_date: J_DATE })
                .expect(201);

            const res = await request(app.getHttpServer())
                .get("/api/v1/employee/attendance")
                .auth(employeeToken, { type: "bearer" })
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
            expect(res.body.data.length).toBeGreaterThan(0);
        });
    });
});
