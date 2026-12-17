import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import { Attendance } from "../entity/attendance.entity.js";
import { FilterAttendanceDto } from "../dto/filter-attemdance.dto.js";

@Injectable()
export class AttendanceEmployeeService {
    private readonly logger = new Logger(AttendanceEmployeeService.name);

    constructor(
        @InjectRepository(Attendance)
        private readonly attendanceRepo: Repository<Attendance>
    ) { }

    async checkIn(userId: number, j_date: string, notes?: string) {
        try {
            if (!j_date) {
                throw new BadRequestException('Please provide a date');
            }

            const opened_attendance = await this.attendanceRepo.find({
                where: {
                    user: { id: userId },
                    checkOutTime: IsNull(),
                    j_date: j_date
                }
            });
            if (opened_attendance.length) {
                throw new BadRequestException('You have an open attendance record that you have not checked out yet');
            }

            const attendance = this.attendanceRepo.create({
                user: { id: userId } as any,
                checkInTime: new Date(),
                notes: notes || null,
                j_date
            })
            return await this.attendanceRepo.save(attendance);
        } catch (error) {
            if (error instanceof BadRequestException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async checkOut(userId: number, j_date: string, notes?: string) {
        try {
            const attendance = await this.attendanceRepo.findOne({
                where: {
                    user: { id: userId },
                    checkOutTime: IsNull(),
                    j_date
                },
                order: { checkInTime: 'DESC' }
            });
            if (!attendance) {
                throw new NotFoundException('No check-in record without check-out was found!');
            }

            attendance.checkOutTime = new Date();
            if (notes) {
                attendance.notes = attendance.notes ? `${attendance.notes} - ${notes}` : notes;
            }
            return await this.attendanceRepo.save(attendance);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async findMyAttendance(userId: number, filters: FilterAttendanceDto) {
        try {
            const queryBuilder = this.attendanceRepo
                .createQueryBuilder('attendances')
                .where('attendances.userId = :userId', { userId });

            if (filters.startTime) {
                queryBuilder.andWhere('attendances.j_date >= :startTime', {
                    startTime: filters.startTime
                });
            }

            if (filters.endTime) {
                queryBuilder.andWhere('attendances.j_date <= :endTime', {
                    endTime: filters.endTime
                });
            }

            return await queryBuilder
                .orderBy('attendances.checkInTime', 'DESC')
                .getMany();
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }
}