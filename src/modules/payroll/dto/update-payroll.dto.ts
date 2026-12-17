import { IsOptional, IsString, IsNumber, IsEnum, Min, Matches } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PayrollStatusEnum } from '../enums/payroll.enums.js';

export class UpdatePayrollDto {
    @ApiPropertyOptional({
        description: 'Salary period (format: YYYY-MM)',
        example: '1404/08',
    })
    @IsString({ message: 'Period must be a string' })
    @Matches(/^\d{4}\/\d{2}$/, { message: 'Period format is incorrect. It should be YYYY-MM (e.g., 1404/01)' })
    @IsOptional()
    salaryPeriod?: string;

    @ApiPropertyOptional({
        description: 'Base salary',
        example: 5000000,
    })
    @Type(() => Number)
    @IsNumber({}, { message: 'Base salary must be a number' })
    @Min(0, { message: 'Base salary cannot be negative' })
    @IsOptional()
    baseSalary?: number;

    @ApiPropertyOptional({
        description: 'Bonuses',
        example: 500000,
    })
    @Type(() => Number)
    @IsNumber({}, { message: 'Bonuses must be a number' })
    @Min(0, { message: 'Bonuses cannot be negative' })
    @IsOptional()
    bonuses?: number;

    @ApiPropertyOptional({
        description: 'Deductions',
        example: 200000,
    })
    @Type(() => Number)
    @IsNumber({}, { message: 'Deductions must be a number' })
    @Min(0, { message: 'Deductions cannot be negative' })
    @IsOptional()
    deductions?: number;

    @ApiPropertyOptional({
        description: 'Payment status',
        example: PayrollStatusEnum.PENDING,
        enum: PayrollStatusEnum,
    })
    @IsEnum(PayrollStatusEnum, { message: `Status must be ${PayrollStatusEnum.PAID} or ${PayrollStatusEnum.PENDING}` })
    @IsOptional()
    status?: PayrollStatusEnum;

    @ApiPropertyOptional({
        description: 'Additional notes',
        example: 'Payment completed',
    })
    @IsString({ message: 'Note must be a string' })
    @IsOptional()
    notes?: string;
}