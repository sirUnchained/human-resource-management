import { IsOptional, IsString, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';


export class CheckInOutDto {

    @ApiPropertyOptional({
        description: 'Optional note for check-in or check-out',
        example: 'Late check-in due to traffic',
    })
    @IsString({ message: 'Note must be a string' })
    @IsOptional()
    notes?: string;

    @ApiPropertyOptional({
        description: 'Send the day date',
        example: '1404/09/26',
    })
    @IsString({ message: 'Date must be a string' })
    @Matches(
        /^(13|14)\d{2}\/(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])$/,
        {
            message:
                'Invalid date format. Valid format: yyyy/mm/dd (e.g., 1404/09/26)',
        },
    )
    @IsOptional()
    j_date: string;
}