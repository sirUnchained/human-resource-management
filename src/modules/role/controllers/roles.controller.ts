import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
} from "@nestjs/common";
import {
    ApiBearerAuth,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from "@nestjs/swagger";

import { Role } from "../entity/role.entity.js";
import { CreateRoleDto } from "../dto/create-role.dto.js";
import { UpdateRoleDto } from "../dto/update-role.dto.js";
import { RolesService } from "../services/roles.service.js";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";
import { AllowedPermissions } from "../../../common/decorators/permission.decorator.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

// /admin/roles — only MANAGER (admin) users can access these routes.
@ApiTags("roles")
@ApiBearerAuth()
@RequiredRoles(UserRolesEnum.MANAGER)
@Controller("/admin/roles")
export class RolesController {
    constructor(private readonly rolesService: RolesService) { }

    // POST /admin/roles
    @ApiOperation({
        summary: "Create a new role",
        description: "Creates a new role. role_name must be a valid system role.",
    })
    @ApiCreatedResponse({
        description: "The newly created role.",
        type: Role,
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("role:create")
    @Post()
    async create(@Body() createRoleDto: CreateRoleDto): Promise<Role> {
        return await this.rolesService.create(createRoleDto);
    }

    // GET /admin/roles
    @ApiOperation({
        summary: "List all roles",
        description: "Returns every role persisted in the database.",
    })
    @ApiOkResponse({
        description: "The list of roles.",
        type: Role,
        isArray: true,
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("role:read")
    @Get()
    async findAll(): Promise<Role[]> {
        return await this.rolesService.findAll();
    }

    // GET /admin/roles/:id
    @ApiOperation({
        summary: "Get a role by id",
        description: "Returns a single role matching the given id.",
    })
    @ApiOkResponse({
        description: "The requested role.",
        type: Role,
    })
    @ApiNotFoundResponse({
        description: "No role found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("role:read")
    @Get(":id")
    async findOne(@Param("id", ParseIntPipe) id: number): Promise<Role> {
        return await this.rolesService.findOne(id);
    }

    // PATCH /admin/roles/:id
    @ApiOperation({
        summary: "Update a role",
        description:
            "Partially updates a role. Updating to a role_name that already exists fails.",
    })
    @ApiOkResponse({
        description: "The updated role.",
        type: Role,
    })
    @ApiNotFoundResponse({
        description: "No role found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("role:update")
    @Patch(":id")
    async update(
        @Param("id", ParseIntPipe) id: number,
        @Body() updateRoleDto: UpdateRoleDto,
    ): Promise<Role> {
        return await this.rolesService.update(id, updateRoleDto);
    }

    // DELETE /admin/roles/:id
    @ApiOperation({
        summary: "Delete a role",
        description: "Removes the role matching the given id.",
    })
    @ApiOkResponse({
        description: "Result of the deletion.",
    })
    @ApiNotFoundResponse({
        description: "No role found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("role:delete")
    @Delete(":id")
    async remove(
        @Param("id", ParseIntPipe) id: number,
    ): Promise<{ success: boolean }> {
        await this.rolesService.remove(id);
        return { success: true };
    }
}