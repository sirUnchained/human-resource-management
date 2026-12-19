import { Column, CreateDateColumn, Entity, JoinColumn, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";

import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";
import { RefreshToken } from "./refresh-token.entity.js";
import { Attendance } from "../../attendance/entity/attendance.entity.js";
import { Payroll } from "../../payroll/entity/payroll.entity.js";
import { Permissions } from "../../permission/entity/permission.entity.js";
import { Role } from "../../role/entity/role.entity.js";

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

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => Role)
    @JoinColumn()
    role: Relation<Role>;

    @OneToMany(() => RefreshToken, refreshToken => refreshToken.user, { onDelete: "CASCADE" })
    refreshTokens: Relation<RefreshToken[]>

    @OneToMany(() => Attendance, att => att.user)
    attendances: Relation<Attendance[]>

    @OneToMany(() => Payroll, payroll => payroll.user)
    payrolls: Relation<Payroll[]>

    @ManyToMany(() => Permissions, permission => permission.users)
    permissions: Relation<Permissions[]>
}