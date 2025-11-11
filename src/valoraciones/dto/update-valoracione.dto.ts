import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, Min, Max, MaxLength } from 'class-validator';

export class UpdateValoracionDto {
  @ApiProperty({
    description: 'Nueva puntuación del libro (1-5 estrellas)',
    example: 4,
    minimum: 1,
    maximum: 5,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  @Min(1, { message: 'La puntuación mínima es 1 estrella' })
  @Max(5, { message: 'La puntuación máxima es 5 estrellas' })
  puntuacion?: number;

  @ApiProperty({
    description: 'Nuevo comentario o reseña',
    example: 'Actualizado: Me gustó aún más en una segunda lectura...',
    required: false,
    maxLength: 1000,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000, { message: 'El comentario no puede exceder 1000 caracteres' })
  comentario?: string;
}

