import { Body, Controller, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCreatedResponse, ApiBadRequestResponse, ApiUnauthorizedResponse, ApiNotFoundResponse, ApiParam } from "@nestjs/swagger";

import { RegisterUserDto } from "../dto/register.dto.js";
import { AuthService } from "../services/auth.service.js";
import { User } from "../entity/user.entity.js";
import { LoginDto } from "../dto/login.dto.js";
import { RefreshTokenDto } from "../dto/refresh.dto.js";
import { PublicRoute } from "../../../common/decorators/public.decorator.js";

// /auth/
@PublicRoute()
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

    // POST /auth/login
    @ApiOperation({
        summary: "login user",
        description:
            "Creates new tokens and return them to client.",
    })
    @ApiBadRequestResponse({
        description:
            "Validation failed, or maybe password is wrong.",
    })
    @ApiNotFoundResponse({
        description: "no user found."
    })
    @Post("/login")
    @HttpCode(HttpStatus.OK)
    async loginUser(@Body() loginDto: LoginDto) {
        const user = await this.authService.validateUser(loginDto.mobile, loginDto.password);
        return await this.authService.login(user);
    }

    // POST /auth/refresh
    @ApiOperation({
        summary: "refresh tokent rotate",
        description:
            "analysis the token and act as needed.",
    })
    @ApiBadRequestResponse({
        description:
            "Validation failed, or token is not ok.",
    })
    @ApiUnauthorizedResponse({
        description: "token is not valid."
    })
    @Post("/refresh")
    async refreshingTokens(@Body() refreshingTokenDto: RefreshTokenDto) {
        return await this.authService.refreshToken(refreshingTokenDto.refreshToken);
    }

    // POST /auth/logout/{userId}
    @ApiOperation({
        summary: "logout",
        description:
            "Logout from current session",
    })
    @ApiUnauthorizedResponse({
        description: "token is not valid."
    })
    @ApiParam({ name: "userId", type: "number", required: true })
    @Post("/logout/:userId")
    async logout(@Param("userId", new ParseIntPipe()) userId: number) {
        return await this.authService.logout(userId);
    }
}