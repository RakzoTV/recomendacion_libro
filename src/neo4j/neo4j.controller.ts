import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Neo4jService } from './neo4j.service';

@ApiTags('neo4j')
@Controller('neo4j')
export class Neo4jController {
  constructor(private readonly neo4jService: Neo4jService) {}

  @Get('test')
  @ApiOperation({ 
    summary: 'Probar conexión con Neo4j',
    description: 'Verifica la conexión con la base de datos Neo4j y retorna información sobre la versión y cantidad de nodos'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Conexión exitosa',
    schema: {
      example: {
        status: 'success',
        message: 'Conexión con Neo4j exitosa',
        neo4jVersion: '5.x.x',
        totalNodes: 0,
        timestamp: '2025-11-11T00:00:00.000Z'
      }
    }
  })
  @ApiResponse({ 
    status: 500, 
    description: 'Error de conexión',
    schema: {
      example: {
        status: 'error',
        message: 'Error al conectar con Neo4j',
        error: 'Error message'
      }
    }
  })
  async testConnection() {
    try {
      // Obtener versión de Neo4j
      const result = await this.neo4jService.cypher(
        'CALL dbms.components() YIELD versions RETURN versions[0] as version',
        {},
      );
      
      const version = result.records[0]?.get('version');

      // Contar nodos en la base de datos
      const countResult = await this.neo4jService.cypher(
        'MATCH (n) RETURN count(n) as totalNodes',
        {},
      );
      
      const totalNodes = countResult.records[0]?.get('totalNodes').toNumber();

      return {
        status: 'success',
        message: 'Conexión con Neo4j exitosa',
        neo4jVersion: version,
        totalNodes,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'error',
        message: 'Error al conectar con Neo4j',
        error: error.message,
      };
    }
  }

  @Get('health')
  @ApiOperation({ 
    summary: 'Health check de Neo4j',
    description: 'Verifica que el servicio de Neo4j esté respondiendo correctamente'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Servicio saludable',
    schema: {
      example: {
        status: 'healthy',
        service: 'neo4j',
        timestamp: '2025-11-11T00:00:00.000Z'
      }
    }
  })
  @ApiResponse({ 
    status: 503, 
    description: 'Servicio no disponible',
    schema: {
      example: {
        status: 'unhealthy',
        service: 'neo4j',
        error: 'Connection error',
        timestamp: '2025-11-11T00:00:00.000Z'
      }
    }
  })
  async healthCheck() {
    try {
      await this.neo4jService.cypher('RETURN 1', {});
      return {
        status: 'healthy',
        service: 'neo4j',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        service: 'neo4j',
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
