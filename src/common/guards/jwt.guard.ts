import { ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Reflector } from "@nestjs/core";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator.js";
import { AuthService } from "../../modules/auth/services/auth.service.js";
import { Logger } from "@nestjs/common";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
    private logger = new Logger(JwtAuthGuard.name);

    constructor(
        private readonly reflector: Reflector,
        private readonly authService: AuthService,
    ) {
        super();
    }

    handleRequest<TUser = any>(err: any, user: any, info: any, context: ExecutionContext, status?: any): TUser {
        // base class handel invalid or expired token
        if (err || !user) {
            return super.handleRequest<TUser>(err, user, info, context, status);
        }

        // extract user id from token and fetch user from database 
        const result = this.authService.findUserById(user.id)
            .then(dbUser => {
                if (!dbUser) {
                    this.logger.debug("recived a token which in it's payload the id value is not valid");
                    throw new UnauthorizedException("User no longer exists");
                }
                // return the dbUer which becomes request.user
                return dbUser as TUser;
            })
            .catch(err => {
                this.logger.debug(err);
                throw new UnauthorizedException("Failed to load user");
            });

        return result as unknown as TUser;

    }

    canActivate(context: ExecutionContext) {
        // check if the route is marked as public; if so, skip JWT verification
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (isPublic) {
            return true;
        }

        // otherwise proceed with normal JWT verification
        return super.canActivate(context);
    }
}
