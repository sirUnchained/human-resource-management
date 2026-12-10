import {
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    Length,
    MaxLength,
    MinLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

export class RegisterUserDto {
    @ApiProperty({
        description: "The user's email address. Must be unique.",
        example: "john.doe@example.com",
        maxLength: 255,
    })
    @IsEmail()
    @MaxLength(255)
    email: string;

    @ApiProperty({
        description: "The user's mobile number. Must be exactly 11 characters and unique.",
        example: "09123456789",
        minLength: 11,
        maxLength: 11,
    })
    @IsString()
    @Length(11, 11, { message: "mobile must be exactly 11 characters" })
    mobile: string;

    @ApiProperty({
        description: "The user's password. Minimum 8 characters.",
        example: "P@ssw0rd!",
        minLength: 8,
        maxLength: 128,
        writeOnly: true,
    })
    @IsString()
    @MinLength(8)
    @MaxLength(128)
    password: string;

    @ApiPropertyOptional({
        description:
            "The user's role. Ignored on registration: the first user created is always assigned a MANAGER role, and all subsequent users an EMPLOYEE role.",
        enum: UserRolesEnum,
        example: UserRolesEnum.EMPLOYEE,
    })
    @IsOptional()
    @IsEnum(UserRolesEnum)
    role?: UserRolesEnum;
}