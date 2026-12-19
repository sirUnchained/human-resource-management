import { Injectable, InternalServerErrorException, Logger, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthService } from "../services/auth.service.js";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    private readonly logger = new Logger(JwtStrategy.name);

    constructor(
        private readonly authService: AuthService,
        private readonly configService: ConfigService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: configService.getOrThrow("JWT_ACCESS_SECRET")
        });
    }

    async validate(payload: any): Promise<unknown> {
        const userId = payload.sub;

        try {
            // finding user
            const user = await this.authService.findUserById(userId);
            if (!user) {
                throw new UnauthorizedException("User no longer exists.");
            }

            // return data
            return { id: user.id, role: user.role };
        } catch (error) {
            if (error instanceof UnauthorizedException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }
}