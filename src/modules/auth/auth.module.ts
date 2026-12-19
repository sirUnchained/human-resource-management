import { Module } from "@nestjs/common";
import { AuthService } from "./services/auth.service.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./entity/user.entity.js";
import { RefreshToken } from "./entity/refresh-token.entity.js";
import { AuthController } from "./controllers/auth.controller.js";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtStrategy } from "./strategies/jwt.strategy.js";
import { PassportModule } from "@nestjs/passport";
import { Role } from "../role/entity/role.entity.js";
import { Permissions } from "../permission/entity/permission.entity.js";

@Module({
    imports: [
        TypeOrmModule.forFeature([User, RefreshToken, Role, Permissions]),
        PassportModule,
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                return {
                    secret: configService.getOrThrow("JWT_ACCESS_SECRET"),
                    signOptions: {
                        expiresIn: configService.getOrThrow("JWT_ACCESS_EXPIRE")
                    }
                }
            }
        })
    ],
    providers: [AuthService, JwtStrategy],
    controllers: [AuthController],
})
export class AuthModule { }