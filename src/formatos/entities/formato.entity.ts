export const FormatoSchema = {
  id: {
    type: 'uuid' as const,
    primary: true,
    required: true,
  },
  nombre: {
    type: 'string' as const,
    required: true,
    unique: true, // 'fisico', 'ebook', 'audiolibro'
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

export const FORMATO_MODEL = 'TipoFormato';

export interface IFormato {
  id: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  fechaCreacion: Date;
}
