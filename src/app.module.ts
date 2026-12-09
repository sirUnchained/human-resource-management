import { Module } from "@nestjs/common";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import path from "node:path";


@Module({
  imports: [
    // Configurations
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env"
    }),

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
          entities: [path.dirname(".") + "/**/*.entity{.ts,.js}"],
          autoLoadEntities: true,
          synchronize: configService.get<string>("IS_DEVELOPMENT", "false") == "true",
          logging: configService.get<string>("IS_DEVELOPMENT", "false") == "true",
        }
      },
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
