import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Attendance } from "./entity/attendance.entity.js";
import { User } from "../auth/entity/user.entity.js";
import { AttendanceEmployeeService } from "./services/attendance-employee.service.js";
import { AttendanceEmployeeController } from "./controllers/attendance-employee.controller.js";

@Module({
    imports: [TypeOrmModule.forFeature([Attendance, User])],
    providers: [AttendanceEmployeeService],
    controllers: [AttendanceEmployeeController]
})
export class AttendanceModule { }