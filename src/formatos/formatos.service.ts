import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { CreateFormatoDto } from './dto/create-formato.dto';
import { UpdateFormatoDto } from './dto/update-formato.dto';
import { FORMATO_MODEL } from './entities/formato.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FormatosService {
  private readonly logger = new Logger(FormatosService.name);

  constructor(private readonly neo4jService: Neo4jService) {}

  async create(createFormatoDto: CreateFormatoDto) {
    try {
      // Verificar si el formato ya existe usando OGM
      const existingFormato = await this.neo4jService.tiposFormato.first('nombre', createFormatoDto.nombre.toLowerCase());
      
      if (existingFormato) {
        throw new ConflictException(`El formato '${createFormatoDto.nombre}' ya existe`);
      }

      const formatoId = uuidv4();

      // Crear formato usando OGM
      const formato = await this.neo4jService.tiposFormato.create({
        id: formatoId,
        nombre: createFormatoDto.nombre.toLowerCase(),
        descripcion: createFormatoDto.descripcion,
        activo: createFormatoDto.activo ?? true,
        fechaCreacion: new Date(),
      });

      this.logger.log(`Formato creado: ${createFormatoDto.nombre}`);

      const result = await formato.toJson();

      return {
        message: 'Formato creado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al crear formato: ${error.message}`);
      throw new Error('Error al crear el formato');
    }
  }

  async findAll() {
    try {
      // Obtener todos los formatos activos usando OGM
      const formatos = await this.neo4jService.tiposFormato.all();
      const result = await formatos.toJson();

      return {
        message: 'Formatos obtenidos exitosamente',
        data: result,
      };
    } catch (error) {
      this.logger.error(`Error al obtener formatos: ${error.message}`);
      throw new Error('Error al obtener los formatos');
    }
  }

  async findOne(id: string) {
    try {
      // Buscar formato por ID usando OGM
      const formato = await this.neo4jService.tiposFormato.find(id);

      if (!formato) {
        throw new NotFoundException(`Formato con ID ${id} no encontrado`);
      }

      const result = await formato.toJson();

      return {
        message: 'Formato encontrado',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al buscar formato: ${error.message}`);
      throw new Error('Error al buscar el formato');
    }
  }

  async findByNombre(nombre: string) {
    try {
      // Usar Cypher para búsqueda case-insensitive
      const query = `
        MATCH (f:${FORMATO_MODEL})
        WHERE toLower(f.nombre) = toLower($nombre)
        RETURN f
        LIMIT 1
      `;

      const result = await this.neo4jService.cypherRead(query, { nombre });

      if (result.records.length === 0) {
        return null;
      }

      return result.records[0].get('f').properties;
    } catch (error) {
      this.logger.error(`Error al buscar formato por nombre: ${error.message}`);
      return null;
    }
  }

  async update(id: string, updateFormatoDto: UpdateFormatoDto) {
    try {
      // Verificar que existe usando OGM
      const formato = await this.neo4jService.tiposFormato.find(id);

      if (!formato) {
        throw new NotFoundException(`Formato con ID ${id} no encontrado`);
      }

      // Si se actualiza el nombre, verificar que no exista
      if (updateFormatoDto.nombre && updateFormatoDto.nombre !== formato.get('nombre')) {
        const existing = await this.findByNombre(updateFormatoDto.nombre);
        if (existing) {
          throw new ConflictException(`El formato '${updateFormatoDto.nombre}' ya existe`);
        }
      }

      // Preparar datos de actualización
      const updateData: any = {};
      if (updateFormatoDto.nombre) updateData.nombre = updateFormatoDto.nombre.toLowerCase();
      if (updateFormatoDto.descripcion !== undefined) updateData.descripcion = updateFormatoDto.descripcion;
      if (updateFormatoDto.activo !== undefined) updateData.activo = updateFormatoDto.activo;

      if (Object.keys(updateData).length === 0) {
        return this.findOne(id);
      }

      // Actualizar usando OGM
      const updatedFormato = await formato.update(updateData);
      this.logger.log(`Formato actualizado: ${id}`);

      const result = await updatedFormato.toJson();

      return {
        message: 'Formato actualizado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al actualizar formato: ${error.message}`);
      throw new Error('Error al actualizar el formato');
    }
  }

  async remove(id: string) {
    try {
      // Verificar que existe usando OGM
      const formato = await this.neo4jService.tiposFormato.find(id);

      if (!formato) {
        throw new NotFoundException(`Formato con ID ${id} no encontrado`);
      }

      const formatoNombre = formato.get('nombre');

      // Verificar si hay libros usando este formato (usando Cypher)
      const checkQuery = `
        MATCH (lf:LibroFormato {tipo: $nombre})-[:TIENE_FORMATO]-(l:Libro)
        RETURN count(l) as count
      `;

      const checkResult = await this.neo4jService.cypherRead(checkQuery, { 
        nombre: formatoNombre 
      });
      const count = checkResult.records[0]?.get('count').toNumber() || 0;

      if (count > 0) {
        throw new ConflictException(
          `No se puede eliminar el formato porque hay ${count} libro(s) usándolo`
        );
      }

      // Eliminar usando OGM
      await formato.delete();
      this.logger.log(`Formato eliminado: ${id}`);

      return {
        message: 'Formato eliminado exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al eliminar formato: ${error.message}`);
      throw new Error('Error al eliminar el formato');
    }
  }

  /**
   * Helper para obtener o crear un formato automáticamente
   */
  async getOrCreate(nombre: string) {
    try {
      const normalizedNombre = nombre.toLowerCase();
      let formato = await this.findByNombre(normalizedNombre);

      if (!formato) {
        this.logger.log(`Formato creado automáticamente: ${normalizedNombre}`);
        const created = await this.create({
          nombre: normalizedNombre,
          activo: true,
        });
        formato = created.data;
      }

      return formato;
    } catch (error) {
      this.logger.error(`Error en getOrCreate: ${error.message}`);
      throw error;
    }
  }
}
