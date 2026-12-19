import { Column, CreateDateColumn, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from "typeorm";
import type { Relation } from 'typeorm';
import { User } from "../../auth/entity/user.entity.js";

@Entity("permissions")
export class Permissions {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true, nullable: false, type: "varchar", length: 256 })
    permission_name: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToMany(() => User, user => user.permissions)
    @JoinTable({
        name: "permissions_users"
    })
    users: Relation<User[]>
}