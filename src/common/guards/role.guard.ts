import { CanActivate, ExecutionContext, ForbiddenException, Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { ROLES_KEY } from "../decorators/role.decorator.js";
import { UserRolesEnum } from "../../shared/enums/roles.enum.js";
import { User } from "../../modules/auth/entity/user.entity.js";

@Injectable()
export class RoleGuard implements CanActivate {
    private readonly logger = new Logger();
    constructor(
        private reflector: Reflector,
    ) { }

    canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
        try {
            // get requred roles to access route
            const requiredRoles = this.reflector.getAllAndOverride<UserRolesEnum[]>(ROLES_KEY, [
                context.getHandler(),
                context.getClass(),
            ]);
            if (!requiredRoles) {
                return true;
            }

            // get user data from context and compare with requred roles
            const userData = context.switchToHttp().getRequest().user as User;
            const userRole = userData?.role?.role_name;
            const hasAccess = requiredRoles.includes(userRole as UserRolesEnum);
            if (hasAccess) {
                return true;
            }

            throw new ForbiddenException("This route is protected and you cannot access it.");
        } catch (error) {
            if (error instanceof ForbiddenException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }
}