import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
} from "@nestjs/common";
import {
    ApiBearerAuth,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from "@nestjs/swagger";

import { User } from "../../auth/entity/user.entity.js";
import { Permissions } from "../entity/permission.entity.js";
import { GrantPermissionsDto } from "../dto/grant.permissions.dto.js";
import { UserPermissionsService } from "../services/user-permission.service.js";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";
import { AllowedPermissions } from "../../../common/decorators/permission.decorator.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

// /admin/users/:userId/permissions ... only MANAGER (admin) users can access.
@ApiTags("users-permissions")
@ApiBearerAuth()
@RequiredRoles(UserRolesEnum.MANAGER)
@Controller("/admin/users/:userId/permissions")
export class UserPermissionsController {
    constructor(
        private readonly userPermissionsService: UserPermissionsService,
    ) { }

    // POST /admin/users/:userId/permissions
    @ApiOperation({
        summary: "Grant permissions to a user",
        description:
            "Adds the given permissions to the user. Already-granted permissions are ignored.",
    })
    @ApiOkResponse({
        description: "The user with their updated list of permissions.",
        type: User,
    })
    @ApiNotFoundResponse({
        description: "User or one of the given permissions not found.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:update")
    @Post()
    async grant(
        @Param("userId", ParseIntPipe) userId: number,
        @Body() dto: GrantPermissionsDto,
    ): Promise<User> {
        return await this.userPermissionsService.grant(userId, dto);
    }

    // GET /admin/users/:userId/permissions
    @ApiOperation({
        summary: "Get a user's permissions",
        description: "Returns the list of permissions the user currently holds.",
    })
    @ApiOkResponse({
        description: "The user's list of permissions.",
        type: Permissions,
        isArray: true,
    })
    @ApiNotFoundResponse({
        description: "User not found.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:read")
    @Get()
    async getPermissions(
        @Param("userId", ParseIntPipe) userId: number,
    ): Promise<Permissions[]> {
        return await this.userPermissionsService.getUserPermissions(userId);
    }

    // DELETE /admin/users/:userId/permissions/:permissionId
    @ApiOperation({
        summary: "Revoke a permission from a user",
        description:
            "Removes a single permission from the user. Not-found permissions are ignored.",
    })
    @ApiOkResponse({
        description: "The user with their updated list of permissions.",
        type: User,
    })
    @ApiNotFoundResponse({
        description: "User not found.",
    })
    @ApiForbiddenResponse({
        description: "Only users with the manager role can access this route.",
    })
    @AllowedPermissions("permission:update")
    @Delete(":permissionId")
    async revokeOne(
        @Param("userId", ParseIntPipe) userId: number,
        @Param("permissionId", ParseIntPipe) permissionId: number,
    ): Promise<User> {
        return await this.userPermissionsService.revoke(userId, [
            permissionId,
        ]);
    }
}