import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";

import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";
import { RefreshToken } from "./refresh-token.entity.js";
import { Attendance } from "../../attendance/entity/attendance.entity.js";
import { Payroll } from "../../payroll/entity/payroll.entity.js";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "varchar", length: 255, nullable: false, unique: true })
    email: string;

    @Column({ type: "varchar", length: 11, nullable: false, unique: true })
    mobile: string;

    @Column({ type: "varchar", nullable: false, select: false })
    password: string;

    @Column({ type: "enum", enum: UserRolesEnum, default: UserRolesEnum.EMPLOYEE })
    role: UserRolesEnum;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => RefreshToken, refreshToken => refreshToken.user, { onDelete: "CASCADE" })
    refreshTokens: Relation<RefreshToken[]>

    @OneToMany(() => Attendance, att => att.user)
    attendances: Relation<Attendance[]>

    @OneToMany(() => Payroll, payroll => payroll.user)
    payrolls: Relation<Payroll[]>
}