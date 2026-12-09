import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configs = app.get(ConfigService);

  const port = configs.get<number>('PORT', 3000);
  await app.listen(port);
  Logger.log(`Application "${configs.get('APP_NAME', "UNKNOWN")}" started on: 127.0.0.1:${port}`);
}
await bootstrap();
