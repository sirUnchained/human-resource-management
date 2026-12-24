import { SetMetadata } from "@nestjs/common";

export const PERMISSIONS_KEY = "permissions_key";
export const AllowedPermissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);