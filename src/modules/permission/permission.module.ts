import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "../auth/entity/user.entity.js";
import { Permissions } from "./entity/permission.entity.js";
import { PermissionsController } from "./controllers/permission.controller.js";
import { PermissionsService } from "./services/permission.service.js";
import { UserPermissionsController } from "./controllers/user-permission.controller.js";
import { UserPermissionsService } from "./services/user-permission.service.js";

@Module({
    imports: [TypeOrmModule.forFeature([Permissions, User])],
    controllers: [PermissionsController, UserPermissionsController],
    providers: [PermissionsService, UserPermissionsService],
    exports: [PermissionsService, UserPermissionsService],
})
export class PermissionModule { }