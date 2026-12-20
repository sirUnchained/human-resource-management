import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

// Marks a route as public and JwtAuthGuard skips JWT verification for it.
export const PublicRoute = () => SetMetadata(IS_PUBLIC_KEY, true);
