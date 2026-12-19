import { CanActivate, ExecutionContext, ForbiddenException, Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { ROLES_KEY } from "../decorators/role.decorator.js";
import { UserRolesEnum } from "../../shared/enums/roles.enum.js";
import { AuthService } from "../../modules/auth/services/auth.service.js";

@Injectable()
export class RoleGuard implements CanActivate {
    private readonly logger = new Logger(RoleGuard.name);

    constructor(
        private readonly reflector: Reflector,
        private readonly authService: AuthService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        try {
            // get required roles to access route
            const requiredRoles = this.reflector.getAllAndOverride<UserRolesEnum[]>(ROLES_KEY, [
                context.getHandler(),
                context.getClass(),
            ]);
            if (!requiredRoles || requiredRoles.length === 0) {
                return true;
            }

            // get user id from the request
            const request = context.switchToHttp().getRequest();
            const userId = request.user?.id;

            // fetch the user (and their role) from the database by id
            const user = await this.authService.findUserById(userId);
            const userRole = user?.role?.role_name as UserRolesEnum | undefined;

            // compare fetched role with required roles
            if (userRole && requiredRoles.includes(userRole)) {
                return true;
            }

            throw new ForbiddenException("This route is protected and you cannot access it.");
        } catch (error) {
            if (error instanceof ForbiddenException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Something went wrong.");
        }
    }
}