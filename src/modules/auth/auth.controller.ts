import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCreatedResponse, ApiBadRequestResponse } from "@nestjs/swagger";
import { RegisterUserDto } from "./dto/register.dto.js";
import { AuthService } from "./auth.service.js";
import { User } from "./entity/user.entity.js";

// /auth/
@ApiTags("auth")
@Controller("/auth")
export class AuthController {

    constructor(
        private readonly authService: AuthService
    ) { }

    // POST /auth/register
    @ApiOperation({
        summary: "Register a new user",
        description:
            "Creates a new user. The first user created in the database is automatically assigned the MANAGER role; all subsequent users are assigned the EMPLOYEE role.",
    })
    @ApiCreatedResponse({
        description: "The newly registered user.",
        type: User,
    })
    @ApiBadRequestResponse({
        description:
            "Validation failed, or a user with the given email/mobile already exists.",
    })
    @Post("/register")
    @HttpCode(HttpStatus.CREATED)
    async registerUser(@Body() registerUserDto: RegisterUserDto): Promise<User> {
        return await this.authService.register(registerUserDto);
    }
}