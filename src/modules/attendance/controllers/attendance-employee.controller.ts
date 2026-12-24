import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiBearerAuth } from "@nestjs/swagger";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";
import { AllowedPermissions } from "../../../common/decorators/permission.decorator.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";
import { AttendanceEmployeeService } from "../services/attendance-employee.service.js";
import { CheckInOutDto } from "../dto/check-in-out.dto.js";
import { GetUserData } from "../../../common/decorators/user.decorator.js";
import { Attendance } from "../entity/attendance.entity.js";
import { FilterAttendanceDto } from "../dto/filter-attemdance.dto.js";


@ApiBearerAuth()
@Controller('employee/attendance')
export class AttendanceEmployeeController {
    constructor(private readonly attendanceService: AttendanceEmployeeService) { }

    // POST employee/attendance/check-in
    @RequiredRoles(UserRolesEnum.EMPLOYEE, UserRolesEnum.MANAGER)
    @AllowedPermissions('attendance:create')
    @Post('check-in')
    async checkIn(
        @Body() dto: CheckInOutDto,
        @GetUserData() user: { id: number, role: string }
    ): Promise<Attendance> {
        return await this.attendanceService.checkIn(user.id, dto.j_date, dto.notes)
    }

    // POST employee/attendance/check-out
    @RequiredRoles(UserRolesEnum.EMPLOYEE, UserRolesEnum.MANAGER)
    @AllowedPermissions('attendance:update')
    @Post('check-out')
    async checkOut(
        @Body() dto: CheckInOutDto,
        @GetUserData() user: { id: number, role: string }
    ): Promise<Attendance> {
        return await this.attendanceService.checkOut(user.id, dto.j_date, dto.notes)
    }

    // GET employee/attendance/
    @RequiredRoles(UserRolesEnum.MANAGER, UserRolesEnum.EMPLOYEE)
    @AllowedPermissions('attendance:read')
    @Get()
    async findMyAttendance(
        @Query() filters: FilterAttendanceDto,
        @GetUserData() user: { id: number }
    ): Promise<Attendance[]> {
        return await this.attendanceService.findMyAttendance(user.id, filters)
    }
}