import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { LibrosService } from './libros.service';
import { CreateLibroDto } from './dto/create-libro.dto';
import { UpdateLibroDto } from './dto/update-libro.dto';
import { FilterLibrosDto } from './dto/filter-libros.dto';
import { multerConfig } from './multer.config';

@ApiTags('books')
@Controller('libros')
export class LibrosController {
  constructor(private readonly librosService: LibrosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ 
    summary: 'Crear un nuevo libro',
    description: 'Registra un nuevo libro en el catálogo con sus formatos disponibles (físico, eBook, audiolibro)'
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Libro creado exitosamente',
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El ISBN ya está registrado' 
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos de entrada inválidos o falta al menos un formato' 
  })
  create(@Body() createLibroDto: CreateLibroDto) {
    return this.librosService.create(createLibroDto);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Obtener todos los libros',
    description: 'Retorna una lista paginada de libros con opciones de filtrado'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de libros obtenida exitosamente',
  })
  findAll(@Query() filterDto: FilterLibrosDto) {
    return this.librosService.findAll(filterDto);
  }

  @Get('buscar')
  @ApiOperation({ 
    summary: 'Buscar libros',
    description: 'Busca libros por título, autor, género o palabras clave'
  })
  @ApiQuery({
    name: 'q',
    description: 'Término de búsqueda',
    example: 'García Márquez',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Búsqueda completada',
  })
  buscar(@Query('q') termino: string) {
    return this.librosService.buscar(termino);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Obtener un libro por ID',
    description: 'Retorna la información completa de un libro incluyendo todos sus formatos disponibles'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del libro',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Libro encontrado',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Libro no encontrado' 
  })
  findOne(@Param('id') id: string) {
    return this.librosService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ 
    summary: 'Actualizar un libro',
    description: 'Actualiza la información de un libro existente. Solo se actualizarán los campos proporcionados.'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del libro',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Libro actualizado exitosamente',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Libro no encontrado' 
  })
  @ApiResponse({ 
    status: 409, 
    description: 'El ISBN ya está registrado' 
  })
  update(@Param('id') id: string, @Body() updateLibroDto: UpdateLibroDto) {
    return this.librosService.update(id, updateLibroDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Eliminar un libro',
    description: 'Elimina un libro del catálogo junto con todos sus formatos'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del libro',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Libro eliminado exitosamente',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Libro no encontrado' 
  })
  remove(@Param('id') id: string) {
    return this.librosService.remove(id);
  }

  @Post(':id/portada')
  @UseInterceptors(FileInterceptor('file', multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ 
    summary: 'Subir portada del libro',
    description: 'Sube una imagen para la portada del libro (JPG, PNG, GIF, WEBP - máx 5MB)'
  })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del libro',
    example: '550e8400-e29b-41d4-a716-446655440000'
  })
  @ApiBody({
    description: 'Archivo de imagen para la portada',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Portada subida exitosamente',
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Libro no encontrado' 
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Archivo inválido o muy grande' 
  })
  async uploadPortada(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.librosService.updatePortada(id, file.filename);
  }
}
