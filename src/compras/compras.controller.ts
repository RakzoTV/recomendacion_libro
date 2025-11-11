import { Controller, Get, Post, Body, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ComprasService } from './compras.service';
import { CreateCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Compras')
@Controller('compras')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ComprasController {
  constructor(private readonly comprasService: ComprasService) {}

  @Post()
  @ApiOperation({ summary: 'Realizar una nueva compra' })
  @ApiResponse({ status: 201, description: 'Compra realizada exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos o stock insuficiente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Libro o formato no encontrado' })
  create(@GetUser() user, @Body() createCompraDto: CreateCompraDto) {
    return this.comprasService.create(user.id, createCompraDto);
  }

  @Get('mis-compras')
  @ApiOperation({ summary: 'Obtener mi historial de compras' })
  @ApiResponse({ status: 200, description: 'Historial obtenido exitosamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  findMyPurchases(@GetUser() user) {
    return this.comprasService.findMyPurchases(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalles de una compra específica' })
  @ApiResponse({ status: 200, description: 'Compra encontrada' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Compra no encontrada' })
  findOne(@GetUser() user, @Param('id') id: string) {
    return this.comprasService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar estado de entrega de una compra' })
  @ApiResponse({ status: 200, description: 'Estado actualizado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 404, description: 'Compra no encontrada' })
  update(@GetUser() user, @Param('id') id: string, @Body() updateCompraDto: UpdateCompraDto) {
    return this.comprasService.update(id, user.id, updateCompraDto);
  }
}

