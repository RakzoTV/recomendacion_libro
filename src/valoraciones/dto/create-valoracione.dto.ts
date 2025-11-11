import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, Max, MaxLength } from 'class-validator';

export class CreateValoracionDto {
  @ApiProperty({
    description: 'ID del libro a valorar',
    example: 'uuid-del-libro',
  })
  @IsString()
  libroId: string;

  @ApiProperty({
    description: 'Puntuación del libro (1-5 estrellas)',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsNumber()
  @Min(1, { message: 'La puntuación mínima es 1 estrella' })
  @Max(5, { message: 'La puntuación máxima es 5 estrellas' })
  puntuacion: number;

  @ApiProperty({
    description: 'Comentario o reseña del libro',
    example: 'Excelente libro, muy recomendado. La historia es cautivadora...',
    required: false,
    maxLength: 1000,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000, { message: 'El comentario no puede exceder 1000 caracteres' })
  comentario?: string;
}

