import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn } from 'class-validator';

export class UpdateCompraDto {
  @ApiProperty({
    description: 'Estado de entrega de la compra',
    example: 'enviado',
    required: false,
    enum: ['pendiente', 'enviado', 'entregado', 'cancelado'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['pendiente', 'enviado', 'entregado', 'cancelado'])
  estadoEntrega?: string;
}

