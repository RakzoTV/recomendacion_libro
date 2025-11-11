import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ 
    summary: 'Endpoint de bienvenida',
    description: 'Retorna un mensaje de bienvenida y enlaces útiles de la API'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Mensaje de bienvenida',
    schema: {
      example: {
        message: 'Bienvenido a la API de Recomendación de Libros',
        version: '1.0.0',
        documentation: '/docs',
        endpoints: {
          neo4j: '/neo4j/test',
          health: '/neo4j/health'
        }
      }
    }
  })
  getHello() {
    return this.appService.getHello();
  }
}
