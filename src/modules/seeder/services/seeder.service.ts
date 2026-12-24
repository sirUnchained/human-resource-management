import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Role } from "../../role/entity/role.entity.js";
import { Repository } from "typeorm";
import { Permissions } from "../../permission/entity/permission.entity.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

@Injectable()
export class SeederService implements OnApplicationBootstrap {
    private readonly logger = new Logger(SeederService.name);

    constructor(
        @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
        @InjectRepository(Permissions) private readonly permissionRepo: Repository<Permissions>,
    ) { }

    async onApplicationBootstrap() {
        // permissions
        const permissionData = [
            // user
            'user:create',
            'user:update',
            'user:read',
            'user:delete',
            // role
            'role:create',
            'role:update',
            'role:read',
            'role:delete',
            // permission
            'permission:create',
            'permission:update',
            'permission:read',
            'permission:delete',
            // department
            'department:create',
            'department:update',
            'department:read',
            'department:delete',
            // attendance
            'attendance:create',
            'attendance:update',
            'attendance:read',
            // payroll
            'payroll:create',
            'payroll:update',
            'payroll:read',
            'payroll:delete',
        ];

        for (const permissionName of permissionData) {
            const permission = await this.permissionRepo.findOne({ where: { permission_name: permissionName } });
            if (!permission) {
                const newPermission = await this.permissionRepo.create({ permission_name: permissionName });
                await this.permissionRepo.save(newPermission);
            }
        };

        // roles

        for (const roleName of Object.values(UserRolesEnum)) {
            const checkRole = await this.roleRepo.findOne({ where: { role_name: roleName } });
            if (!checkRole) {
                const newRole = this.roleRepo.create({ role_name: roleName });
                await this.roleRepo.save(newRole);
            }
        }

        this.logger.log("Seeder is getting started.");
    }
}