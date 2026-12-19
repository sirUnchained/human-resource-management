import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreatePermissionDto {
    @ApiProperty({
        description:
            "The permission name. Must be unique and follow the 'action.resource' format.",
        example: "create.user",
        minLength: 3,
        maxLength: 256,
    })
    @IsString()
    @IsNotEmpty()
    @MinLength(3)
    @MaxLength(256)
    @Matches(/^[a-z]+\.[a-z]+$/, {
        message:
            "permission_name must be in the form of 'action.resource', e.g. 'create.user'",
    })
    permission_name: string;
}