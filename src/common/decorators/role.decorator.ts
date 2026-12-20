import { SetMetadata } from "@nestjs/common";
import { UserRolesEnum } from "../../shared/enums/roles.enum.js";

export const ROLES_KEY = "roles_key";
export const RequiredRoles = (...roles: UserRolesEnum[]) => SetMetadata(ROLES_KEY, roles);
