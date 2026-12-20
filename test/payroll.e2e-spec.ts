import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { App } from "supertest/types.js";
import { DataSource } from "typeorm";

import { AppModule } from "../src/app.module.js";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { JwtAuthGuard } from "../src/common/guards/jwt.guard.js";
import { Reflector } from "@nestjs/core";
import { RoleGuard } from "../src/common/guards/role.guard.js";
import { TransformResponseInterceptor } from "../src/common/interceptors/transform.interceptor.js";
import { UserRolesEnum } from "../src/shared/enums/roles.enum.js";
import { AuthService } from "../src/modules/auth/services/auth.service.js";
import { Payroll } from "../src/modules/payroll/entity/payroll.entity.js";
import { PayrollStatusEnum } from "../src/modules/payroll/enums/payroll.enums.js";
import {
    cleanupUser,
    createUserWithToken,
} from "./test-helpers.js";
import request from "supertest";

describe("Payroll (e2e)", () => {
    let app: INestApplication<App>;
    let datasource: DataSource;

    let managerId: number;
    let managerToken: string;
    let employeeId: number;
    let employeeToken: string;

    const createdPayrollIds: number[] = [];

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
        if (createdPayrollIds.length) {
            await datasource
                .getRepository(Payroll)
                .createQueryBuilder()
                .delete()
                .where("id IN (:...ids)", { ids: createdPayrollIds })
                .execute();
        }
        await cleanupUser(datasource, employeeId);
        await cleanupUser(datasource, managerId);
        await app.close();
    });

    // creates an actual employee in the DB so payroll references a real user
    async function createRealEmployee() {
        const emp = await createUserWithToken(app, datasource, UserRolesEnum.EMPLOYEE);
        return emp;
    }

    describe("POST /payrolls (manager only)", () => {
        it("returns 201 and computes totalAmount = baseSalary + bonuses - deductions", async () => {
            const emp = await createRealEmployee();
            const payload = {
                userId: emp.id,
                salaryPeriod: "1404/08",
                baseSalary: 5000000,
                bonuses: 500000,
                deductions: 200000,
            };

            const res = await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send(payload)
                .expect(201);

            expect(res.body.data.totalAmount).toBe(5300000);
            expect(res.body.data.status).toBe(PayrollStatusEnum.PENDING);
            createdPayrollIds.push(res.body.data.id);

            await cleanupUser(datasource, emp.id);
        });

        it("returns 400 when a payroll already exists for the user+period", async () => {
            const emp = await createRealEmployee();
            const base = {
                userId: emp.id,
                salaryPeriod: "1404/09",
                baseSalary: 3000000,
            };

            await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send(base)
                .expect(201);

            await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send(base)
                .expect(400);

            await cleanupUser(datasource, emp.id);
        });

        it("returns 404 when the user does not exist", async () => {
            await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send({ userId: 99999999, salaryPeriod: "1404/10", baseSalary: 1000 })
                .expect(404);
        });

        it("returns 403 when called by an EMPLOYEE", async () => {
            const emp = await createRealEmployee();
            await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(employeeToken, { type: "bearer" })
                .send({ userId: emp.id, salaryPeriod: "1404/11", baseSalary: 1000 })
                .expect(403);

            await cleanupUser(datasource, emp.id);
        });
    });

    describe("GET /payrolls (manager only)", () => {
        it("returns 200 with a list, optionally filtered", async () => {
            const res = await request(app.getHttpServer())
                .get("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
        });

        it("returns 403 for an EMPLOYEE", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/payrolls")
                .auth(employeeToken, { type: "bearer" })
                .expect(403);
        });
    });

    describe("GET /payrolls/:id", () => {
        it("returns 200 for an existing payroll", async () => {
            const emp = await createRealEmployee();
            const created = await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send({ userId: emp.id, salaryPeriod: "1404/12", baseSalary: 2000000 })
                .expect(201);
            createdPayrollIds.push(created.body.data.id);

            const res = await request(app.getHttpServer())
                .get(`/api/v1/payrolls/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            expect(res.body.data.id).toBe(created.body.data.id);
            await cleanupUser(datasource, emp.id);
        });

        it("returns 404 for a non-existent payroll", async () => {
            await request(app.getHttpServer())
                .get("/api/v1/payrolls/99999999")
                .auth(managerToken, { type: "bearer" })
                .expect(404);
        });
    });

    describe("PATCH /payrolls/:id", () => {
        it("returns 200 and updates the payroll fields", async () => {
            const emp = await createRealEmployee();
            const created = await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send({ userId: emp.id, salaryPeriod: "1403/01", baseSalary: 1000000 })
                .expect(201);
            createdPayrollIds.push(created.body.data.id);

            const res = await request(app.getHttpServer())
                .patch(`/api/v1/payrolls/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .send({ baseSalary: 2000000, status: PayrollStatusEnum.PAID })
                .expect(200);

            expect(res.body.data.baseSalary).toBe(2000000);
            expect(res.body.data.status).toBe(PayrollStatusEnum.PAID);
            expect(res.body.data.paymentDate).toBeTruthy();

            await cleanupUser(datasource, emp.id);
        });

        it("returns 404 when updating a non-existent payroll", async () => {
            await request(app.getHttpServer())
                .patch("/api/v1/payrolls/99999999")
                .auth(managerToken, { type: "bearer" })
                .send({ baseSalary: 1000 })
                .expect(404);
        });
    });

    describe("DELETE /payrolls/:id", () => {
        it("returns 200 and removes the payroll", async () => {
            const emp = await createRealEmployee();
            const created = await request(app.getHttpServer())
                .post("/api/v1/payrolls")
                .auth(managerToken, { type: "bearer" })
                .send({ userId: emp.id, salaryPeriod: "1402/06", baseSalary: 1000000 })
                .expect(201);

            await request(app.getHttpServer())
                .delete(`/api/v1/payrolls/${created.body.data.id}`)
                .auth(managerToken, { type: "bearer" })
                .expect(200);

            const deleted = await datasource
                .getRepository(Payroll)
                .findOneBy({ id: created.body.data.id });
            expect(deleted).toBeNull();

            await cleanupUser(datasource, emp.id);
        });

        it("returns 404 when deleting a non-existent payroll", async () => {
            await request(app.getHttpServer())
                .delete("/api/v1/payrolls/99999999")
                .auth(managerToken, { type: "bearer" })
                .expect(404);
        });
    });
});