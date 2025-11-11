import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, IsIn } from 'class-validator';

export class CreateCompraDto {
  @ApiProperty({
    description: 'ID del libro a comprar',
    example: 'uuid-del-libro',
  })
  @IsString()
  libroId: string;

  @ApiProperty({
    description: 'Tipo de formato a comprar (fisico, ebook, audiolibro)',
    example: 'fisico',
  })
  @IsString()
  @IsIn(['fisico', 'ebook', 'audiolibro'], { message: 'El formato debe ser fisico, ebook o audiolibro' })
  formato: string;

  @ApiProperty({
    description: 'Cantidad de libros a comprar',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsNumber()
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  cantidad: number;

  @ApiProperty({
    description: 'Método de pago',
    example: 'tarjeta',
    required: false,
    enum: ['tarjeta', 'paypal', 'transferencia', 'efectivo'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['tarjeta', 'paypal', 'transferencia', 'efectivo'])
  metodoPago?: string;
}

