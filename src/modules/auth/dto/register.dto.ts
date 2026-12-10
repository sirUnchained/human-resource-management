import {
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    Length,
    MaxLength,
    MinLength,
} from "class-validator";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

export class RegisterUserDto {
    @IsEmail()
    @MaxLength(255)
    email: string;

    @IsString()
    @Length(11, 11, { message: "mobile must be exactly 11 characters" })
    mobile: string;

    @IsString()
    @MinLength(8)
    @MaxLength(128)
    password: string;

    @IsOptional()
    @IsEnum(UserRolesEnum)
    role?: UserRolesEnum;
}