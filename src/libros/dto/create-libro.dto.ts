import { IsString, IsNumber, IsArray, IsOptional, IsUrl, Min, Max, IsBoolean, ValidateNested, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateLibroFormatoDto {
  @ApiProperty({
    description: 'Tipo de formato del libro',
    enum: ['fisico', 'ebook', 'audiolibro'],
    example: 'fisico',
  })
  @IsString()
  @IsIn(['fisico', 'ebook', 'audiolibro'])
  tipo: string;

  @ApiProperty({
    description: 'Precio del formato',
    example: 19.99,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  precio: number;

  @ApiProperty({
    description: 'Stock disponible',
    example: 50,
    required: false,
    minimum: 0,
  })
  @IsNumber()
  @IsOptional()
  @Min(0)
  stock?: number;

  @ApiProperty({
    description: 'Indica si el formato está disponible para venta',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  disponible?: boolean;

  @ApiProperty({
    description: 'Duración en minutos (solo para audiolibros)',
    example: 480,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  duracion?: number;

  @ApiProperty({
    description: 'Tamaño en MB (solo para ebooks)',
    example: 5.2,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  tamaño?: number;

  @ApiProperty({
    description: 'Número de páginas (solo para libros físicos)',
    example: 350,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  paginas?: number;

  @ApiProperty({
    description: 'Peso en gramos (solo para libros físicos)',
    example: 450,
    required: false,
  })
  @IsNumber()
  @IsOptional()
  peso?: number;
}

export class CreateLibroDto {
  @ApiProperty({
    description: 'Título del libro',
    example: 'Cien años de soledad',
  })
  @IsString()
  titulo: string;

  @ApiProperty({
    description: 'ISBN del libro (único)',
    example: '978-3-16-148410-0',
  })
  @IsString()
  isbn: string;

  @ApiProperty({
    description: 'Autor del libro',
    example: 'Gabriel García Márquez',
  })
  @IsString()
  autor: string;

  @ApiProperty({
    description: 'Editorial del libro',
    example: 'Editorial Sudamericana',
    required: false,
  })
  @IsString()
  @IsOptional()
  editorial?: string;

  @ApiProperty({
    description: 'Sinopsis del libro',
    example: 'La historia de la familia Buendía a lo largo de siete generaciones...',
    required: false,
  })
  @IsString()
  @IsOptional()
  sinopsis?: string;

  @ApiProperty({
    description: 'Año de publicación',
    example: 1967,
    minimum: 1000,
  })
  @IsNumber()
  @Min(1000)
  @Max(new Date().getFullYear() + 1)
  añoPublicacion: number;

  @ApiProperty({
    description: 'Géneros del libro',
    example: ['Realismo mágico', 'Drama', 'Ficción'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  genero: string[];

  @ApiProperty({
    description: 'Idioma del libro',
    example: 'español',
  })
  @IsString()
  idioma: string;

  @ApiProperty({
    description: 'Palabras clave relacionadas con el libro',
    example: ['familia', 'memoria', 'soledad', 'América Latina'],
    required: false,
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  palabrasClave?: string[];

  @ApiProperty({
    description: 'Formatos disponibles del libro',
    type: [CreateLibroFormatoDto],
    example: [
      {
        tipo: 'fisico',
        precio: 19.99,
        stock: 50,
        disponible: true,
        paginas: 350,
        peso: 450
      },
      {
        tipo: 'ebook',
        precio: 9.99,
        disponible: true,
        tamaño: 5.2
      }
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLibroFormatoDto)
  formatos: CreateLibroFormatoDto[];
}

