import { Injectable, BadRequestException, InternalServerErrorException, Logger, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, IsNull, QueryFailedError, Repository } from "typeorm";
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from "@nestjs/config";

import { User } from "../entity/user.entity.js";
import { RefreshToken } from "../entity/refresh-token.entity.js";
import { RegisterUserDto } from "../dto/register.dto.js";
import { IRefreshToken } from "../types/auth-response.types.js";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";
import { Role } from "../../role/entity/role.entity.js";
import { Permissions } from "../../permission/entity/permission.entity.js";
import { RequiredRoles } from "../../../common/decorators/role.decorator.js";

@Injectable()
export class AuthService {

    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User) private readonly userRepo: Repository<User>,
        @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
        @InjectRepository(RefreshToken) private readonly refreshTokenRepo: Repository<RefreshToken>,
        @InjectRepository(Permissions) private readonly permissionRepo: Repository<Permissions>,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService
    ) { }

    private isUniqueViolation(error: unknown): boolean {
        return (
            error instanceof QueryFailedError &&
            typeof error.driverError?.code === "string" &&
            (error.driverError.code as string) === "23505"
        );
    }

    private generateAccessRefreshTokens(accessTokenPayload: object, refreshTokenPayload: object) {
        // create access token
        const accessTokenString = this.jwtService.sign(accessTokenPayload, {
            secret: this.configService.get('JWT_ACCESS_SECRET'),
            expiresIn: this.configService.get('JWT_ACCESS_EXPIRE'),
        });

        // create refresh token
        const refreshTokenString = this.jwtService.sign(refreshTokenPayload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRE'),
        });

        return { accessTokenString, refreshTokenString }
    }

    async register(registerDTO: RegisterUserDto): Promise<User> {
        const { email, mobile, password, permissions: input_permissions } = registerDTO;

        try {
            // count users, first user is manager (subsequent users are employees) and has full permissions
            const userCount = await this.userRepo.count();
            const roleName = userCount === 0 ? UserRolesEnum.MANAGER : UserRolesEnum.EMPLOYEE;

            const role = await this.roleRepo.findOne({ where: { role_name: roleName } });
            if (!role) {
                throw new NotFoundException(`Role '${roleName}' not found.`);
            }

            const permissions: Permissions[] = [];
            if (userCount === 0) {
                const permissionsInDatabase = await this.permissionRepo.find();
                for (const per of permissionsInDatabase) {
                    permissions.push(per);
                }
            } else {
                const permissionsInDatabase = await this.permissionRepo.find({ where: { id: In(input_permissions) } });
                for (const per of permissionsInDatabase) {
                    permissions.push(per);
                }
            }

            // hash password and create new user
            const hashedPass = await bcrypt.hash(password, 10);
            const newUser = this.userRepo.create({ email, mobile, password: hashedPass, role, permissions });
            await this.userRepo.save(newUser);

            // replace password
            Object.assign(newUser, { password: "" });
            return newUser;
        } catch (error: any) {
            // check if the error is from unique indexes
            if (this.isUniqueViolation(error)) {
                this.logger.debug("A new register stopped tho to duplicated fields.");
                throw new BadRequestException(
                    "A user with this email or mobile number already exists.",
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong.");
        }
    }

    async validateUser(mobile: string, password: string): Promise<User> {
        try {
            // get user (we used query builder because we disclude selecting password column before)
            const user = await this.userRepo.createQueryBuilder("users")
                .select("users")
                .addSelect("users.password") // this selects password
                .leftJoinAndSelect("users.role", "role") // load the user's role relation
                .where("users.mobile = :mobile", { mobile })
                .getOne();
            if (!user) {
                throw new NotFoundException("No user found.");
            }

            // compare passwords
            const hashedPass = await bcrypt.compare(password, user.password);
            if (!hashedPass) {
                throw new BadRequestException("The password is not correct.");
            }

            Object.assign(user, { password: "" });
            return user;
        } catch (error) {
            if (error instanceof NotFoundException || error instanceof BadRequestException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong.");
        }
    }

    async login(user: User): Promise<IRefreshToken> {
        try {
            // check if there is any activated refresh token for user and revoke it
            const activatedTokens: RefreshToken[] = await this.refreshTokenRepo.find({ where: { user: { id: user.id }, revokedAt: IsNull() } });
            for (const token of activatedTokens) {
                token.revokedAt = new Date();
            }
            await this.refreshTokenRepo.save(activatedTokens);

            // generate payloads and tokens
            const accessTokenPayload = { sub: user.id, role: user.role };
            const refreshTokenPayload = { sub: user.id };
            const { accessTokenString, refreshTokenString } = this.generateAccessRefreshTokens(accessTokenPayload, refreshTokenPayload);

            // hashing refresh token
            const refreshTokenHashed = await bcrypt.hash(refreshTokenString, 10);

            // save to database
            const refreshToken = this.refreshTokenRepo.create({ tokenHash: refreshTokenHashed, user: user });
            await this.refreshTokenRepo.save(refreshToken);

            Object.assign(user, { password: "" });
            return { accessToken: accessTokenString, refreshToken: refreshTokenString, user };
        } catch (error) {
            // check if the error is from unique indexes
            if (this.isUniqueViolation(error)) {
                this.logger.debug(error);
                throw new BadRequestException(
                    "An error accure in token generation, try again.",
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong.");
        }
    }

    async refreshToken(providedRefreshToken: string): Promise<IRefreshToken> {
        try {
            // veryfy providedRefreshToken
            const payload = await this.jwtService.verifyAsync(providedRefreshToken, {
                secret: this.configService.get("JWT_REFRESH_SECRET"),
            });

            // get user id from providedRefreshToken
            const userId: number = payload.sub;

            // load user tokens which are not revoked
            const storedTokens: RefreshToken[] = await this.refreshTokenRepo.find({
                where: { user: { id: userId }, revokedAt: IsNull() },
                relations: { user: true },
            });

            // find matching token 
            let user: User | undefined;
            let matchedRow: RefreshToken | undefined;
            for (const stored of storedTokens) {
                if (await bcrypt.compare(providedRefreshToken, stored.tokenHash)) {
                    user = stored.user;
                    matchedRow = stored;
                    break;
                }
            }
            if (!user || !matchedRow) {
                throw new UnauthorizedException("Invalid refresh token.");
            }

            // Revoke the used token (which we call rotation)
            matchedRow.revokedAt = new Date();
            await this.refreshTokenRepo.save(matchedRow);

            // regenerate tokens and set it into database
            const { accessTokenString, refreshTokenString } =
                this.generateAccessRefreshTokens(
                    { sub: user.id, role: user.role },
                    { sub: user.id },
                );

            const refreshTokenHashed = await bcrypt.hash(refreshTokenString, 10);
            await this.refreshTokenRepo.save(
                this.refreshTokenRepo.create({
                    tokenHash: refreshTokenHashed,
                    user,
                }),
            );

            // done!
            Object.assign(user, { password: "" });
            return { accessToken: accessTokenString, refreshToken: refreshTokenString, user };
        } catch (error: any) {
            if (error.message.includes("jwt malformed") || error.message.includes("expired")) {
                this.logger.debug(error);
                throw new BadRequestException("The refresh token is not valid or expired");
            }

            if (error instanceof UnauthorizedException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong.");
        }
    }

    async logout(userId: number): Promise<void> {
        try {
            await this.refreshTokenRepo.createQueryBuilder()
                .update(RefreshToken)
                .set({ revokedAt: () => 'NOW()' })
                .where("userId = :id AND revokedAt IS NULL", { id: userId })
                .execute();
        } catch (error) {

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong.");
        }
    }

    async findUserById(userId: number): Promise<User> {
        try {
            const user = await this.userRepo.findOne({
                where: { id: userId },
                relations: { role: true, permissions: true },
            });
            if (!user) {
                throw new NotFoundException("User not found.");
            }

            return user;
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong.");
        }
    }
}
