import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class RefreshTokenDto {
    @ApiProperty({
        description: "the refresh token which you have"
    })
    @MaxLength(2048)
    @IsNotEmpty()
    @IsString()
    refreshToken: string
}