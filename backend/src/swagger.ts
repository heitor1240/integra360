import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Agência GV360 — API Integra360')
    .setDescription(
      'Documentação OpenAPI 3.0 dos controladores REST da plataforma Integra360 (UC01–UC10, RBAC em 4 perfis, Google OAuth 2.0 e conectores Google/Meta Ads).',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token JWT retornado por POST /api/auth/login ou /api/auth/register',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'GV360 API Docs — Integra360',
  });
  return document;
}
