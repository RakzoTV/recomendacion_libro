import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      message: '📚 Bienvenido a la API de Recomendación de Libros',
      version: '1.0.0',
      description: 'Sistema de recomendación basado en contenido usando NestJS y Neo4j',
      documentation: '/docs',
      endpoints: {
        test: '/neo4j/test',
        health: '/neo4j/health',
      },
      features: [
        'Autenticación de usuarios',
        'Catálogo de libros',
        'Carrito de compras',
        'Sistema de valoraciones',
        'Recomendaciones personalizadas (Similitud del Coseno y Jaccard)',
      ],
    };
  }
}
