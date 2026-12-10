import { ConfigService } from "@nestjs/config";
import { utilities as nestWinstonModuleUtilities, WinstonModuleOptions } from "nest-winston";
import * as winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";

export const createWinstonOptions = (config: ConfigService): WinstonModuleOptions => {
    const logDir = config.get<string>("LOG_DIR", "logs");

    return {
        // level drives the logger threshold; can also be set via config if you want
        level: config.get<string>("LOG_LEVEL", "info"),
        transports: [
            // Console - readable, colorized (dev friendly)
            new winston.transports.Console({
                format: winston.format.combine(
                    winston.format.timestamp(),
                    winston.format.ms(),
                    nestWinstonModuleUtilities.format.nestLike("HRM", {
                        colors: true,
                        prettyPrint: true,
                    }),
                ),
            }),

            // Rotating file - all levels
            new DailyRotateFile({
                dirname: logDir,
                filename: "application-%DATE%.log",
                datePattern: "YYYY-MM-DD",
                zippedArchive: true,
                maxSize: config.get<string>("LOG_FILE_MAX_SIZE", "20m"),
                maxFiles: config.get<string>("LOG_DAYS_TO_KEEP", "14d"),
                format: winston.format.combine(
                    winston.format.timestamp(),
                    winston.format.json(),
                ),
            }),

            // Rotating file - errors only
            new DailyRotateFile({
                dirname: logDir,
                filename: "error-%DATE%.log",
                datePattern: "YYYY-MM-DD",
                zippedArchive: true,
                maxSize: config.get<string>("LOG_FILE_MAX_SIZE", "20m"),
                maxFiles: config.get<string>("LOG_ERROR_DAYS_TO_KEEP", "30d"),
                level: "error",
                format: winston.format.combine(
                    winston.format.timestamp(),
                    winston.format.json(),
                ),
            }),
        ],
    };
};