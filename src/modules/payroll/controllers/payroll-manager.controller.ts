import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
} from "@nestjs/common";
import {
    ApiTags,
    ApiOperation,
    ApiCreatedResponse,
    ApiOkResponse,
    ApiBadRequestResponse,
    ApiNotFoundResponse,
    ApiParam,
    ApiQuery,
    ApiBearerAuth,
} from "@nestjs/swagger";
import { PayrollManagerService } from "../services/payroll-manager.service.js";
import { CreatePayrollDto } from "../dto/create-payroll.dto.js";
import { UpdatePayrollDto } from "../dto/update-payroll.dto.js";
import { FilterPayrollDto } from "../dto/filter-payroll.dto.js";
import { Payroll } from "../entity/payroll.entity.js";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";
import { AllowedPermissions } from "../../../common/decorators/permission.decorator.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

// /payrolls
@ApiTags("payrolls")
@ApiBearerAuth()
@Controller("/payrolls")
@RequiredRoles(UserRolesEnum.MANAGER)
export class PayrollManagerController {

    constructor(
        private readonly payrollManagerService: PayrollManagerService
    ) { }

    // POST /payrolls
    @ApiOperation({
        summary: "Create a new payroll record",
        description:
            "Creates a payroll record for a given user and salary period. Fails if a payroll already exists for that user and period.",
    })
    @ApiCreatedResponse({
        description: "The newly created payroll record.",
        type: Payroll,
    })
    @ApiBadRequestResponse({
        description:
            "Validation failed, the user was not found, or a payroll already exists for the salary period.",
    })
    @AllowedPermissions("payroll:create")
    @Post()
    async createPayroll(@Body() createPayrollDto: CreatePayrollDto) {
        return await this.payrollManagerService.create(createPayrollDto);
    }

    // GET /payrolls
    @ApiOperation({
        summary: "List payroll records",
        description:
            "Returns all payroll records, optionally filtered by userId, salaryPeriod and status.",
    })
    @ApiOkResponse({
        description: "The list of payroll records.",
        type: [Payroll],
    })
    @ApiQuery({ name: "userId", required: false, type: Number })
    @ApiQuery({ name: "salaryPeriod", required: false, type: String })
    @ApiQuery({ name: "status", required: false, enum: ["pending", "paid"] })
    @AllowedPermissions("payroll:read")
    @Get()
    async findAllPayrolls(@Query() filters: FilterPayrollDto) {
        return await this.payrollManagerService.findAll(filters);
    }

    // GET /payrolls/:id
    @ApiOperation({
        summary: "Get a payroll record by id",
        description:
            "Returns the payroll record that matches the given payroll id.",
    })
    @ApiOkResponse({
        description: "The requested payroll record.",
        type: Payroll,
    })
    @ApiNotFoundResponse({
        description: "No payroll record found for the given id.",
    })
    @ApiParam({ name: "id", type: "number", required: true })
    @AllowedPermissions("payroll:read")
    @Get("/:id")
    async findPayroll(@Param("id", new ParseIntPipe()) id: number) {
        return await this.payrollManagerService.findOne(id);
    }

    // PATCH /payrolls/:id
    @ApiOperation({
        summary: "Update a payroll record",
        description:
            "Partially updates an existing payroll record by its id.",
    })
    @ApiOkResponse({
        description: "The updated payroll record.",
        type: Payroll,
    })
    @ApiBadRequestResponse({
        description: "Validation failed.",
    })
    @ApiNotFoundResponse({
        description: "No payroll record found for the given id.",
    })
    @ApiParam({ name: "id", type: "number", required: true })
    @AllowedPermissions("payroll:update")
    @Patch("/:id")
    async updatePayroll(
        @Param("id", new ParseIntPipe()) id: number,
        @Body() updatePayrollDto: UpdatePayrollDto,
    ) {
        return await this.payrollManagerService.update(id, updatePayrollDto);
    }

    // DELETE /payrolls/:id
    @ApiOperation({
        summary: "Delete a payroll record",
        description:
            "Removes the payroll record that matches the given payroll id.",
    })
    @ApiOkResponse({
        description: "The payroll record was successfully deleted.",
    })
    @ApiNotFoundResponse({
        description: "No payroll record found for the given id.",
    })
    @ApiParam({ name: "id", type: "number", required: true })
    @AllowedPermissions("payroll:delete")
    @Delete("/:id")
    async removePayroll(@Param("id", new ParseIntPipe()) id: number) {
        return await this.payrollManagerService.remove(id);
    }
}