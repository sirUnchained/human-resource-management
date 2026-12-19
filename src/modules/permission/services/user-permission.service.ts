import {
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";

import { User } from "../../auth/entity/user.entity.js";
import { Permissions } from "../entity/permission.entity.js";
import { GrantPermissionsDto } from "../dto/grant.permissions.dto.js";

@Injectable()
export class UserPermissionsService {
    private readonly logger = new Logger(UserPermissionsService.name);

    constructor(
        @InjectRepository(User)
        private readonly userRepo: Repository<User>,
        @InjectRepository(Permissions)
        private readonly permissionRepo: Repository<Permissions>,
    ) { }

    async grant(userId: number, dto: GrantPermissionsDto): Promise<User> {
        try {
            // ensure the target user exists
            const user = await this.userRepo.findOne({
                where: { id: userId },
                relations: { permissions: true },
            });
            if (!user) {
                throw new NotFoundException(`User with id ${userId} not found.`);
            }

            // ensure all referenced permissions exist
            const foundPermissions = await this.permissionRepo.find({
                where: { id: In(dto.permissionIds) },
            });
            if (foundPermissions.length !== dto.permissionIds.length) {
                throw new NotFoundException(
                    "One or more of the given permissions do not exist.",
                );
            }

            // merge the new permissions into the user's existing ones (dedupe by id)
            const existingIds = new Set(
                (user.permissions ?? []).map((permission) => permission.id),
            );
            for (const permission of foundPermissions) {
                if (!existingIds.has(permission.id)) {
                    user.permissions.push(permission);
                }
            }

            await this.userRepo.save(user);
            return await this.userRepo.findOne({
                where: { id: userId },
                relations: { permissions: true },
            }) as User; // In first line on grant function we already make sure it exists
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async revoke(userId: number, permissionIds: number[]): Promise<User> {
        try {
            const user = await this.userRepo.findOne({
                where: { id: userId },
                relations: { permissions: true },
            });
            if (!user) {
                throw new NotFoundException(`User with id ${userId} not found.`);
            }

            const revokeSet = new Set(permissionIds);
            user.permissions = (user.permissions ?? []).filter(
                (permission) => !revokeSet.has(permission.id),
            );

            await this.userRepo.save(user);
            return await this.userRepo.findOne({
                where: { id: userId },
                relations: { permissions: true },
            }) as User; // In first line on revoke function we already make sure it exists
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async getUserPermissions(userId: number): Promise<Permissions[]> {
        try {
            const user = await this.userRepo.findOne({
                where: { id: userId },
                relations: { permissions: true },
            });
            if (!user) {
                throw new NotFoundException(`User with id ${userId} not found.`);
            }

            return user.permissions ?? [];
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }
}