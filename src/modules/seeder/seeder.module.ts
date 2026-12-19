import { Module } from "@nestjs/common";
import { SeederService } from "./services/seeder.service.js";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Role } from "../role/entity/role.entity.js";
import { Permissions } from "../permission/entity/permission.entity.js";

@Module({
    imports: [TypeOrmModule.forFeature([Role, Permissions])],
    providers: [SeederService]
})
export class SeederModule { }
