// Relación CALIFICO entre Usuario y Libro
// (Usuario)-[:CALIFICO {propiedades}]->(Libro)

export const VALORACION_RELATIONSHIP = 'CALIFICO';

export interface ValoracionProperties {
  id: string;
  libroId: string;
  usuarioId: string;
  puntuacion: number; // 1-5 estrellas
  comentario?: string;
  fechaValoracion: Date;
  util?: number; // Número de usuarios que marcaron como útil
}

