import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import path from "node:path";
import { DepartmentModule } from "./modules/departments/department.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { LoggerModule } from "./shared/modules/logger/logger.module.js";
import { AttendanceModule } from "./modules/attendance/attendance.module.js";
import { PayRollModule } from "./modules/payroll/payroll.module.js";
import { PermissionModule } from "./modules/permission/permission.module.js";
import { RoleModule } from "./modules/role/roles.module.js";
import { SeederModule } from "./modules/seeder/seeder.module.js";


@Module({
  imports: [
    // Configurations
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env"
    }),

    // logger module
    LoggerModule,

    // pg Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return {
          type: "postgres",
          host: configService.get<string>("DATABASE_HOST"),
          port: +configService.get<number>("DATABASE_PORT", 5432),
          password: configService.get<string>("DATABASE_PASSWORD"),
          database: configService.get<string>("DATABASE_NAME"),
          username: configService.get<string>("DATABASE_USERNAME"),
          entities: [path.dirname(".") + "/modules/**/*.entity{.ts,.js}"],
          autoLoadEntities: true,
          synchronize: configService.get<string>("IS_DEVELOPMENT", "false") == "true",
          logging: configService.get<string>("IS_DEVELOPMENT", "false") == "true",
        }
      },
    }),

    // Program modules
    DepartmentModule,
    AuthModule,
    AttendanceModule,
    PayRollModule,
    PermissionModule,
    RoleModule,

    // seeder
    SeederModule,

  ],
})
export class AppModule { }
