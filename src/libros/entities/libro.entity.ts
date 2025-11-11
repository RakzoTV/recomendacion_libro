export const LibroSchema = {
  id: {
    type: 'uuid' as const,
    primary: true,
    required: true,
  },
  titulo: {
    type: 'string' as const,
    required: true,
  },
  isbn: {
    type: 'string' as const,
    unique: true,
    required: true,
  },
  autor: {
    type: 'string' as const,
    required: true,
  },
  editorial: {
    type: 'string' as const,
  },
  sinopsis: {
    type: 'string' as const,
  },
  añoPublicacion: {
    type: 'number' as const,
    required: true,
  },
  idioma: {
    type: 'string' as const,
    required: true,
  },
  palabrasClave: {
    type: 'string' as const, // Guardamos como string separado por comas
  },
  portada: {
    type: 'string' as const, // URL de la imagen
  },
  valoracionPromedio: {
    type: 'number' as const,
    default: 0,
  },
  numeroValoraciones: {
    type: 'number' as const,
    default: 0,
  },
  fechaCreacion: {
    type: 'datetime' as const,
    default: () => new Date(),
  },
  activo: {
    type: 'boolean' as const,
    default: true,
  },
};

export const LIBRO_MODEL = 'Libro';

// Interfaces TypeScript
export interface ILibro {
  id: string;
  titulo: string;
  isbn: string;
  autor: string;
  editorial?: string;
  sinopsis?: string;
  añoPublicacion: number;
  genero: string[];
  idioma: string;
  palabrasClave?: string[];
  portada?: string;
  valoracionPromedio: number;
  numeroValoraciones: number;
  fechaCreacion: Date;
  activo: boolean;
}

// Propiedades de la relación TIENE_FORMATO
export interface IFormatoRelacion {
  precio: number;
  stock: number;
  disponible: boolean;
  duracion?: number; // Específico para audiolibros (minutos)
  tamaño?: number;   // Específico para ebooks (MB)
  paginas?: number;  // Específico para físicos
  peso?: number;     // Específico para físicos (gramos)
}
