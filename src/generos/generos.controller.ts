import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { GenerosService } from './generos.service';
import { CreateGeneroDto } from './dto/create-genero.dto';
import { UpdateGeneroDto } from './dto/update-genero.dto';

@ApiTags('genres')
@Controller('generos')
export class GenerosController {
  constructor(private readonly generosService: GenerosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Crear un nuevo género',
    description: 'Registra un nuevo género literario en el sistema'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Género creado exitosamente',
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El género ya existe' 
  })
  create(@Body() createGeneroDto: CreateGeneroDto) {
    return this.generosService.create(createGeneroDto);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Obtener todos los géneros',
    description: 'Retorna una lista de todos los géneros literarios registrados'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de géneros obtenida exitosamente',
  })
  findAll() {
    return this.generosService.findAll();
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Obtener un género por ID',
    description: 'Retorna la información de un género específico'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del género',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Género encontrado',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Género no encontrado' 
  })
  findOne(@Param('id') id: string) {
    return this.generosService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ 
    summary: 'Actualizar un género',
    description: 'Actualiza la información de un género existente'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del género',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Género actualizado exitosamente',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Género no encontrado' 
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El nombre del género ya existe' 
  })
  update(@Param('id') id: string, @Body() updateGeneroDto: UpdateGeneroDto) {
    return this.generosService.update(id, updateGeneroDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Eliminar un género',
    description: 'Elimina un género del sistema (solo si no tiene libros asociados)'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del género',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Género eliminado exitosamente',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Género no encontrado' 
  })
  @ApiResponse({ 
    status: 409, 
    description: 'No se puede eliminar porque tiene libros asociados' 
  })
  remove(@Param('id') id: string) {
    return this.generosService.remove(id);
  }
}
