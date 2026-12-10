import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configs = app.get(ConfigService);

  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
  app.useGlobalPipes(new ValidationPipe());

  const port = configs.get<number>('PORT', 3000);
  const host = configs.get<string>('HOST', '127.0.0.1');
  await app.listen(port);
  app.get(WINSTON_MODULE_NEST_PROVIDER).log(`Application "${configs.get('APP_NAME', "UNKNOWN")}" started on: ${host}:${port}`);
}
await bootstrap();
