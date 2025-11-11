import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsIn } from 'class-validator';

export class CreateFormatoDto {
  @ApiProperty({
    description: 'Nombre del tipo de formato',
    example: 'ebook',
    enum: ['fisico', 'ebook', 'audiolibro'],
  })
  @IsString()
  @IsIn(['fisico', 'ebook', 'audiolibro'], {
    message: 'El formato debe ser: fisico, ebook o audiolibro',
  })
  nombre: string;

  @ApiProperty({
    description: 'Descripción del formato',
    example: 'Libro en formato electrónico compatible con lectores digitales',
    required: false,
  })
  @IsString()
  @IsOptional()
  descripcion?: string;

  @ApiProperty({
    description: 'Estado del formato',
    example: true,
    required: false,
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  activo?: boolean;
}
