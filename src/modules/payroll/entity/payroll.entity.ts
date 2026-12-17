import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from 'typeorm';
import { User } from "../../auth/entity/user.entity.js";
import { PayrollStatusEnum } from "../enums/payroll.enums.js";


@Entity("payrolls")
export class Payroll {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 7 })
    salaryPeriod: string;

    @Column()
    baseSalary: number;

    @Column()
    bonuses: number;

    @Column()
    deduction: number;

    @Column()
    totalAmount: number;

    @Column({ type: "enum", enum: PayrollStatusEnum, default: PayrollStatusEnum.PENDING })
    status: PayrollStatusEnum;

    @Column({ type: "text", nullable: true })
    notes: string | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @Column({ type: "date", nullable: true })
    paymentDate: Date | null;

    @ManyToOne(() => User, user => user.payrolls, { eager: true })
    user: Relation<User>;
}