import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from 'typeorm';

import { UserRolesEnum } from "../../../shared/enums/roles.enum.js";

@Entity("roles")
export class Role {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "enum", enum: UserRolesEnum, default: UserRolesEnum.EMPLOYEE, unique: true })
    role_name: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}