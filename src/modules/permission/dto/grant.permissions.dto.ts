import {
    ArrayMinSize,
    IsArray,
    IsInt,
    IsPositive,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";

export class GrantPermissionsDto {
    @ApiProperty({
        description: "The ids of the permissions to grant to the user.",
        example: [1, 2, 3],
        isArray: true,
        type: Number,
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsPositive({ each: true })
    @IsInt({ each: true })
    @Type(() => Number)
    permissionIds: number[];
}