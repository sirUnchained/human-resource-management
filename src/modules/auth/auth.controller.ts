import { Body, Controller, Post } from "@nestjs/common";
import { RegisterUserDto } from "./dto/register.dto.js";
import { AuthService } from "./auth.service.js";

// /auth/
@Controller("/auth")
export class AuthController {

    constructor(
        private readonly authService: AuthService
    ) { }

    // POST /auth/register
    @Post("/register")
    async registerUser(@Body() registerUserDto: RegisterUserDto) {
        return await this.authService.register(registerUserDto);
    }
}