import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from 'typeorm';
import { User } from "../../auth/entity/user.entity.js";

@Entity("attendances")
export class Attendance {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "timestamp", nullable: true })
    checkInTime: Date | null;

    @Column({ type: "timestamp", nullable: true })
    checkOutTime: Date | null;

    @Column({ type: "varchar", length: 10, nullable: false })
    j_date: string;

    @Column({ type: "text", nullable: true })
    notes: string | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, user => user.attendances)
    user: Relation<User>;
}