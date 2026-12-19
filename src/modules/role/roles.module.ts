import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Role } from "./entity/role.entity.js";
import { RolesController } from "./controllers/roles.controller.js";
import { RolesService } from "./services/roles.service.js";

@Module({
    imports: [TypeOrmModule.forFeature([Role])],
    controllers: [RolesController],
    providers: [RolesService],
    exports: [RolesService],
})
export class RoleModule { }