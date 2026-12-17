import { IsOptional, IsInt, IsString, Matches, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FilterPayrollDto {
    @ApiPropertyOptional({
        description: 'User ID (only for admins)',
        example: 1,
    })
    @Type(() => Number)
    @IsInt({ message: 'User ID must be an integer' })
    @Min(1, { message: 'User ID must be greater than zero' })
    @IsOptional()
    userId?: number;

    @ApiPropertyOptional({
        description: 'Salary period (format: YYYY-MM)',
        example: '1404/08',
    })
    @IsString({ message: 'Period must be a string' })
    @Matches(/^\d{4}\/\d{2}$/, { message: 'Period format is incorrect. It should be YYYY-MM (e.g., 1404/01)' })
    @IsOptional()
    salaryPeriod?: string;

    @ApiPropertyOptional({
        description: 'Payment status',
        example: 'paid',
        enum: ['pending', 'paid'],
    })
    @IsOptional()
    status?: 'pending' | 'paid';
}