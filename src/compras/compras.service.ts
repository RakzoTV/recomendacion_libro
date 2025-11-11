import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { CreateCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';
import { COMPRA_RELATIONSHIP } from './entities/compra.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ComprasService {
  private readonly logger = new Logger(ComprasService.name);

  constructor(private readonly neo4jService: Neo4jService) {}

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
   * Crear una nueva compra
   */
  async create(usuarioId: string, createCompraDto: CreateCompraDto) {
    try {
      // Verificar que el libro existe
      const libro = await this.neo4jService.libros.find(createCompraDto.libroId);
      if (!libro) {
        throw new NotFoundException('Libro no encontrado');
      }

      // Verificar que el libro tiene ese formato disponible y obtener stock
      const formatoQuery = await this.neo4jService.cypherRead(
        `MATCH (l:Libro {id: $libroId})-[r:TIENE_FORMATO]->(f:TipoFormato)
         WHERE toLower(f.nombre) = toLower($formato)
         RETURN f, r.precio as precio, r.stock as stock, r.disponible as disponible`,
        { libroId: createCompraDto.libroId, formato: createCompraDto.formato }
      );

      if (formatoQuery.records.length === 0) {
        throw new BadRequestException(`El libro no está disponible en formato ${createCompraDto.formato}`);
      }

      const formatoRecord = formatoQuery.records[0];
      const tipoFormato = formatoRecord.get('f').properties;
      const precio = formatoRecord.get('precio');
      const stock = formatoRecord.get('stock');
      const disponible = formatoRecord.get('disponible');

      // Verificar stock disponible
      const stockDisponible: number = stock || 0;
      if (stockDisponible < createCompraDto.cantidad) {
        throw new BadRequestException(`Stock insuficiente. Solo hay ${stockDisponible} disponibles`);
      }

      // Verificar que el formato esté disponible
      if (!disponible) {
        throw new BadRequestException('Este formato no está disponible para compra');
      }

      const compraId = uuidv4();
      const total = precio * createCompraDto.cantidad;

      // Crear la relación COMPRO entre Usuario y Libro
      const query = `
        MATCH (u:Usuario {id: $usuarioId})
        MATCH (l:Libro {id: $libroId})
        MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
        WHERE toLower(f.nombre) = toLower($formato)
        
        CREATE (u)-[c:${COMPRA_RELATIONSHIP} {
          id: $compraId,
          libroId: $libroId,
          usuarioId: $usuarioId,
          formato: $formato,
          precio: $precio,
          cantidad: $cantidad,
          total: $total,
          fechaCompra: datetime(),
          metodoPago: $metodoPago,
          estadoEntrega: 'pendiente'
        }]->(l)
        
        // Actualizar stock en la relación TIENE_FORMATO
        SET rf.stock = rf.stock - $cantidad
        
        RETURN c, l, f, u, rf.precio as precioFormato
      `;

      const result = await this.neo4jService.cypher(query, {
        usuarioId,
        libroId: createCompraDto.libroId,
        formato: createCompraDto.formato,
        compraId,
        precio,
        cantidad: createCompraDto.cantidad,
        total,
        metodoPago: createCompraDto.metodoPago || 'tarjeta',
      });

      const record = result.records[0];
      const compra = record.get('c').properties;
      const libroData = record.get('l').properties;
      const formatoData = record.get('f').properties;

      this.logger.log(`Compra creada: ${compraId} - Usuario: ${usuarioId} - Libro: ${libroData.titulo}`);

      return {
        message: 'Compra realizada exitosamente',
        data: {
          id: compra.id,
          libro: {
            id: libroData.id,
            titulo: libroData.titulo,
            autor: libroData.autor,
          },
          formato: {
            tipo: formatoData.nombre,
            descripcion: formatoData.descripcion,
            precio: compra.precio,
          },
          cantidad: compra.cantidad.toNumber ? compra.cantidad.toNumber() : compra.cantidad,
          precioUnitario: compra.precio,
          total: compra.total,
          fechaCompra: compra.fechaCompra,
          metodoPago: compra.metodoPago,
          estadoEntrega: compra.estadoEntrega,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error al crear compra: ${error.message}`);
      throw new Error('Error al crear la compra');
    }
  }

  /**
   * Obtener historial de compras del usuario autenticado
   */
  async findMyPurchases(usuarioId: string) {
    try {
      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[c:${COMPRA_RELATIONSHIP}]->(l:Libro)
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        RETURN c, l, collect(DISTINCT g) as generos
        ORDER BY c.fechaCompra DESC
      `;

      const result = await this.neo4jService.cypherRead(query, { usuarioId });

      const compras = result.records.map((record: any) => {
        let compra = record.get('c').properties;
        const libro = record.get('l').properties;
        const generos = record.get('generos').map((g: any) => g ? g.properties : null).filter((g: any) => g);

        // Convertir fechas Neo4j
        compra = this.convertirFechasNeo4j(compra);

        return {
          id: compra.id,
          libro: {
            id: libro.id,
            titulo: libro.titulo,
            autor: libro.autor,
            portada: libro.portada,
            generos,
          },
          formato: {
            tipo: compra.formato,
          },
          cantidad: compra.cantidad.toNumber ? compra.cantidad.toNumber() : compra.cantidad,
          precioUnitario: compra.precio,
          total: compra.total,
          fechaCompra: compra.fecha,
          metodoPago: compra.metodoPago,
          estadoEntrega: compra.estadoEntrega,
        };
      });

      return {
        message: 'Historial de compras obtenido exitosamente',
        data: compras,
        total: compras.length,
      };
    } catch (error) {
      this.logger.error(`Error al obtener compras: ${error.message}`);
      throw new Error('Error al obtener el historial de compras');
    }
  }

  /**
   * Obtener una compra específica
   */
  async findOne(compraId: string, usuarioId: string) {
    try {
      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[c:${COMPRA_RELATIONSHIP} {id: $compraId}]->(l:Libro)
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        RETURN c, l, collect(DISTINCT g) as generos
      `;

      const result = await this.neo4jService.cypherRead(query, { usuarioId, compraId });

      if (result.records.length === 0) {
        throw new NotFoundException('Compra no encontrada');
      }

      const record = result.records[0];
      let compra = record.get('c').properties;
      const libro = record.get('l').properties;
      const generos = record.get('generos').map((g: any) => g ? g.properties : null).filter((g: any) => g);

      // Convertir fechas Neo4j
      compra = this.convertirFechasNeo4j(compra);

      return {
        message: 'Compra encontrada',
        data: {
          id: compra.id,
          libro: {
            id: libro.id,
            titulo: libro.titulo,
            autor: libro.autor,
            isbn: libro.isbn,
            portada: libro.portada,
            sinopsis: libro.sinopsis,
            generos,
          },
          formato: {
            tipo: compra.formato,
          },
          cantidad: compra.cantidad.toNumber ? compra.cantidad.toNumber() : compra.cantidad,
          precioUnitario: compra.precio,
          total: compra.total,
          fechaCompra: compra.fecha,
          metodoPago: compra.metodoPago,
          estadoEntrega: compra.estadoEntrega,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al obtener compra: ${error.message}`);
      throw new Error('Error al obtener la compra');
    }
  }

  /**
   * Actualizar estado de entrega de una compra
   */
  async update(compraId: string, usuarioId: string, updateCompraDto: UpdateCompraDto) {
    try {
      // Verificar que la compra existe y pertenece al usuario
      await this.findOne(compraId, usuarioId);

      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[c:${COMPRA_RELATIONSHIP} {id: $compraId}]->(l:Libro)
        SET c.estadoEntrega = $estadoEntrega
        RETURN c
      `;

      await this.neo4jService.cypher(query, {
        usuarioId,
        compraId,
        estadoEntrega: updateCompraDto.estadoEntrega,
      });

      this.logger.log(`Estado de compra actualizado: ${compraId} -> ${updateCompraDto.estadoEntrega}`);

      return {
        message: 'Estado de compra actualizado exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al actualizar compra: ${error.message}`);
      throw new Error('Error al actualizar la compra');
    }
  }

  /**
   * Verificar si un usuario compró un libro específico
   */
  async hasUserPurchasedBook(usuarioId: string, libroId: string): Promise<boolean> {
    try {
      const query = `
        MATCH (u:Usuario {id: $usuarioId})-[c:${COMPRA_RELATIONSHIP}]->(l:Libro {id: $libroId})
        RETURN count(c) > 0 as haComprado
      `;

      const result = await this.neo4jService.cypherRead(query, { usuarioId, libroId });
      return result.records[0]?.get('haComprado') || false;
    } catch (error) {
      this.logger.error(`Error al verificar compra: ${error.message}`);
      return false;
    }
  }
}

