import { IsEnum, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

export class CreateRoleDto {
    @ApiProperty({
        description: "The role name. Must be one of the allowed system roles.",
        enum: UserRolesEnum,
        example: UserRolesEnum.EMPLOYEE,
    })
    @IsNotEmpty()
    @IsEnum(UserRolesEnum)
    role_name: UserRolesEnum;
}