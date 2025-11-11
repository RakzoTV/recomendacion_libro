import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Neode from 'neode';
import { UsuarioSchema, USUARIO_MODEL } from '../usuarios/entities/usuario.entity';
import { LibroSchema, LIBRO_MODEL } from '../libros/entities/libro.entity';
import { GeneroSchema, GENERO_MODEL } from '../generos/entities/genero.entity';
import { FormatoSchema, FORMATO_MODEL } from '../formatos/entities/formato.entity';

@Injectable()
export class Neo4jService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(Neo4jService.name);
  private neodeInstance: Neode;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const scheme = this.configService.get<string>('neo4j.scheme') || 'neo4j';
    const host = this.configService.get<string>('neo4j.host') || 'localhost';
    const port = this.configService.get<number>('neo4j.port') || 7687;
    const username = this.configService.get<string>('neo4j.username') || 'neo4j';
    const password = this.configService.get<string>('neo4j.password') || '';
    const database = this.configService.get<string>('neo4j.database') || 'neo4j';

    const uri = `${scheme}://${host}:${port}`;

    try {
      // Inicializar Neode en modo ESCRITURA (el cuarto parámetro debe ser true)
      this.neodeInstance = new Neode(uri, username, password, true, database);
      
      // Registrar modelos
      this.neodeInstance.model(USUARIO_MODEL, UsuarioSchema as any);
      this.neodeInstance.model(LIBRO_MODEL, LibroSchema as any);
      this.neodeInstance.model(GENERO_MODEL, GeneroSchema as any);
      this.neodeInstance.model(FORMATO_MODEL, FormatoSchema as any);
      
      // Verificar conexión ejecutando una query simple
      await this.neodeInstance.cypher('RETURN 1 as test', {});
      this.logger.log('✅ Conexión exitosa con Neo4j usando Neode');
      this.logger.log(`📊 Base de datos: ${database}`);
      this.logger.log(`📦 Modelos registrados: ${USUARIO_MODEL}, ${LIBRO_MODEL}, ${GENERO_MODEL}, ${FORMATO_MODEL}`);
    } catch (error) {
      this.logger.error('❌ Error al conectar con Neo4j:', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    if (this.neodeInstance) {
      await this.neodeInstance.close();
      this.logger.log('🔌 Conexión con Neo4j cerrada');
    }
  }

  getInstance(): Neode {
    if (!this.neodeInstance) {
      throw new Error('Neode no está inicializado');
    }
    return this.neodeInstance;
  }

  // Método para ejecutar queries Cypher directamente usando el driver (bypass de modelos)
  async cypher(query: string, params?: Record<string, any>): Promise<any> {
    // Usar el driver directamente en lugar de neode.cypher para evitar restricciones de modelos
    const session = this.neodeInstance.writeSession();
    try {
      const result = await session.run(query, params || {});
      return result;
    } finally {
      await session.close();
    }
  }

  // Método para queries de solo lectura (más eficiente)
  async cypherRead(query: string, params?: Record<string, any>): Promise<any> {
    const session = this.neodeInstance.readSession();
    try {
      const result = await session.run(query, params || {});
      return result;
    } finally {
      await session.close();
    }
  }

  // Método para acceder a un modelo específico
  model(name: string) {
    return this.neodeInstance.model(name);
  }

  // Acceso directo al modelo de usuarios
  get usuarios() {
    return this.neodeInstance.model(USUARIO_MODEL);
  }

  // Acceso directo al modelo de libros
  get libros() {
    return this.neodeInstance.model(LIBRO_MODEL);
  }

  // Acceso directo al modelo de géneros
  get generos() {
    return this.neodeInstance.model(GENERO_MODEL);
  }

  // Acceso directo al modelo de tipos de formato
  get tiposFormato() {
    return this.neodeInstance.model(FORMATO_MODEL);
  }
}

