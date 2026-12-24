import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';

import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { JwtAuthGuard } from './common/guards/jwt.guard.js';
import { RoleGuard } from './common/guards/role.guard.js';
import { TransformResponseInterceptor } from './common/interceptors/transform.interceptor.js';
import { AuthService } from './modules/auth/services/auth.service.js';
import { PermissionGuard } from './common/guards/permission.guard.js';

async function bootstrap() {
  // variables
  const app = await NestFactory.create(AppModule);

  const reflector = app.get(Reflector);
  const authService = app.get(AuthService);
  const configs = app.get(ConfigService);
  const port = configs.get<number>('PORT', 3000);
  const host = configs.get<string>('HOST', '127.0.0.1');
  const is_development = configs.get<string>("IS_DEVELOPMENT", "false") == "true";

  // app cors policy
  app.enableCors({
    origin: true,
    credential: true
  });

  // global stuff
  app.setGlobalPrefix("api/v1");
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalGuards(new JwtAuthGuard(reflector, authService));
  app.useGlobalGuards(new RoleGuard(reflector));
  app.useGlobalGuards(new PermissionGuard(reflector));
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // if it is development then use swagger
  if (is_development) {
    const options = new DocumentBuilder()
      .setTitle("Human Resource Manager")
      .setDescription("This is Api documentation for HRM application - if you see this it means the project is in development mode.")
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    let document = SwaggerModule.createDocument(app, options);

    SwaggerModule.setup("/swagger", app, document);
  }

  await app.listen(port);
  app.get(WINSTON_MODULE_NEST_PROVIDER).log(`Application "${configs.get('APP_NAME', "UNKNOWN")}" started on: ${host}:${port}`);
}
await bootstrap();
