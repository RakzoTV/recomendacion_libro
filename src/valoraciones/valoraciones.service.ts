import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { ComprasService } from '../compras/compras.service';
import { CreateValoracionDto } from './dto/create-valoracione.dto';
import { UpdateValoracionDto } from './dto/update-valoracione.dto';
import { VALORACION_RELATIONSHIP } from './entities/valoracione.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ValoracionesService {
  private readonly logger = new Logger(ValoracionesService.name);

  constructor(
    private readonly neo4jService: Neo4jService,
    private readonly comprasService: ComprasService,
  ) {}

  /**
   * Helper para convertir fechas de Neo4j a string ISO
   */
  private convertirFechasNeo4j(obj: any): any {
    if (!obj) return obj;
    
    const converted = { ...obj };
    
    // Convertir fecha si existe
    if (converted.fecha && typeof converted.fecha === 'object') {
      if (converted.fecha.year && converted.fecha.month) {
        const year = converted.fecha.year.low || converted.fecha.year;
        const month = converted.fecha.month.low || converted.fecha.month;
        const day = converted.fecha.day.low || converted.fecha.day;
        const hour = converted.fecha.hour?.low || converted.fecha.hour || 0;
        const minute = converted.fecha.minute?.low || converted.fecha.minute || 0;
        const second = converted.fecha.second?.low || converted.fecha.second || 0;
        
        const fecha = new Date(year, month - 1, day, hour, minute, second);
        converted.fecha = fecha.toISOString();
      }
    }
    
    return converted;
  }

  /**
   * Crear una valoración (solo si el usuario compró el libro)
   */
  async create(usuarioId: string, createValoracionDto: CreateValoracionDto) {
    try {
      // Verificar que el libro existe
      const libro = await this.neo4jService.libros.find(createValoracionDto.libroId);
      if (!libro) {
        throw new NotFoundException('Libro no encontrado');
      }

      // Verificar que el usuario compró el libro
      const haComprado = await this.comprasService.hasUserPurchasedBook(
        usuarioId,
        createValoracionDto.libroId
      );

      if (!haComprado) {
        throw new BadRequestException('Solo puedes valorar libros que hayas comprado');
      }

      // Verificar si ya valoró este libro
      const existingValoracion = await this.neo4jService.cypherRead(
        `MATCH (u:Usuario {id: $usuarioId})-[v:${VALORACION_RELATIONSHIP}]->(l:Libro {id: $libroId})
         RETURN v`,
        { usuarioId, libroId: createValoracionDto.libroId }
      );

      if (existingValoracion.records.length > 0) {
        throw new ConflictException('Ya has valorado este libro. Usa PATCH para actualizar tu valoración.');
      }

      const valoracionId = uuidv4();

      // Crear la relación CALIFICO
      const createQuery = `
        MATCH (u:Usuario {id: $usuarioId})
        MATCH (l:Libro {id: $libroId})
        CREATE (u)-[v:${VALORACION_RELATIONSHIP} {
          id: $valoracionId,
          libroId: $libroId,
          usuarioId: $usuarioId,
          puntuacion: $puntuacion,
          comentario: $comentario,
          fechaValoracion: datetime(),
          util: 0
        }]->(l)
        RETURN v, l, u
      `;

      const result = await this.neo4jService.cypher(createQuery, {
        usuarioId,
        libroId: createValoracionDto.libroId,
        valoracionId,
        puntuacion: createValoracionDto.puntuacion,
        comentario: createValoracionDto.comentario || '',
      });

      // Actualizar valoración promedio del libro
      await this.updateLibroRating(createValoracionDto.libroId);

      const record = result.records[0];
      let valoracion = record.get('v').properties;
      const libroData = record.get('l').properties;
      const userData = record.get('u').properties;

      // Convertir fechas Neo4j
      valoracion = this.convertirFechasNeo4j(valoracion);

      this.logger.log(`Valoración creada: ${valoracionId} - Usuario: ${userData.nombre} - Libro: ${libroData.titulo}`);

      return {
        message: 'Valoración creada exitosamente',
        data: {
          id: valoracion.id,
          libro: {
            id: libroData.id,
            titulo: libroData.titulo,
          },
          usuario: {
            id: userData.id,
            nombre: userData.nombre,
          },
          puntuacion: valoracion.puntuacion.toNumber ? valoracion.puntuacion.toNumber() : valoracion.puntuacion,
          comentario: valoracion.comentario,
          fechaValoracion: valoracion.fecha,
          util: 0,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al crear valoración: ${error.message}`);
      throw new Error('Error al crear la valoración');
    }
  }

  /**
   * Obtener valoraciones de un libro específico
   */
  async findByLibro(libroId: string) {
    try {
      // Verificar que el libro existe
      const libro = await this.neo4jService.libros.find(libroId);
      if (!libro) {
        throw new NotFoundException('Libro no encontrado');
      }

      const query = `
        MATCH (u:Usuario)-[v:${VALORACION_RELATIONSHIP}]->(l:Libro {id: $libroId})
        RETURN v, u
        ORDER BY v.fechaValoracion DESC
      `;

      const result = await this.neo4jService.cypherRead(query, { libroId });

      const valoraciones = result.records.map((record: any) => {
        let valoracion = record.get('v').properties;
        const usuario = record.get('u').properties;

        // Convertir fechas Neo4j
        valoracion = this.convertirFechasNeo4j(valoracion);

        return {
          id: valoracion.id,
          usuario: {
            id: usuario.id,
            nombre: usuario.nombre,
          },
          puntuacion: valoracion.puntuacion.toNumber ? valoracion.puntuacion.toNumber() : valoracion.puntuacion,
          comentario: valoracion.comentario,
          fechaValoracion: valoracion.fecha,
          util: valoracion.util.toNumber ? valoracion.util.toNumber() : valoracion.util || 0,
        };
      });

      const libroData: any = await libro.toJson();

      return {
        message: 'Valoraciones obtenidas exitosamente',
        data: {
          libro: {
            id: libroData.id,
            titulo: libroData.titulo,
            valoracionPromedio: libroData.valoracionPromedio || 0,
            numeroValoraciones: libroData.numeroValoraciones || 0,
          },
          valoraciones,
        },
        total: valoraciones.length,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al obtener valoraciones: ${error.message}`);
      throw new Error('Error al obtener las valoraciones');
    }
  }

  /**
   * Obtener mis valoraciones
   */
  async findMyValoraciones(usuarioId: string) {
    try {
      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[v:${VALORACION_RELATIONSHIP}]->(l:Libro)
        RETURN v, l
        ORDER BY v.fechaValoracion DESC
      `;

      const result = await this.neo4jService.cypherRead(query, { usuarioId });

      const valoraciones = result.records.map((record: any) => {
        let valoracion = record.get('v').properties;
        const libro = record.get('l').properties;

        // Convertir fechas Neo4j
        valoracion = this.convertirFechasNeo4j(valoracion);

        return {
          id: valoracion.id,
          libro: {
            id: libro.id,
            titulo: libro.titulo,
            autor: libro.autor,
            portada: libro.portada,
          },
          puntuacion: valoracion.puntuacion.toNumber ? valoracion.puntuacion.toNumber() : valoracion.puntuacion,
          comentario: valoracion.comentario,
          fechaValoracion: valoracion.fecha,
          util: valoracion.util.toNumber ? valoracion.util.toNumber() : valoracion.util || 0,
        };
      });

      return {
        message: 'Mis valoraciones obtenidas exitosamente',
        data: valoraciones,
        total: valoraciones.length,
      };
    } catch (error) {
      this.logger.error(`Error al obtener mis valoraciones: ${error.message}`);
      throw new Error('Error al obtener las valoraciones');
    }
  }

  /**
   * Obtener una valoración específica
   */
  async findOne(valoracionId: string, usuarioId: string) {
    try {
      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[v:${VALORACION_RELATIONSHIP} {id: $valoracionId}]->(l:Libro)
        RETURN v, l, u
      `;

      const result = await this.neo4jService.cypherRead(query, { usuarioId, valoracionId });

      if (result.records.length === 0) {
        throw new NotFoundException('Valoración no encontrada');
      }

      const record = result.records[0];
      const valoracion = record.get('v').properties;
      const libro = record.get('l').properties;
      const usuario = record.get('u').properties;

      return {
        message: 'Valoración encontrada',
        data: {
          id: valoracion.id,
          libro: {
            id: libro.id,
            titulo: libro.titulo,
            autor: libro.autor,
            portada: libro.portada,
          },
          usuario: {
            id: usuario.id,
            nombre: usuario.nombre,
          },
          puntuacion: valoracion.puntuacion.toNumber ? valoracion.puntuacion.toNumber() : valoracion.puntuacion,
          comentario: valoracion.comentario,
          fechaValoracion: valoracion.fechaValoracion,
          util: valoracion.util.toNumber ? valoracion.util.toNumber() : valoracion.util || 0,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al obtener valoración: ${error.message}`);
      throw new Error('Error al obtener la valoración');
    }
  }

  /**
   * Actualizar una valoración
   */
  async update(valoracionId: string, usuarioId: string, updateValoracionDto: UpdateValoracionDto) {
    try {
      // Verificar que la valoración existe y pertenece al usuario
      const existing = await this.findOne(valoracionId, usuarioId);

      if (Object.keys(updateValoracionDto).length === 0) {
        return existing;
      }

      // Construir SET dinámico
      const setStatements: string[] = [];
      const params: any = { usuarioId, valoracionId };

      if (updateValoracionDto.puntuacion !== undefined) {
        setStatements.push('v.puntuacion = $puntuacion');
        params.puntuacion = updateValoracionDto.puntuacion;
      }

      if (updateValoracionDto.comentario !== undefined) {
        setStatements.push('v.comentario = $comentario');
        params.comentario = updateValoracionDto.comentario;
      }

      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[v:${VALORACION_RELATIONSHIP} {id: $valoracionId}]->(l:Libro)
        SET ${setStatements.join(', ')}
        RETURN v, l
      `;

      await this.neo4jService.cypher(query, params);

      // Actualizar valoración promedio del libro si cambió la puntuación
      if (updateValoracionDto.puntuacion !== undefined) {
        const libroId = existing.data.libro.id;
        await this.updateLibroRating(libroId);
      }

      this.logger.log(`Valoración actualizada: ${valoracionId}`);

      return {
        message: 'Valoración actualizada exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al actualizar valoración: ${error.message}`);
      throw new Error('Error al actualizar la valoración');
    }
  }

  /**
   * Eliminar una valoración
   */
  async remove(valoracionId: string, usuarioId: string) {
    try {
      // Verificar que la valoración existe y pertenece al usuario
      const existing = await this.findOne(valoracionId, usuarioId);
      const libroId = existing.data.libro.id;

      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[v:${VALORACION_RELATIONSHIP} {id: $valoracionId}]->(l:Libro)
        DELETE v
      `;

      await this.neo4jService.cypher(query, { usuarioId, valoracionId });

      // Actualizar valoración promedio del libro
      await this.updateLibroRating(libroId);

      this.logger.log(`Valoración eliminada: ${valoracionId}`);

      return {
        message: 'Valoración eliminada exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al eliminar valoración: ${error.message}`);
      throw new Error('Error al eliminar la valoración');
    }
  }

  /**
   * Actualizar la valoración promedio y número de valoraciones del libro
   */
  private async updateLibroRating(libroId: string) {
    try {
      const query = `
        MATCH (l:Libro {id: $libroId})
        OPTIONAL MATCH (:Usuario)-[v:${VALORACION_RELATIONSHIP}]->(l)
        WITH l, 
             count(v) as numValoraciones,
             CASE WHEN count(v) > 0 
                  THEN round(avg(v.puntuacion) * 10.0) / 10.0 
                  ELSE 0 
             END as promedio
        SET l.numeroValoraciones = numValoraciones,
            l.valoracionPromedio = promedio
        RETURN l
      `;

      await this.neo4jService.cypher(query, { libroId });
      this.logger.log(`Valoración promedio actualizada para libro: ${libroId}`);
    } catch (error) {
      this.logger.error(`Error al actualizar valoración promedio: ${error.message}`);
    }
  }
}

