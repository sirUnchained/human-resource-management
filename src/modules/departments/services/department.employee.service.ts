import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../entity/department.entity.js';

@Injectable()
export class DepartmentsEmployeeService {
    constructor(
        @InjectRepository(Department)
        private readonly departmentRepository: Repository<Department>,
    ) { }

    async findAll(): Promise<Department[]> {
        return await this.departmentRepository.find({
            order: { name: 'ASC' },
        });
    }

    async findOne(id: number): Promise<Department> {
        const department = await this.departmentRepository.findOne({ where: { id } });
        if (!department) {
            throw new NotFoundException(`Department with id ${id} not found`);
        }
        return department;
    }
}