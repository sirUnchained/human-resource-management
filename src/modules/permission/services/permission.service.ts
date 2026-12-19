import {
    ConflictException,
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Permissions } from "../entity/permission.entity.js";
import { CreatePermissionDto } from "../dto/create-permission.dto.js";
import { UpdatePermissionDto } from "../dto/update-permission.dto.js";

@Injectable()
export class PermissionsService {
    private readonly logger = new Logger(PermissionsService.name);

    constructor(
        @InjectRepository(Permissions)
        private readonly permissionRepository: Repository<Permissions>,
    ) { }

    async create(payload: CreatePermissionDto): Promise<Permissions> {
        try {
            const permission = this.permissionRepository.create(payload);
            return await this.permissionRepository.save(permission);
        } catch (error) {
            if (this.isUniqueViolation(error)) {
                this.logger.debug(error);
                throw new ConflictException(
                    `Permission '${payload.permission_name}' already exists.`,
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async findAll(): Promise<Permissions[]> {
        try {
            return await this.permissionRepository.find({
                order: { createdAt: "DESC" },
            });
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async findOne(id: number): Promise<Permissions> {
        try {
            const permission = await this.permissionRepository.findOne({
                where: { id },
            });
            if (!permission) {
                throw new NotFoundException(
                    `Permission with id ${id} not found.`,
                );
            }
            return permission;
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async update(
        id: number,
        payload: UpdatePermissionDto,
    ): Promise<Permissions> {
        try {
            const permission = await this.findOne(id);
            const merged = this.permissionRepository.merge(permission, payload);
            return await this.permissionRepository.save(merged);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            if (this.isUniqueViolation(error)) {
                this.logger.debug(error);
                throw new ConflictException(
                    `Permission '${payload.permission_name}' already exists.`,
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async remove(id: number): Promise<void> {
        try {
            const permission = await this.findOne(id);
            await this.permissionRepository.remove(permission);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    private isUniqueViolation(error: unknown): boolean {
        return (
            typeof error === "object" &&
            error !== null &&
            (error as { code?: string }).code === "23505"
        );
    }
}