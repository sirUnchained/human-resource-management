import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { App } from "supertest/types.js";
import { DataSource } from "typeorm";
import { randomUUID } from "node:crypto";

import { AppModule } from "../src/app.module.js";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { JwtAuthGuard } from "../src/common/guards/jwt.guard.js";
import { Reflector } from "@nestjs/core";
import { RoleGuard } from "../src/common/guards/role.guard.js";
import { TransformResponseInterceptor } from "../src/common/interceptors/transform.interceptor.js";
import { Department } from "../src/modules/departments/entity/department.entity.js";
import { AuthService } from "../src/modules/auth/services/auth.service.js";
import { UserRolesEnum } from "../src/shared/enums/roles.enum.js";
import {
    cleanupUser,
    createUserWithToken,
    uniqueEmail,
} from "./test-helpers.js";
import request from "supertest";

describe("Departments (e2e)", () => {
    let app: INestApplication<App>;
    let datasource: DataSource;

    let managerId: number;
    let managerToken: string;
    let employeeId: number;
    let employeeToken: string;

    const createdDepartmentIds: number[] = [];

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

        const manager = await createUserWithToken(app, datasource, UserRolesEnum.MANAGER);
        managerId = manager.id;
        managerToken = manager.token;

        const employee = await createUserWithToken(app, datasource, UserRolesEnum.EMPLOYEE);
        employeeId = employee.id;
        employeeToken = employee.token;
    });

    afterAll(async () => {
        if (createdDepartmentIds.length) {
            await datasource.getRepository(Department).delete({ id: createdDepartmentIds[0] });
        }
        await cleanupUser(datasource, employeeId);
        await cleanupUser(datasource, managerId);
        await app.close();
    });

    const createDepartment = (extra = {}) => ({
        name: `Dept-${randomUUID().slice(0, 8)}`,
        description: "Integration test department",
        ...extra,
    });

    describe("POST /manager/departments (manager only)", () => {
        it("returns 201 and creates a department when called by a MANAGER", async () => {
            const payload = createDepartment();
            const res = await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send(payload)
                .expect(201);

            expect(res.body.success).toBe(true);
            expect(res.body.data).toMatchObject({ name: payload.name, description: payload.description });
            createdDepartmentIds.push(res.body.data.id);
        });

        it("returns 403 when called by an EMPLOYEE", async () => {
            const payload = createDepartment();
            await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(employeeToken, { type: "bearer" })
                .send(payload)
                .expect(403);
        });

        it("returns 401 when no token is provided", async () => {
            const payload = createDepartment();
            await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .send(payload)
                .expect(401);
        });

        it("returns 400 for invalid payload", async () => {
            await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send({ name: "A", description: "" })
                .expect(400);
        });
    });

    describe("GET /manager/departments (manager only)", () => {
        it("returns 200 and a list of departments", async () => {
            const res = await request(app.getHttpServer())
                .get("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
        });

        it("returns 403 when called by an EMPLOYEE", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/manager/departments")
                .auth(employeeToken, { type: "bearer" })
                .expect(403);
        });
    });

    describe("GET /manager/departments/:id", () => {
        it("returns 200 for an existing department", async () => {
            const created = await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send(createDepartment())
                .expect(201);
            createdDepartmentIds.push(created.body.data.id);

            const res = await request(app.getHttpServer())
                .get(`/api/v1/manager/departments/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            expect(res.body.data.id).toBe(created.body.data.id);
        });

        it("returns 404 for a non-existent id", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/manager/departments/99999999")
                .auth(managerToken, { type: "bearer" })
                .expect(404);
        });
    });

    describe("PATCH /manager/departments/:id", () => {
        it("returns 200 and updates the department", async () => {
            const created = await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send(createDepartment())
                .expect(201);
            createdDepartmentIds.push(created.body.data.id);

            const newName = `Updated-${randomUUID().slice(0, 8)}`;
            const res = await request(app.getHttpServer())
                .patch(`/api/v1/manager/departments/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .send({ name: newName, description: "Integration test department" })
                .expect(200);

            expect(res.body.data.name).toBe(newName);
        });

        it("returns 404 when updating a non-existent department", async () => {
            await request(app.getHttpServer())
                .patch("/api/v1/manager/departments/99999999")
                .auth(managerToken, { type: "bearer" })
                .send({ name: "Whatever", description: "Whatever" })
                .expect(404);
        });
    });

    describe("DELETE /manager/departments/:id", () => {
        it("returns 200 and removes the department", async () => {
            const created = await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send(createDepartment())
                .expect(201);

            await request(app.getHttpServer())
                .delete(`/api/v1/manager/departments/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            // deleted row should now be gone
            const deleted = await datasource
                .getRepository(Department)
                .findOneBy({ id: created.body.data.id });
            expect(deleted).toBeNull();
        });

        it("returns 404 when deleting a non-existent department", async () => {
            await request(app.getHttpServer())
                .delete("/api/v1/manager/departments/99999999")
                .auth(managerToken, { type: "bearer" })
                .expect(404);
        });
    });

    describe("GET /employee/departments (any authenticated user)", () => {
        it("returns 200 for an EMPLOYEE", async () => {
            const res = await request(app.getHttpServer())
                .get("/api/v1/employee/departments")
                .auth(employeeToken, { type: "bearer" })
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
        });

        it("returns 401 without a token", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/employee/departments")
                .expect(401);
        });

        it("returns 200 for a specific department id", async () => {
            const created = await request(app.getHttpServer())
                .post("/api/v1/manager/departments")
                .auth(managerToken, { type: "bearer" })
                .send(createDepartment())
                .expect(201);
            createdDepartmentIds.push(created.body.data.id);

            const res = await request(app.getHttpServer())
                .get(`/api/v1/employee/departments/${created.body.data.id}`)
                .auth(employeeToken, { type: "bearer" })
                .expect(200);

            expect(res.body.data.id).toBe(created.body.data.id);
        });

        it("returns 404 for a non-existent department id", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/employee/departments/99999999")
                .auth(employeeToken, { type: "bearer" })
                .expect(404);
        });
    });
});