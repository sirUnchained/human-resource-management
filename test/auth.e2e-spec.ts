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
import { User } from "../src/modules/auth/entity/user.entity.js";
import { AuthService } from "../src/modules/auth/services/auth.service.js";
import { RefreshToken } from "../src/modules/auth/entity/refresh-token.entity.js";
import { cleanupUser, uniqueEmail, uniqueMobile } from "./test-helpers.js";
import request from "supertest";

describe("Auth (e2e)", () => {
    let app: INestApplication<App>;
    let datasource: DataSource;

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
        await app.close();
    });

    // removes any users/refresh tokens created by this spec

    describe("POST /auth/register", () => {
        it("returns 201 and creates a user without exposing the password", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();

            const res = await request(app.getHttpServer())
                .post("/api/v1/auth/register")
                .send({ email, mobile, password: "11111111", permissions: [1, 2, 3] })
                .expect(201);

            expect(res.body.success).toBe(true);
            expect(res.body.data).toMatchObject({ email, mobile });
            expect(res.body.data.password).toBe("");

            await cleanupUser(datasource, res.body.data.id);
        });

        it("returns 400 when a mobile is already registered", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();
            const created = await datasource.getRepository(User).save({
                email,
                mobile,
                password: "hashed-not-real",
            });

            await request(app.getHttpServer())
                .post("/api/v1/auth/register")
                .send({ email: uniqueEmail(), mobile, password: "11111111" })
                .expect(400);

            await cleanupUser(datasource, created.id);
        });

        it("returns 400 for invalid payload", async () => {
            await request(app.getHttpServer())
                .post("/api/v1/auth/register")
                .send({ email: "not-an-email", mobile: "123", password: "1" })
                .expect(400);
        });
    });

    describe("POST /auth/login", () => {
        it("returns 200 with access and refresh tokens", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();
            const password = "11111111";
            await datasource.getRepository(User).save({
                email,
                mobile,
                password: await import("bcrypt").then((b) => b.default.hash(password, 10)),
            });

            const res = await request(app.getHttpServer())
                .post("/api/v1/auth/login")
                .send({ mobile, password })
                .expect(200);

            expect(res.body.data.accessToken).toBeTruthy();
            expect(res.body.data.refreshToken).toBeTruthy();
            expect(res.body.data.user.mobile).toBe(mobile);
            expect(res.body.data.user.password).toBe("");

            const user = await datasource.getRepository(User).findOneBy({ mobile });
            await cleanupUser(datasource, user?.id);
        });

        it("returns 404 when the user does not exist", async () => {
            await request(app.getHttpServer())
                .post("/api/v1/auth/login")
                .send({ mobile: uniqueMobile(), password: "11111111" })
                .expect(404);
        });

        it("returns 400 when the password is wrong", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();
            const user = await datasource.getRepository(User).save({
                email,
                mobile,
                password: await import("bcrypt").then((b) => b.default.hash("11111111", 10)),
            });

            await request(app.getHttpServer())
                .post("/api/v1/auth/login")
                .send({ mobile, password: "22222222" })
                .expect(400);

            await cleanupUser(datasource, user.id);
        });
    });

    describe("POST /auth/refresh", () => {
        it("returns 200 and rotates the token (old one is revoked)", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();
            const password = "11111111";
            const user = await datasource.getRepository(User).save({
                email,
                mobile,
                password: await import("bcrypt").then((b) => b.default.hash(password, 10)),
            });

            const login = await request(app.getHttpServer())
                .post("/api/v1/auth/login")
                .send({ mobile, password })
                .expect(200);
            const refreshToken = login.body.data.refreshToken;

            const res = await request(app.getHttpServer())
                .post("/api/v1/auth/refresh")
                .send({ refreshToken })
                .expect(201);

            expect(res.body.data.accessToken).toBeTruthy();
            expect(res.body.data.refreshToken).toBeTruthy();

            // the old refresh token must now be rejected as revoked
            await request(app.getHttpServer())
                .post("/api/v1/auth/refresh")
                .send({ refreshToken })
                .expect(401);

            await cleanupUser(datasource, user.id);
        });

        it("returns 400 for a malformed refresh token", async () => {
            await request(app.getHttpServer())
                .post("/api/v1/auth/refresh")
                .send({ refreshToken: "not-a-real-token" })
                .expect(400);
        });
    });

    describe("POST /auth/logout/:userId", () => {
        it("revokes the user's refresh tokens so they can no longer be used", async () => {
            const email = uniqueEmail();
            const mobile = uniqueMobile();
            const password = "11111111";
            const user = await datasource.getRepository(User).save({
                email,
                mobile,
                password: await import("bcrypt").then((b) => b.default.hash(password, 10)),
            });

            const login = await request(app.getHttpServer())
                .post("/api/v1/auth/login")
                .send({ mobile, password })
                .expect(200);
            const refreshToken = login.body.data.refreshToken;

            await request(app.getHttpServer())
                .post(`/api/v1/auth/logout/${user.id}`)
                .expect(200);

            await request(app.getHttpServer())
                .post("/api/v1/auth/refresh")
                .send({ refreshToken })
                .expect(401);

            await cleanupUser(datasource, user.id);
        });
    });
});