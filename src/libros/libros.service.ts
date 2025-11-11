import { Injectable, NotFoundException, ConflictException, Logger, BadRequestException } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { GenerosService } from '../generos/generos.service';
import { FormatosService } from '../formatos/formatos.service';
import { CreateLibroDto } from './dto/create-libro.dto';
import { UpdateLibroDto } from './dto/update-libro.dto';
import { FilterLibrosDto } from './dto/filter-libros.dto';
import { v4 as uuidv4 } from 'uuid';
import { LIBRO_MODEL } from './entities/libro.entity';
import * as neo4j from 'neo4j-driver';

@Injectable()
export class LibrosService {
  private readonly logger = new Logger(LibrosService.name);

  constructor(
    private readonly neo4jService: Neo4jService,
    private readonly generosService: GenerosService,
    private readonly formatosService: FormatosService,
  ) {}

  // Helper para convertir fechas de Neo4j a formato ISO
  private convertirFechasNeo4j(obj: any): any {
    if (!obj) return obj;
    
    const result = { ...obj };
    
    // Convertir fechaCreacion si existe y es un objeto Neo4j DateTime
    if (result.fechaCreacion && typeof result.fechaCreacion === 'object' && result.fechaCreacion.year) {
      const dt = result.fechaCreacion;
      result.fechaCreacion = new Date(
        dt.year.low,
        dt.month.low - 1,
        dt.day.low,
        dt.hour?.low || 0,
        dt.minute?.low || 0,
        dt.second?.low || 0
      ).toISOString();
    }
    
    return result;
  }

  async create(createLibroDto: CreateLibroDto) {
    try {
      // Verificar si el ISBN ya existe usando OGM
      const existingBook = await this.neo4jService.libros.first('isbn', createLibroDto.isbn);
      if (existingBook) {
        throw new ConflictException('El ISBN ya está registrado');
      }

      // Validar que haya al menos un formato
      if (!createLibroDto.formatos || createLibroDto.formatos.length === 0) {
        throw new BadRequestException('Debe proporcionar al menos un formato para el libro');
      }

      const libroId = uuidv4();

      // Crear el libro usando OGM
      const libro = await this.neo4jService.libros.create({
        id: libroId,
        titulo: createLibroDto.titulo,
        isbn: createLibroDto.isbn,
        autor: createLibroDto.autor,
        editorial: createLibroDto.editorial,
        palabrasClave: createLibroDto.palabrasClave ? createLibroDto.palabrasClave.join(',') : '',
        sinopsis: createLibroDto.sinopsis,
        añoPublicacion: createLibroDto.añoPublicacion,
        idioma: createLibroDto.idioma,
        valoracionPromedio: 0,
        numeroValoraciones: 0,
        fechaCreacion: new Date(),
        activo: true,
      });

      // Crear relaciones con géneros
      const generos: any[] = [];
      for (const nombreGenero of createLibroDto.genero) {
        const genero = await this.generosService.getOrCreate(nombreGenero.trim());
        
        // Crear relación PERTENECE_A entre libro y género
        await this.neo4jService.cypher(
          `MATCH (l:${LIBRO_MODEL} {id: $libroId})
           MATCH (g:Genero {id: $generoId})
           MERGE (l)-[:PERTENECE_A]->(g)`,
          { libroId, generoId: genero.id }
        );

        generos.push(genero);
      }

      // Crear relaciones TIENE_FORMATO con propiedades en la relación
      const formatos: any[] = [];
      for (const formatoDto of createLibroDto.formatos) {
        // Obtener o crear el tipo de formato normalizado
        const tipoFormato = await this.formatosService.getOrCreate(formatoDto.tipo);
        
        // Preparar propiedades de la relación (filtrar undefined/null)
        const relacionProps: any = {
          precio: formatoDto.precio,
          stock: formatoDto.stock ?? 0,
          disponible: formatoDto.disponible ?? true,
        };

        // Agregar propiedades opcionales solo si tienen valor
        if (formatoDto.duracion !== undefined && formatoDto.duracion !== null) {
          relacionProps.duracion = formatoDto.duracion;
        }
        if (formatoDto.tamaño !== undefined && formatoDto.tamaño !== null) {
          relacionProps.tamaño = formatoDto.tamaño;
        }
        if (formatoDto.paginas !== undefined && formatoDto.paginas !== null) {
          relacionProps.paginas = formatoDto.paginas;
        }
        if (formatoDto.peso !== undefined && formatoDto.peso !== null) {
          relacionProps.peso = formatoDto.peso;
        }

        // Crear relación TIENE_FORMATO con propiedades
        await this.neo4jService.cypher(
          `MATCH (l:${LIBRO_MODEL} {id: $libroId})
           MATCH (f:TipoFormato {id: $formatoId})
           CREATE (l)-[r:TIENE_FORMATO $relacionProps]->(f)`,
          { 
            libroId, 
            formatoId: tipoFormato.id,
            relacionProps 
          }
        );

        formatos.push({
          ...tipoFormato,
          ...relacionProps,
        });
      }

      this.logger.log(`Libro creado: ${createLibroDto.titulo}`);

      const result: any = await libro.toJson();
      result.palabrasClave = result.palabrasClave ? result.palabrasClave.split(',').filter((k: string) => k) : [];
      result.generos = generos;
      result.formatos = formatos;

      return {
        message: 'Libro creado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof ConflictException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error al crear libro: ${error.message}`);
      throw new Error('Error al crear el libro');
    }
  }

  async findAll(filterDto?: FilterLibrosDto) {
    try {

      // Asegurar que limit y page sean enteros válidos
      const limit = Math.max(1, Math.floor(Number(filterDto?.limit) || 20));
      const page = Math.max(1, Math.floor(Number(filterDto?.page) || 1));
      const skip = (page - 1) * limit;


      // Construir query con filtros
      let whereConditions: string[] = ['l.activo = true'];
      const params: any = { 
        limit: neo4j.int(limit), 
        skip: neo4j.int(skip) 
      };

      if (filterDto?.titulo) {
        whereConditions.push('toLower(l.titulo) CONTAINS toLower($titulo)');
        params.titulo = filterDto.titulo;
      }

      if (filterDto?.autor) {
        whereConditions.push('toLower(l.autor) CONTAINS toLower($autor)');
        params.autor = filterDto.autor;
      }

      if (filterDto?.genero) {
        whereConditions.push('toLower(l.genero) CONTAINS toLower($genero)');
        params.genero = filterDto.genero;
      }

      if (filterDto?.idioma) {
        whereConditions.push('l.idioma = $idioma');
        params.idioma = filterDto.idioma;
      }

      if (filterDto?.añoMin) {
        whereConditions.push('l.añoPublicacion >= $añoMin');
        params.añoMin = neo4j.int(Math.floor(Number(filterDto.añoMin)));
      }

      if (filterDto?.añoMax) {
        whereConditions.push('l.añoPublicacion <= $añoMax');
        params.añoMax = neo4j.int(Math.floor(Number(filterDto.añoMax)));
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Query para obtener libros con sus formatos y géneros (usando cypherRead para mejor performance)
      const query = `
        MATCH (l:${LIBRO_MODEL})
        ${whereClause}
        OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        RETURN l, 
               collect(DISTINCT {tipo: f.nombre, descripcion: f.descripcion, precio: rf.precio, stock: rf.stock, disponible: rf.disponible, duracion: rf.duracion, tamaño: rf.tamaño, paginas: rf.paginas, peso: rf.peso}) as formatos, 
               collect(DISTINCT g) as generos
        ORDER BY l.fechaCreacion DESC
        SKIP $skip
        LIMIT $limit
      `;

      const result = await this.neo4jService.cypherRead(query, params);

      const libros = result.records.map((record: any) => {
        const libro = this.convertirFechasNeo4j(record.get('l').properties);
        const formatos = record.get('formatos')
          .filter((f: any) => f && f.tipo) // Filtrar formatos vacíos
          .map((f: any) => {
            // Filtrar propiedades null/undefined del objeto formato
            const formatoLimpio: any = {
              tipo: f.tipo,
              precio: f.precio,
              stock: f.stock,
              disponible: f.disponible,
            };
            
            if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
            if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
            if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
            if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
            if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
            
            return formatoLimpio;
          });
        const generos = record.get('generos').map((g: any) => g ? g.properties : null).filter((g: any) => g);
        
        return {
          ...libro,
          generos,
          palabrasClave: libro.palabrasClave ? libro.palabrasClave.split(',').filter((k: string) => k) : [],
          formatos,
        };
      });

      // Contar total
      const countQuery = `
        MATCH (l:${LIBRO_MODEL})
        ${whereClause}
        RETURN count(l) as total
      `;
      const countResult = await this.neo4jService.cypherRead(countQuery, params);
      const total = countResult.records[0]?.get('total').toNumber() || 0;

      return {
        message: 'Libros obtenidos exitosamente',
        data: libros,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      this.logger.error(`Error al obtener libros: ${error.message}`);
      throw new Error('Error al obtener los libros');
    }
  }

  async findOne(id: string) {
    try {
      // Query para obtener libro con formatos y géneros
      const query = `
        MATCH (l:${LIBRO_MODEL} {id: $id})
        OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        RETURN l, 
               collect(DISTINCT {tipo: f.nombre, descripcion: f.descripcion, precio: rf.precio, stock: rf.stock, disponible: rf.disponible, duracion: rf.duracion, tamaño: rf.tamaño, paginas: rf.paginas, peso: rf.peso}) as formatos, 
               collect(DISTINCT g) as generos
      `;

      const result = await this.neo4jService.cypherRead(query, { id });

      if (result.records.length === 0) {
        throw new NotFoundException(`Libro con ID ${id} no encontrado`);
      }

      const record = result.records[0];
      const libro = this.convertirFechasNeo4j(record.get('l').properties);
      const formatos = record.get('formatos')
        .filter((f: any) => f && f.tipo) // Filtrar formatos vacíos
        .map((f: any) => {
          // Filtrar propiedades null/undefined del objeto formato
          const formatoLimpio: any = {
            tipo: f.tipo,
            precio: f.precio,
            stock: f.stock,
            disponible: f.disponible,
          };
          
          if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
          if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
          if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
          if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
          if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
          
          return formatoLimpio;
        });
      const generos = record.get('generos').map((g: any) => g ? g.properties : null).filter((g: any) => g);

      const libroCompleto = {
        ...libro,
        generos,
        palabrasClave: libro.palabrasClave ? libro.palabrasClave.split(',').filter((k: string) => k) : [],
        formatos,
      };

      return {
        message: 'Libro encontrado',
        data: libroCompleto,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al buscar libro: ${error.message}`);
      throw new Error('Error al buscar el libro');
    }
  }

  async update(id: string, updateLibroDto: UpdateLibroDto) {
    try {
      // Verificar que el libro existe usando OGM
      const libroExistente = await this.neo4jService.libros.find(id);
      if (!libroExistente) {
        throw new NotFoundException(`Libro con ID ${id} no encontrado`);
      }

      // Si se actualiza el ISBN, verificar que no exista
      if (updateLibroDto.isbn && updateLibroDto.isbn !== libroExistente.get('isbn')) {
        const existingBook = await this.neo4jService.libros.first('isbn', updateLibroDto.isbn);
        if (existingBook) {
          throw new ConflictException('El ISBN ya está registrado');
        }
      }

      // Preparar datos para actualizar (sin genero ni formatos)
      const { genero, formatos, ...updateData } = updateLibroDto;
      
      // Si hay datos para actualizar en el nodo libro, usar OGM
      if (Object.keys(updateData).length > 0) {
        const propsToUpdate: any = { ...updateData };
        
        if (propsToUpdate.palabrasClave) {
          propsToUpdate.palabrasClave = propsToUpdate.palabrasClave.join(',');
        }

        await libroExistente.update(propsToUpdate);
      }

      // Actualizar géneros si se proporcionan
      if (genero && genero.length > 0) {
        // Eliminar relaciones existentes
        await this.neo4jService.cypher(
          `MATCH (l:${LIBRO_MODEL} {id: $id})-[r:PERTENECE_A]->(:Genero)
           DELETE r`,
          { id }
        );

        // Crear nuevas relaciones
        for (const nombreGenero of genero) {
          const generoNode = await this.generosService.getOrCreate(nombreGenero.trim());
          await this.neo4jService.cypher(
            `MATCH (l:${LIBRO_MODEL} {id: $libroId})
             MATCH (g:Genero {id: $generoId})
             MERGE (l)-[:PERTENECE_A]->(g)`,
            { libroId: id, generoId: generoNode.id }
          );
        }
      }

      // Actualizar formatos si se proporcionan
      if (formatos && formatos.length > 0) {
        // Eliminar relaciones TIENE_FORMATO existentes
        await this.neo4jService.cypher(
          `MATCH (l:${LIBRO_MODEL} {id: $id})-[r:TIENE_FORMATO]->(:TipoFormato)
           DELETE r`,
          { id }
        );

        // Crear nuevas relaciones TIENE_FORMATO con propiedades
        for (const formatoDto of formatos) {
          // Obtener o crear el tipo de formato normalizado
          const tipoFormato = await this.formatosService.getOrCreate(formatoDto.tipo);
          
          // Preparar propiedades de la relación
          const relacionProps: any = {
            precio: formatoDto.precio,
            stock: formatoDto.stock ?? 0,
            disponible: formatoDto.disponible ?? true,
          };

          // Agregar propiedades opcionales solo si tienen valor
          if (formatoDto.duracion !== undefined && formatoDto.duracion !== null) {
            relacionProps.duracion = formatoDto.duracion;
          }
          if (formatoDto.tamaño !== undefined && formatoDto.tamaño !== null) {
            relacionProps.tamaño = formatoDto.tamaño;
          }
          if (formatoDto.paginas !== undefined && formatoDto.paginas !== null) {
            relacionProps.paginas = formatoDto.paginas;
          }
          if (formatoDto.peso !== undefined && formatoDto.peso !== null) {
            relacionProps.peso = formatoDto.peso;
          }

          await this.neo4jService.cypher(
            `MATCH (l:${LIBRO_MODEL} {id: $libroId})
             MATCH (f:TipoFormato {id: $formatoId})
             CREATE (l)-[r:TIENE_FORMATO $relacionProps]->(f)`,
            { 
              libroId: id, 
              formatoId: tipoFormato.id,
              relacionProps 
            }
          );
        }
      }

      this.logger.log(`Libro actualizado: ${id}`);

      // Obtener el libro completo con formatos y géneros
      return this.findOne(id);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al actualizar libro: ${error.message}`);
      throw new Error('Error al actualizar el libro');
    }
  }

  async remove(id: string) {
    try {
      // Verificar que el libro existe usando OGM
      const libro = await this.neo4jService.libros.find(id);
      
      if (!libro) {
        throw new NotFoundException(`Libro con ID ${id} no encontrado`);
      }

      // Eliminar todo en una sola transacción usando Cypher
      await this.neo4jService.cypher(
        `MATCH (l:${LIBRO_MODEL} {id: $id})
         OPTIONAL MATCH (l)-[r:PERTENECE_A]->(:Genero)
         OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(:TipoFormato)
         DELETE l, r, rf`,
        { id }
      );
      
      this.logger.log(`Libro eliminado: ${id}`);

      return {
        message: 'Libro eliminado exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al eliminar libro: ${error.message}`);
      throw new Error('Error al eliminar el libro');
    }
  }

  async buscar(termino: string) {
    try {
      const query = `
        MATCH (l:${LIBRO_MODEL})
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        WHERE l.activo = true AND (
          toLower(l.titulo) CONTAINS toLower($termino) OR
          toLower(l.autor) CONTAINS toLower($termino) OR
          toLower(g.nombre) CONTAINS toLower($termino) OR
          toLower(l.palabrasClave) CONTAINS toLower($termino)
        )
        WITH l, collect(DISTINCT g) as generos
        OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
        RETURN l, generos, 
               collect(DISTINCT {tipo: f.nombre, descripcion: f.descripcion, precio: rf.precio, stock: rf.stock, disponible: rf.disponible, duracion: rf.duracion, tamaño: rf.tamaño, paginas: rf.paginas, peso: rf.peso}) as formatos
        LIMIT 20
      `;

      const result = await this.neo4jService.cypherRead(query, { termino });

      const libros = result.records.map((record: any) => {
        const libro = this.convertirFechasNeo4j(record.get('l').properties);
        const formatos = record.get('formatos')
          .filter((f: any) => f && f.tipo) // Filtrar formatos vacíos
          .map((f: any) => {
            // Filtrar propiedades null/undefined del objeto formato
            const formatoLimpio: any = {
              tipo: f.tipo,
              precio: f.precio,
              stock: f.stock,
              disponible: f.disponible,
            };
            
            if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
            if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
            if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
            if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
            if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
            
            return formatoLimpio;
          });
        const generos = record.get('generos').map((g: any) => g ? g.properties : null).filter((g: any) => g);
        
        return {
          ...libro,
          generos,
          palabrasClave: libro.palabrasClave ? libro.palabrasClave.split(',').filter((k: string) => k) : [],
          formatos,
        };
      });

      return {
        message: 'Búsqueda completada',
        data: libros,
        total: libros.length,
      };
    } catch (error) {
      this.logger.error(`Error al buscar libros: ${error.message}`);
      throw new Error('Error al buscar libros');
    }
  }

  async updatePortada(id: string, filename: string) {
    try {
      // Verificar que el libro existe usando OGM
      const libro = await this.neo4jService.libros.find(id);
      
      if (!libro) {
        throw new NotFoundException(`Libro con ID ${id} no encontrado`);
      }

      // Actualizar la portada con la ruta relativa
      const portadaUrl = `/uploads/covers/${filename}`;
      await libro.update({ portada: portadaUrl });

      this.logger.log(`Portada actualizada para libro: ${id}`);

      return {
        message: 'Portada actualizada exitosamente',
        data: {
          id,
          portada: portadaUrl,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al actualizar portada: ${error.message}`);
      throw new Error('Error al actualizar la portada');
    }
  }
}