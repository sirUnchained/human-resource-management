import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from 'bcrypt';

import { User } from "./entity/user.entity.js";
import { RefreshToken } from "./entity/refresh-token.entity.js";
import { RegisterUserDto } from "./dto/register.dto.js";

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User) private readonly userRepo: Repository<User>,
        @InjectRepository(RefreshToken) private readonly refreshTokenRepo: Repository<RefreshToken>,
    ) { }

    async register(registerDTO: RegisterUserDto): Promise<User> {
        const { email, mobile, password, role } = registerDTO;

        try {
            const hashedPass = await bcrypt.hash(password, 10);
            const newUser = this.userRepo.create({ email, mobile, password: hashedPass, role });
            return newUser;
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("somthing went wrong");
        }
    }
}