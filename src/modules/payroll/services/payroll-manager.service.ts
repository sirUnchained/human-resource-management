import { BadRequestException, Injectable, NotFoundException, Logger, InternalServerErrorException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Payroll } from "../entity/payroll.entity.js";
import { Repository } from "typeorm";
import { User } from "../../auth/entity/user.entity.js";
import { CreatePayrollDto } from "../dto/create-payroll.dto.js";
import { PayrollStatusEnum } from "../enums/payroll.enums.js";
import { UpdatePayrollDto } from "../dto/update-payroll.dto.js";
import { FilterPayrollDto } from "../dto/filter-payroll.dto.js";

@Injectable()
export class PayrollManagerService {
    private readonly logger = new Logger(PayrollManagerService.name);

    constructor(
        @InjectRepository(Payroll) private readonly payrollRepo: Repository<Payroll>,
        @InjectRepository(User) private readonly userRepo: Repository<User>,
    ) { }

    async create(createPayrollDto: CreatePayrollDto) {
        try {
            const user = await this.userRepo.findOne({ where: { id: createPayrollDto.userId } });
            if (!user) {
                throw new NotFoundException("user not found.");
            }

            const checkPayrollExists = await this.payrollRepo.findOne({
                where: {
                    user: { id: user.id },
                    salaryPeriod: createPayrollDto.salaryPeriod
                }
            });
            if (checkPayrollExists) {
                throw new BadRequestException("payroll already exists.");
            }

            const bonuses = createPayrollDto.bonuses || 0;
            const deduction = createPayrollDto.deductions || 0;
            const totalAmount = createPayrollDto.baseSalary + bonuses - deduction;

            let paymentDate;
            if (createPayrollDto.status) {
                if (createPayrollDto.status == PayrollStatusEnum.PAID) paymentDate = new Date();
            }

            const payroll = this.payrollRepo.create({
                user,
                salaryPeriod: createPayrollDto.salaryPeriod,
                baseSalary: createPayrollDto.baseSalary,
                bonuses,
                deduction,
                totalAmount,
                paymentDate: paymentDate || null,
                status: createPayrollDto.status || PayrollStatusEnum.PENDING,
                notes: createPayrollDto.notes || null
            });

            return await this.payrollRepo.save(payroll);
        } catch (error) {
            if (error instanceof NotFoundException || error instanceof BadRequestException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async update(id: number, dto: UpdatePayrollDto) {
        try {
            const payroll = await this.findOne(id);

            if (dto.salaryPeriod) payroll.salaryPeriod = dto.salaryPeriod;
            if (dto.baseSalary) payroll.baseSalary = dto.baseSalary;
            if (dto.bonuses) payroll.bonuses = dto.bonuses;
            if (dto.deductions) payroll.deduction = dto.deductions;

            if (dto.status) {
                payroll.status = dto.status;
                if (dto.status == PayrollStatusEnum.PAID && !payroll.paymentDate) {
                    payroll.paymentDate = new Date();
                }
            }

            payroll.totalAmount = payroll.baseSalary + payroll.bonuses - payroll.deduction;

            return await this.payrollRepo.save(payroll);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async findAll(filters: FilterPayrollDto) {
        try {
            const queryBuilder = this.payrollRepo
                .createQueryBuilder('payrolls')
                .leftJoinAndSelect('payrolls.user', 'users');

            if (filters.userId) {
                queryBuilder.andWhere('payrolls.userId = :userId', { userId: filters.userId })
            }

            if (filters.salaryPeriod) {
                queryBuilder.andWhere('payrolls.salaryPeriod = :salaryPeriod', { salaryPeriod: filters.salaryPeriod })
            }

            if (filters.status) {
                queryBuilder.andWhere('payrolls.status = :status', { status: filters.status })
            }

            return await queryBuilder
                .orderBy('payrolls.salaryPeriod', 'DESC')
                .addOrderBy('payrolls.createdAt', 'DESC')
                .getMany();
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async findOne(id: number) {
        try {
            const payroll = await this.payrollRepo.findOne({
                where: { id },
                relations: { user: true }
            });
            if (!payroll) {
                throw new NotFoundException("payroll not found.");
            }

            return payroll;
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }

    async remove(id: number) {
        try {
            const payroll = await this.findOne(id);
            await this.payrollRepo.remove(payroll);
        } catch (error) {
            if (error instanceof NotFoundException) {
                this.logger.debug(error);
                throw error;
            }

            this.logger.error(error);
            throw new InternalServerErrorException("Somthing went wrong");
        }
    }
}