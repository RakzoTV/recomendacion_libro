import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  
  // Servir archivos estáticos desde la carpeta uploads
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });
  
  // Habilitar validación global
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Configurar CORS
  app.enableCors();

  // Configurar documentación con Swagger/OpenAPI
  const config = new DocumentBuilder()
    .setTitle('Sistema de Recomendación de Libros')
    .setDescription('API REST para un sistema de recomendación de libros basado en contenido usando Neo4j')
    .setVersion('1.0')
    .addTag('neo4j', 'Endpoints de prueba y conexión con Neo4j')
    .addTag('users', 'Gestión de usuarios')
    .addTag('auth', 'Autenticación y autorización')
    .addTag('books', 'Catálogo de libros')
    .addTag('purchases', 'Compras y transacciones')
    .addTag('cart', 'Carrito de compras')
    .addTag('ratings', 'Valoraciones y reseñas')
    .addTag('recommendations', 'Sistema de recomendaciones')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  
  // Servir el documento OpenAPI en /api-json
  SwaggerModule.setup('api', app, document, {
    jsonDocumentUrl: '/api-json',
  });
  
  // Montar Scalar en /docs
  const { apiReference } = await import('@scalar/nestjs-api-reference');
  app.use(
    '/docs',
    apiReference({
      url: '/api-json',
    } as any),
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`\n🚀 Aplicación corriendo en: http://localhost:${port}`);
  console.log(`📚 Documentación Scalar: http://localhost:${port}/docs`);
}
bootstrap();
