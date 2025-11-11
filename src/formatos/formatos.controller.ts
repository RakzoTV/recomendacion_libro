import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FormatosService } from './formatos.service';
import { CreateFormatoDto } from './dto/create-formato.dto';
import { UpdateFormatoDto } from './dto/update-formato.dto';

@ApiTags('formatos')
@Controller('formatos')
export class FormatosController {
  constructor(private readonly formatosService: FormatosService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo tipo de formato' })
  @ApiResponse({ status: 201, description: 'Formato creado exitosamente' })
  @ApiResponse({ status: 409, description: 'El formato ya existe' })
  create(@Body() createFormatoDto: CreateFormatoDto) {
    return this.formatosService.create(createFormatoDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los formatos' })
  @ApiResponse({ status: 200, description: 'Lista de formatos obtenida' })
  findAll() {
    return this.formatosService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un formato por ID' })
  @ApiResponse({ status: 200, description: 'Formato encontrado' })
  @ApiResponse({ status: 404, description: 'Formato no encontrado' })
  findOne(@Param('id') id: string) {
    return this.formatosService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un formato' })
  @ApiResponse({ status: 200, description: 'Formato actualizado' })
  @ApiResponse({ status: 404, description: 'Formato no encontrado' })
  update(@Param('id') id: string, @Body() updateFormatoDto: UpdateFormatoDto) {
    return this.formatosService.update(id, updateFormatoDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un formato' })
  @ApiResponse({ status: 200, description: 'Formato eliminado' })
  @ApiResponse({ status: 404, description: 'Formato no encontrado' })
  @ApiResponse({ status: 409, description: 'No se puede eliminar, hay libros usándolo' })
  remove(@Param('id') id: string) {
    return this.formatosService.remove(id);
  }
}
