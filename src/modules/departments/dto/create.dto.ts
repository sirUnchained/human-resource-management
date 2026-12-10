import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDepartmentDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(256)
    name: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(512)
    description: string;
}