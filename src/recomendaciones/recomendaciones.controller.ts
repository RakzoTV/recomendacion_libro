import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { RecomendacionesService } from './recomendaciones.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('recommendations')
@Controller('recomendaciones')
export class RecomendacionesController {
  constructor(
    private readonly recomendacionesService: RecomendacionesService,
  ) {}

  @Get('personalizadas')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener recomendaciones personalizadas',
    description:
      'Genera recomendaciones basadas en el historial de compras y valoraciones del usuario usando similitud del coseno y Jaccard',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Número máximo de recomendaciones',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Recomendaciones generadas exitosamente',
  })
  @ApiResponse({
    status: 401,
    description: 'No autorizado',
  })
  async getRecomendacionesPersonalizadas(
    @GetUser() usuario: any,
    @Query('limit') limit?: number,
  ) {
    return this.recomendacionesService.getRecomendaciones(
      usuario.id,
      limit ? parseInt(limit.toString()) : 10,
    );
  }

  @Get('libro/:id')
  @ApiOperation({
    summary: 'Obtener libros similares a uno específico',
    description:
      'Genera recomendaciones de libros similares basándose en géneros y año de publicación usando Jaccard',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID del libro',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Número máximo de recomendaciones',
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Libros similares encontrados',
  })
  @ApiResponse({
    status: 404,
    description: 'Libro no encontrado',
  })
  async getRecomendacionesPorLibro(
    @Param('id') id: string,
    @Query('limit') limit?: number,
  ) {
    return this.recomendacionesService.getRecomendacionesPorLibro(
      id,
      limit ? parseInt(limit.toString()) : 5,
    );
  }

  @Get('populares')
  @ApiOperation({
    summary: 'Obtener libros más populares',
    description:
      'Retorna los libros mejor valorados, ordenados por rating y número de valoraciones',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Número máximo de libros',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Libros populares obtenidos exitosamente',
  })
  async getLibrosPopulares(@Query('limit') limit?: number) {
    return this.recomendacionesService['getLibrosMasPopulares'](
      limit ? parseInt(limit.toString()) : 10,
    );
  }
}
