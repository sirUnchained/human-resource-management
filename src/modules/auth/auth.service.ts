import { Injectable, BadRequestException, InternalServerErrorException, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { QueryFailedError, Repository } from "typeorm";
import * as bcrypt from 'bcrypt';

import { User } from "./entity/user.entity.js";
import { RefreshToken } from "./entity/refresh-token.entity.js";
import { RegisterUserDto } from "./dto/register.dto.js";
import { UserRolesEnum } from "../../shared/enums/roles.enum.js";

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User) private readonly userRepo: Repository<User>,
        @InjectRepository(RefreshToken) private readonly refreshTokenRepo: Repository<RefreshToken>,
    ) { }

    async register(registerDTO: RegisterUserDto): Promise<User> {
        const { email, mobile, password } = registerDTO;

        try {
            // count users, first user is manager
            const userCount = await this.userRepo.count();
            const role = userCount === 0 ? UserRolesEnum.MANAGER : UserRolesEnum.EMPLOYEE;

            // hash password and create new user
            const hashedPass = await bcrypt.hash(password, 10);
            const newUser = this.userRepo.create({ email, mobile, password: hashedPass, role });
            await this.userRepo.save(newUser);

            // replace password
            Object.assign(newUser, { password: "" });
            return newUser;
        } catch (error: any) {

            // check if the error is from unique indexes
            if (this.isUniqueViolation(error)) {
                throw new BadRequestException(
                    "A user with this email or mobile number already exists.",
                );
            }

            this.logger.error(error);
            throw new InternalServerErrorException("something went wrong");
        }
    }

    private isUniqueViolation(error: unknown): boolean {
        return (
            error instanceof QueryFailedError &&
            typeof error.driverError?.code === "string" &&
            (error.driverError.code as string) === "23505"
        );
    }

}