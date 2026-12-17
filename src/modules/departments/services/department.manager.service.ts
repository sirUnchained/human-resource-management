import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../entity/department.entity.js';
import { CreateDepartmentDto } from '../dto/create.dto.js';
import { UpdateDepartmentDto } from '../dto/update.dto.js';


@Injectable()
export class DepartmentsManagerService {
    private readonly logger = new Logger(DepartmentsManagerService.name);

    constructor(
        @InjectRepository(Department)
        private readonly departmentRepository: Repository<Department>,
    ) { }

    async create(payload: CreateDepartmentDto): Promise<Department> {
        try {
            const department = this.departmentRepository.create(payload);
            return await this.departmentRepository.save(department);
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async findAll(): Promise<Department[]> {
        try {
            return await this.departmentRepository.find({
                order: { createdAt: 'DESC' },
            });
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async findOne(id: number): Promise<Department> {
        try {
            const department = await this.departmentRepository.findOne({ where: { id } });
            if (!department) {
                throw new NotFoundException(`Department with id ${id} not found`);
            }
            return department;
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async update(id: number, payload: UpdateDepartmentDto): Promise<Department> {
        try {
            const department = await this.findOne(id);
            const merged = this.departmentRepository.merge(department, payload);
            return await this.departmentRepository.save(merged);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async remove(id: number): Promise<void> {
        try {
            const department = await this.findOne(id);
            await this.departmentRepository.remove(department);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }
}