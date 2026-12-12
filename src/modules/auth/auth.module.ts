import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./entity/user.entity.js";
import { RefreshToken } from "./entity/refresh-token.entity.js";
import { AuthController } from "./auth.controller.js";
import { JwtModule } from "@nestjs/jwt";

@Module({
    imports: [TypeOrmModule.forFeature([User, RefreshToken]), JwtModule],
    providers: [AuthService],
    controllers: [AuthController],
})
export class AuthModule { }