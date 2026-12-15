import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UnauthorizedException } from '@nestjs/common';
import { CreateDepartmentDto } from '../dto/create.dto.js';
import { UpdateDepartmentDto } from '../dto/update.dto.js';
import { Department } from '../entity/department.entity.js';
import { DepartmentsManagerService } from '../services/department.manager.service.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequiredRoles } from '../../../common/decorators/role.decorator.js';
import { UserRolesEnum } from '../../../shared/enums/roles.enum.js';


// /manager/departments
@ApiBearerAuth()
@RequiredRoles(UserRolesEnum.MANAGER)
@Controller('manager/departments')
export class DepartmentsManagerController {
  constructor(private readonly departmentsService: DepartmentsManagerService) { }

  // POST /admin/departments 
  @Post()
  async create(@Body() dto: CreateDepartmentDto): Promise<Department> {
    return await this.departmentsService.create(dto);
  }

  // GET /admin/departments 
  @Get()
  async findAll(): Promise<Department[]> {
    return await this.departmentsService.findAll();
  }

  // GET /admin/departments/:id 
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<Department> {
    return await this.departmentsService.findOne(id);
  }

  // PATCH /admin/departments/:id 
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDepartmentDto,
  ): Promise<Department> {
    return await this.departmentsService.update(id, dto);
  }

  // DELETE /admin/departments/:id 
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number): Promise<{ success: boolean }> {
    await this.departmentsService.remove(id);
    return { success: true };
  }
}