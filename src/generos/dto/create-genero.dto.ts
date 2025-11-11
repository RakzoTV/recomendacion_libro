import { IsString, IsOptional, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateGeneroDto {
  @ApiProperty({
    description: 'Nombre del género',
    example: 'Realismo mágico',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombre: string;

  @ApiProperty({
    description: 'Descripción del género',
    example: 'Género literario que incorpora elementos fantásticos en situaciones realistas',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  descripcion?: string;
}

