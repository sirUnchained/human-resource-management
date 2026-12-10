import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Department } from "./entity/department.entity.js";
import { DepartmentsEmployeeController } from "./controllers/department.employee.controller.js";
import { DepartmentsManagerController } from "./controllers/department.manager.controller.js";
import { DepartmentsEmployeeService } from "./services/department.employee.service.js";
import { DepartmentsManagerService } from "./services/department.manager.service.js";

@Module({
    imports: [TypeOrmModule.forFeature([Department])],
    controllers: [DepartmentsEmployeeController, DepartmentsManagerController],
    providers: [DepartmentsEmployeeService, DepartmentsManagerService],
})
export class DepartmentModule { }