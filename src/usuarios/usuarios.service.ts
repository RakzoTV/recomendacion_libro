import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { USUARIO_MODEL } from './entities/usuario.entity';

@Injectable()
export class UsuariosService {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(private readonly neo4jService: Neo4jService) {}

  async create(createUsuarioDto: CreateUsuarioDto) {
    try {
      // Verificar si el email ya existe
      const existingUser = await this.neo4jService.usuarios.first('email', createUsuarioDto.email);
      if (existingUser) {
        throw new ConflictException('El email ya está registrado');
      }

      // Hashear contraseña
      const hashedPassword = await bcrypt.hash(createUsuarioDto.password, 10);

      // Crear usuario
      const usuario = await this.neo4jService.usuarios.create({
        id: uuidv4(),
        email: createUsuarioDto.email,
        password: hashedPassword,
        nombre: createUsuarioDto.nombre,
        apellido: createUsuarioDto.apellido,
        telefono: createUsuarioDto.telefono,
        fechaRegistro: new Date(),
        activo: true,
      });

      // Convertir a JSON y eliminar password
      const result: any = await usuario.toJson();
      delete result.password;
      
      return {
        message: 'Usuario creado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error('Error al crear el usuario');
    }
  }

  async findAll() {
    try {
      const usuarios = await this.neo4jService.usuarios.all();
      const result: any = await usuarios.toJson();
      
      // Eliminar passwords de todos los usuarios
      if (Array.isArray(result)) {
        result.forEach((usuario: any) => delete usuario.password);
      }

      return result
      
    } catch (error) {
      this.logger.error(`Error al obtener usuarios: ${error.message}`);
      throw new Error('Error al obtener los usuarios');
    }
  }

  async findOne(id: string) {
    try {
      const usuario = await this.neo4jService.usuarios.find(id);
      
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
      }

      const result: any = await usuario.toJson();
      delete result.password;

      return {
        message: 'Usuario encontrado',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al buscar usuario: ${error.message}`);
      throw new Error('Error al buscar el usuario');
    }
  }

  async findByEmail(email: string) {
    try {
      const usuario = await this.neo4jService.usuarios.first('email', email);
      
      if (!usuario) {
        throw new NotFoundException(`Usuario con email ${email} no encontrado`);
      }

      return usuario;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al buscar usuario por email: ${error.message}`);
      throw new Error('Error al buscar el usuario');
    }
  }

  async update(id: string, updateUsuarioDto: UpdateUsuarioDto) {
    try {
      const usuario = await this.neo4jService.usuarios.find(id);
      
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
      }

      // Si se actualiza el email, verificar que no exista
      if (updateUsuarioDto.email && updateUsuarioDto.email !== usuario.get('email')) {
        const existingUser = await this.neo4jService.usuarios.first('email', updateUsuarioDto.email);
        if (existingUser) {
          throw new ConflictException('El email ya está registrado');
        }
      }

      // Si se actualiza la contraseña, hashearla
      const updateData = { ...updateUsuarioDto };
      if (updateData.password) {
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }

      const updatedUsuario = await usuario.update(updateData);
      this.logger.log(`Usuario actualizado: ${id}`);

      const result: any = await updatedUsuario.toJson();
      delete result.password;

      return {
        message: 'Usuario actualizado exitosamente',
        data: result,
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al actualizar usuario: ${error.message}`);
      throw new Error('Error al actualizar el usuario');
    }
  }

  async remove(id: string) {
    try {
      const usuario = await this.neo4jService.usuarios.find(id);
      
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
      }

      await usuario.delete();
      this.logger.log(`Usuario eliminado: ${id}`);

      return {
        message: 'Usuario eliminado exitosamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al eliminar usuario: ${error.message}`);
      throw new Error('Error al eliminar el usuario');
    }
  }
}

