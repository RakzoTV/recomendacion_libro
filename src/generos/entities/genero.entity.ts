export const GeneroSchema = {
  id: {
    type: 'uuid' as const,
    primary: true,
    required: true,
  },
  nombre: {
    type: 'string' as const,
    unique: true,
    required: true,
  },
  descripcion: {
    type: 'string' as const,
  },
  activo: {
    type: 'boolean' as const,
    default: true,
  },
  fechaCreacion: {
    type: 'datetime' as const,
    default: () => new Date(),
  },
};

export const GENERO_MODEL = 'Genero';

// Interface TypeScript
export interface IGenero {
  id: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  fechaCreacion: Date;
}

