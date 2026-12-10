import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import type { Relation } from "typeorm";

import { User } from "./user.entity.js";

@Entity("refresh_tokens")
export class RefreshToken {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    tokenHash: string;

    @CreateDateColumn()
    created_at: Date;

    @Column({ type: "timestamp", nullable: true })
    revoked_at: Date | null;

    @ManyToOne(() => User, user => user.refreshTokens)
    user: Relation<User>
}