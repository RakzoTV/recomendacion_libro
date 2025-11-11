export const UsuarioSchema = {
  id: {
    type: 'uuid' as const,
    primary: true,
    required: true,
  },
  email: {
    type: 'string' as const,
    unique: true,
    required: true,
  },
  password: {
    type: 'string' as const,
    required: true,
    hidden: true, // No se devuelve en consultas por defecto
  },
  nombre: {
    type: 'string' as const,
    required: true,
  },
  apellido: {
    type: 'string' as const,
  },
  telefono: {
    type: 'string' as const,
  },
  fechaRegistro: {
    type: 'datetime' as const,
    default: () => new Date(),
  },
  activo: {
    type: 'boolean' as const,
    default: true,
  },
};

export const USUARIO_MODEL = 'Usuario';

// Interface para TypeScript
export interface IUsuario {
  id: string;
  email: string;
  nombre: string;
  apellido?: string;
  telefono?: string;
  fechaRegistro: Date;
  activo: boolean;
}


