// Relación COMPRO entre Usuario y Libro
// (Usuario)-[:COMPRO {propiedades}]->(Libro)

export const COMPRA_RELATIONSHIP = 'COMPRO';

export interface CompraProperties {
  id: string;
  libroId: string;
  usuarioId: string;
  formatoId: string;
  precio: number;
  cantidad: number;
  total: number;
  fechaCompra: Date;
  metodoPago?: string;
  estadoEntrega?: string; // 'pendiente' | 'enviado' | 'entregado'
}

