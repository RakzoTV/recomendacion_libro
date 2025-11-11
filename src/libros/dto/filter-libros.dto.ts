import { IsString, IsOptional, IsNumber, Min, IsArray } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class FilterLibrosDto {
  @ApiPropertyOptional({
    description: 'Búsqueda por título (case insensitive)',
    example: 'soledad',
  })
  @IsString()
  @IsOptional()
  titulo?: string;

  @ApiPropertyOptional({
    description: 'Búsqueda por autor (case insensitive)',
    example: 'García Márquez',
  })
  @IsString()
  @IsOptional()
  autor?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por género',
    example: 'Realismo mágico',
  })
  @IsString()
  @IsOptional()
  genero?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por idioma',
    example: 'español',
  })
  @IsString()
  @IsOptional()
  idioma?: string;

  @ApiPropertyOptional({
    description: 'Año de publicación mínimo',
    example: 1900,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  añoMin?: number;

  @ApiPropertyOptional({
    description: 'Año de publicación máximo',
    example: 2025,
  })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  añoMax?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por palabras clave',
    example: ['familia', 'soledad'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  palabrasClave?: string[];

  @ApiPropertyOptional({
    description: 'Límite de resultados',
    example: 10,
    default: 20,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Página de resultados',
    example: 1,
    default: 1,
  })
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  page?: number;
}
