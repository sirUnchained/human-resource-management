import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { RequiredRoles } from "../decorators/role.decorator.js";
import { PERMISSIONS_KEY } from "../decorators/permission.decorator.js";
import { Logger } from "@nestjs/common";
import { User } from "../../modules/auth/entity/user.entity.js";
import { permission } from "process";

@Injectable()
export class PermissionGuard implements CanActivate {
    private logger = new Logger(PermissionGuard.name);

    constructor(
        private readonly reflector: Reflector
    ) { }

    canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
        const requredPermissions: string[] | null = this.reflector.getAllAndOverride(PERMISSIONS_KEY, [context.getClass(), context.getHandler()]);
        if (!requredPermissions) {
            return true;
        }

        let allowedToAccess = false;
        const currentUser: User = context.switchToHttp().getRequest().user;

        // loop insid users permissions and required permissions to
        // find out user has permission or not
        for (let i = 0; i < requredPermissions.length; i++) {
            const neededPermission = requredPermissions[i];
            for (let i = 0; i < currentUser.permissions.length; i++) {
                const userPermission = currentUser.permissions[i];
                if (neededPermission !== userPermission.permission_name) {
                    allowedToAccess = false;
                } else {
                    allowedToAccess = true;
                    break;
                }
            }
        }

        if (!allowedToAccess) {
            throw new ForbiddenException(`This route is protected, required permissions are: [ ${requredPermissions.join(' ')} ]`)
        }

        return allowedToAccess;
    }
}