import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { DepartmentsEmployeeService } from '../services/department.employee.service.js';
import { Department } from '../entity/department.entity.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AllowedPermissions } from '../../../common/decorators/permission.decorator.js';

// /employee/departments/
@ApiBearerAuth()
@Controller('employee/departments')
export class DepartmentsEmployeeController {
    constructor(private readonly departmentsService: DepartmentsEmployeeService) { }

    // GET /employee/departments 
    @AllowedPermissions('department:read')
    @Get()
    async findAll(): Promise<Department[]> {
        return await this.departmentsService.findAll();
    }

    // GET /employee/departments/:id 
    @AllowedPermissions('department:read')
    @Get(':id')
    async findOne(@Param('id', ParseIntPipe) id: number): Promise<Department> {
        return await this.departmentsService.findOne(id);
    }
}