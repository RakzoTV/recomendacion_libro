import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

@ApiTags('users')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Crear un nuevo usuario',
    description: 'Registra un nuevo usuario en el sistema. La contraseña se hasheará automáticamente.'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Usuario creado exitosamente',
    schema: {
      example: {
        message: 'Usuario creado exitosamente',
        data: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          email: 'usuario@ejemplo.com',
          nombre: 'Juan',
          apellido: 'Pérez',
          telefono: '+34 123 456 789',
          fechaRegistro: '2025-11-11T00:00:00.000Z',
          activo: true
        }
      }
    }
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El email ya está registrado' 
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos de entrada inválidos' 
  })
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(createUsuarioDto);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Obtener todos los usuarios',
    description: 'Retorna una lista de todos los usuarios registrados en el sistema'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de usuarios obtenida exitosamente',
    schema: {
      example: {
        message: 'Usuarios obtenidos exitosamente',
        count: 2,
        data: [
          {
            id: '550e8400-e29b-41d4-a716-446655440000',
            email: 'usuario@ejemplo.com',
            nombre: 'Juan',
            apellido: 'Pérez',
            fechaRegistro: '2025-11-11T00:00:00.000Z',
            activo: true
          }
        ]
      }
    }
  })
  findAll() {
    return this.usuariosService.findAll();
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Obtener un usuario por ID',
    description: 'Retorna la información de un usuario específico'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario encontrado',
    schema: {
      example: {
        message: 'Usuario encontrado',
        data: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          email: 'usuario@ejemplo.com',
          nombre: 'Juan',
          apellido: 'Pérez',
          fechaRegistro: '2025-11-11T00:00:00.000Z',
          activo: true
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado' 
  })
  findOne(@Param('id') id: string) {
    return this.usuariosService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ 
    summary: 'Actualizar un usuario',
    description: 'Actualiza la información de un usuario existente. Solo se actualizarán los campos proporcionados.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario actualizado exitosamente',
    schema: {
      example: {
        message: 'Usuario actualizado exitosamente',
        data: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          email: 'usuario@ejemplo.com',
          nombre: 'Juan Actualizado',
          apellido: 'Pérez',
          fechaRegistro: '2025-11-11T00:00:00.000Z',
          activo: true
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado' 
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El email ya está registrado' 
  })
  update(@Param('id') id: string, @Body() updateUsuarioDto: UpdateUsuarioDto) {
    return this.usuariosService.update(id, updateUsuarioDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Eliminar un usuario',
    description: 'Elimina un usuario del sistema de forma permanente'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario eliminado exitosamente',
    schema: {
      example: {
        message: 'Usuario eliminado exitosamente'
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado' 
  })
  remove(@Param('id') id: string) {
    return this.usuariosService.remove(id);
  }
}
