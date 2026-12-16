import { IsOptional, IsString, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FilterAttendanceDto {

    @ApiPropertyOptional({
        description: 'Start date',
        example: '1404/09/01',
    })
    @IsString({ message: 'Invalid start time format' })
    @Matches(
        /^(13|14)\d{2}\/(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])$/,
        {
            message:
                'Invalid start date format. Valid format: yyyy/mm/dd (e.g., 1404/09/26)',
        },
    )
    @IsOptional()
    startTime?: string;

    @ApiPropertyOptional({
        description: 'End date',
        example: '1404/09/31',
    })
    @IsString({ message: 'Invalid end time format' })
    @Matches(
        /^(13|14)\d{2}\/(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])$/,
        {
            message:
                'Invalid end date format. Valid format: yyyy/mm/dd (e.g., 1404/09/26)',
        },
    )
    @IsOptional()
    endTime?: string;
}