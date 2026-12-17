import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../entity/department.entity.js';

@Injectable()
export class DepartmentsEmployeeService {
    private readonly logger = new Logger(DepartmentsEmployeeService.name);

    constructor(
        @InjectRepository(Department)
        private readonly departmentRepository: Repository<Department>,
    ) { }

    async findAll(): Promise<Department[]> {
        try {
            return await this.departmentRepository.find({
                order: { name: 'ASC' },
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
}