import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UnauthorizedException } from '@nestjs/common';
import { CreateDepartmentDto } from '../dto/create.dto.js';
import { UpdateDepartmentDto } from '../dto/update.dto.js';
import { Department } from '../entity/department.entity.js';
import { DepartmentsManagerService } from '../services/department.manager.service.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RequiredRoles } from '../../../common/decorators/role.decorator.js';
import { AllowedPermissions } from '../../../common/decorators/permission.decorator.js';
import { UserRolesEnum } from '../../../shared/enums/roles.enum.js';


// /manager/departments
@ApiBearerAuth()
@RequiredRoles(UserRolesEnum.MANAGER)
@Controller('manager/departments')
export class DepartmentsManagerController {
  constructor(private readonly departmentsService: DepartmentsManagerService) { }

  // POST /admin/departments 
  @AllowedPermissions('department:create')
  @Post()
  async create(@Body() dto: CreateDepartmentDto): Promise<Department> {
    return await this.departmentsService.create(dto);
  }

  // GET /admin/departments 
  @AllowedPermissions('department:read')
  @Get()
  async findAll(): Promise<Department[]> {
    return await this.departmentsService.findAll();
  }

  // GET /admin/departments/:id 
  @AllowedPermissions('department:read')
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<Department> {
    return await this.departmentsService.findOne(id);
  }

  // PATCH /admin/departments/:id 
  @AllowedPermissions('department:update')
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDepartmentDto,
  ): Promise<Department> {
    return await this.departmentsService.update(id, dto);
  }

  // DELETE /admin/departments/:id 
  @AllowedPermissions('department:delete')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number): Promise<{ success: boolean }> {
    await this.departmentsService.remove(id);
    return { success: true };
  }
}