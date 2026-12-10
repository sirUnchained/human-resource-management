import { Global, Module } from "@nestjs/common";
import { WinstonModule } from "nest-winston";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { createWinstonOptions } from "./winston.config.js";

@Global()
@Module({
    imports: [
        WinstonModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => createWinstonOptions(config),
        }),
    ],
})
export class LoggerModule { }