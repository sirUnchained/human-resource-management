import {
    ConflictException,
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Role } from "../entity/role.entity.js";
import { CreateRoleDto } from "../dto/create-role.dto.js";
import { UpdateRoleDto } from "../dto/update-role.dto.js";

@Injectable()
export class RolesService {
    private readonly logger = new Logger(RolesService.name);

    constructor(
        @InjectRepository(Role)
        private readonly roleRepository: Repository<Role>,
    ) { }

    async create(payload: CreateRoleDto): Promise<Role> {
        try {
            const role = this.roleRepository.create(payload);
            return await this.roleRepository.save(role);
        } catch (error) {
            if (this.isUniqueViolation(error)) {
                this.logger.debug(error);
                throw new ConflictException(
                    `Role '${payload.role_name}' already exists.`,
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async findAll(): Promise<Role[]> {
        try {
            return await this.roleRepository.find({
                order: { createdAt: "DESC" },
            });
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async findOne(id: number): Promise<Role> {
        try {
            const role = await this.roleRepository.findOne({
                where: { id },
            });
            if (!role) {
                throw new NotFoundException(`Role with id ${id} not found.`);
            }
            return role;
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async update(id: number, payload: UpdateRoleDto): Promise<Role> {
        try {
            const role = await this.findOne(id);
            const merged = this.roleRepository.merge(role, payload);
            return await this.roleRepository.save(merged);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            if (this.isUniqueViolation(error)) {
                this.logger.debug(error);
                throw new ConflictException(
                    `Role '${payload.role_name}' already exists.`,
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }

    async remove(id: number): Promise<void> {
        try {
            const role = await this.findOne(id);
            await this.roleRepository.remove(role);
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