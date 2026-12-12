import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import type { Relation } from "typeorm";

import { User } from "./user.entity.js";

@Entity("refresh_tokens")
export class RefreshToken {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    tokenHash: string;

    @CreateDateColumn()
    createdAt: Date;

    @Column({ type: "timestamp", nullable: true })
    revokedAt: Date | null;

    @ManyToOne(() => User, user => user.refreshTokens, { onDelete: "CASCADE" })
    user: Relation<User>
}