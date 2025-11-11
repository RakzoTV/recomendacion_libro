import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { CreateGeneroDto } from './dto/create-genero.dto';
import { UpdateGeneroDto } from './dto/update-genero.dto';
import { v4 as uuidv4 } from 'uuid';
import { GENERO_MODEL } from './entities/genero.entity';

@Injectable()
export class GenerosService {
  private readonly logger = new Logger(GenerosService.name);

  constructor(private readonly neo4jService: Neo4jService) {}

  async create(createGeneroDto: CreateGeneroDto) {
    try {
      // Verificar si el nombre ya existe usando OGM
      const existingGenero = await this.neo4jService.generos.first('nombre', createGeneroDto.nombre);

      if (existingGenero) {
        throw new ConflictException('El género ya existe');
      }

      const generoId = uuidv4();

      // Crear género usando OGM
      const genero = await this.neo4jService.generos.create({
        id: generoId,
        nombre: createGeneroDto.nombre.trim(),
        descripcion: createGeneroDto.descripcion,
        activo: true,
        fechaCreacion: new Date(),
      });

      this.logger.log(`Género creado: ${createGeneroDto.nombre}`);

      const result = await genero.toJson();

      return {
        message: 'Género creado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al crear género: ${error.message}`);
      throw new Error('Error al crear el género');
    }
  }

  async findAll() {
    try {
      // Obtener todos los géneros activos usando OGM
      const generos = await this.neo4jService.generos.all();
      const result = await generos.toJson();

      return {
        message: 'Géneros obtenidos exitosamente',
        count: Array.isArray(result) ? result.length : 0,
        data: result,
      };
    } catch (error) {
      this.logger.error(`Error al obtener géneros: ${error.message}`);
      throw new Error('Error al obtener los géneros');
    }
  }

  async findOne(id: string) {
    try {
      // Buscar género por ID usando OGM
      const genero = await this.neo4jService.generos.find(id);

      if (!genero) {
        throw new NotFoundException(`Género con ID ${id} no encontrado`);
      }

      const result = await genero.toJson();

      return {
        message: 'Género encontrado',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al buscar género: ${error.message}`);
      throw new Error('Error al buscar el género');
    }
  }

  async findByNombre(nombre: string) {
    try {
      // Usar Cypher para búsqueda case-insensitive
      const query = `
        MATCH (g:${GENERO_MODEL})
        WHERE toLower(g.nombre) = toLower($nombre)
        RETURN g
        LIMIT 1
      `;

      const result = await this.neo4jService.cypherRead(query, { nombre });

      if (result.records.length === 0) {
        return null;
      }

      return result.records[0].get('g').properties;
    } catch (error) {
      this.logger.error(`Error al buscar género por nombre: ${error.message}`);
      throw new Error('Error al buscar el género');
    }
  }

  async update(id: string, updateGeneroDto: UpdateGeneroDto) {
    try {
      // Verificar que existe usando OGM
      const genero = await this.neo4jService.generos.find(id);

      if (!genero) {
        throw new NotFoundException(`Género con ID ${id} no encontrado`);
      }

      // Si se actualiza el nombre, verificar que no exista
      if (updateGeneroDto.nombre && updateGeneroDto.nombre !== genero.get('nombre')) {
        const existingGenero = await this.findByNombre(updateGeneroDto.nombre);
        if (existingGenero) {
          throw new ConflictException('El nombre del género ya existe');
        }
      }

      // Actualizar usando OGM
      const updatedGenero = await genero.update(updateGeneroDto);
      this.logger.log(`Género actualizado: ${id}`);

      const result = await updatedGenero.toJson();

      return {
        message: 'Género actualizado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al actualizar género: ${error.message}`);
      throw new Error('Error al actualizar el género');
    }
  }

  async remove(id: string) {
    try {
      // Verificar que existe usando OGM
      const genero = await this.neo4jService.generos.find(id);

      if (!genero) {
        throw new NotFoundException(`Género con ID ${id} no encontrado`);
      }

      // Verificar si hay libros usando este género (usando Cypher)
      const librosConGenero = await this.neo4jService.cypherRead(
        `MATCH (l:Libro)-[:PERTENECE_A]->(g:${GENERO_MODEL} {id: $id})
         RETURN count(l) as count`,
        { id }
      );

      const count = librosConGenero.records[0]?.get('count').toNumber() || 0;

      if (count > 0) {
        throw new ConflictException(`No se puede eliminar el género porque tiene ${count} libro(s) asociado(s)`);
      }

      // Eliminar usando OGM
      await genero.delete();
      this.logger.log(`Género eliminado: ${id}`);

      return {
        message: 'Género eliminado exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al eliminar género: ${error.message}`);
      throw new Error('Error al eliminar el género');
    }
  }

  // Método helper para obtener o crear género usando OGM
  async getOrCreate(nombre: string): Promise<any> {
    try {
      let genero = await this.findByNombre(nombre);

      if (!genero) {
        const created = await this.neo4jService.generos.create({
          id: uuidv4(),
          nombre: nombre.trim(),
          activo: true,
          fechaCreacion: new Date(),
        });
        genero = await created.toJson();
        this.logger.log(`Género creado automáticamente: ${nombre}`);
      }

      return genero;
    } catch (error) {
      this.logger.error(`Error en getOrCreate: ${error.message}`);
      throw error;
    }
  }
}

