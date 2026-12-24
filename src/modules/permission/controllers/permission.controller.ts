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

import { Permissions } from "../entity/permission.entity.js";
import { CreatePermissionDto } from "../dto/create-permission.dto.js";
import { UpdatePermissionDto } from "../dto/update-permission.dto.js";
import { PermissionsService } from "../services/permission.service.js";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";
import { AllowedPermissions } from "../../../common/decorators/permission.decorator.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

// /admin/permissions — only MANAGER (admin) users can access these routes.
@ApiTags("permissions")
@ApiBearerAuth()
@RequiredRoles(UserRolesEnum.MANAGER)
@Controller("/admin/permissions")
export class PermissionsController {
    constructor(private readonly permissionsService: PermissionsService) { }

    // POST /admin/permissions
    @ApiOperation({
        summary: "Create a new permission",
        description:
            "Creates a new permission. permission_name must be unique and follow the 'action.resource' format, e.g. 'create.user'.",
    })
    @ApiCreatedResponse({
        description: "The newly created permission.",
        type: Permissions,
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:create")
    @Post()
    async create(
        @Body() createPermissionDto: CreatePermissionDto,
    ): Promise<Permissions> {
        return await this.permissionsService.create(createPermissionDto);
    }

    // GET /admin/permissions
    @ApiOperation({
        summary: "List all permissions",
        description: "Returns every permission persisted in the database.",
    })
    @ApiOkResponse({
        description: "The list of permissions.",
        type: Permissions,
        isArray: true,
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:read")
    @Get()
    async findAll(): Promise<Permissions[]> {
        return await this.permissionsService.findAll();
    }

    // GET /admin/permissions/:id
    @ApiOperation({
        summary: "Get a permission by id",
        description: "Returns a single permission matching the given id.",
    })
    @ApiOkResponse({
        description: "The requested permission.",
        type: Permissions,
    })
    @ApiNotFoundResponse({
        description: "No permission found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:read")
    @Get(":id")
    async findOne(
        @Param("id", ParseIntPipe) id: number,
    ): Promise<Permissions> {
        return await this.permissionsService.findOne(id);
    }

    // PATCH /admin/permissions/:id
    @ApiOperation({
        summary: "Update a permission",
        description:
            "Partially updates a permission. Updating to a permission_name that already exists fails.",
    })
    @ApiOkResponse({
        description: "The updated permission.",
        type: Permissions,
    })
    @ApiNotFoundResponse({
        description: "No permission found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:update")
    @Patch(":id")
    async update(
        @Param("id", ParseIntPipe) id: number,
        @Body() updatePermissionDto: UpdatePermissionDto,
    ): Promise<Permissions> {
        return await this.permissionsService.update(id, updatePermissionDto);
    }

    // DELETE /admin/permissions/:id
    @ApiOperation({
        summary: "Delete a permission",
        description: "Removes the permission matching the given id.",
    })
    @ApiOkResponse({
        description: "Result of the deletion.",
    })
    @ApiNotFoundResponse({
        description: "No permission found with the given id.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:delete")
    @Delete(":id")
    async remove(
        @Param("id", ParseIntPipe) id: number,
    ): Promise<{ success: boolean }> {
        await this.permissionsService.remove(id);
        return { success: true };
    }
}