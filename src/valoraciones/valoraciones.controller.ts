import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ValoracionesService } from './valoraciones.service';
import { CreateValoracionDto } from './dto/create-valoracione.dto';
import { UpdateValoracionDto } from './dto/update-valoracione.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Valoraciones')
@Controller('valoraciones')
export class ValoracionesController {
  constructor(private readonly valoracionesService: ValoracionesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear una valoración para un libro (requiere haberlo comprado)' })
  @ApiResponse({ status: 201, description: 'Valoración creada exitosamente' })
  @ApiResponse({ status: 400, description: 'No has comprado este libro' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Libro no encontrado' })
  @ApiResponse({ status: 409, description: 'Ya valoraste este libro' })
  create(@GetUser() user, @Body() createValoracionDto: CreateValoracionDto) {
    return this.valoracionesService.create(user.id, createValoracionDto);
  }

  @Get('mis-valoraciones')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener mis valoraciones' })
  @ApiResponse({ status: 200, description: 'Valoraciones obtenidas exitosamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  findMyValoraciones(@GetUser() user) {
    return this.valoracionesService.findMyValoraciones(user.id);
  }

  @Get('libro/:libroId')
  @ApiOperation({ summary: 'Obtener todas las valoraciones de un libro' })
  @ApiResponse({ status: 200, description: 'Valoraciones obtenidas exitosamente' })
  @ApiResponse({ status: 404, description: 'Libro no encontrado' })
  findByLibro(@Param('libroId') libroId: string) {
    return this.valoracionesService.findByLibro(libroId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener una valoración específica' })
  @ApiResponse({ status: 200, description: 'Valoración encontrada' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Valoración no encontrada' })
  findOne(@GetUser() user, @Param('id') id: string) {
    return this.valoracionesService.findOne(id, user.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar mi valoración' })
  @ApiResponse({ status: 200, description: 'Valoración actualizada exitosamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Valoración no encontrada' })
  update(@GetUser() user, @Param('id') id: string, @Body() updateValoracionDto: UpdateValoracionDto) {
    return this.valoracionesService.update(id, user.id, updateValoracionDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar mi valoración' })
  @ApiResponse({ status: 200, description: 'Valoración eliminada exitosamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Valoración no encontrada' })
  remove(@GetUser() user, @Param('id') id: string) {
    return this.valoracionesService.remove(id, user.id);
  }
}

