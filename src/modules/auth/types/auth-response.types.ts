import type { User } from "../entity/user.entity.js";

export interface IRefreshToken {
    user: User;
    accessToken: string;
    refreshToken: string;
}