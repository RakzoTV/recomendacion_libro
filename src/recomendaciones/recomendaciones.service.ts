import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { LIBRO_MODEL } from '../libros/entities/libro.entity';
import * as neo4j from 'neo4j-driver';

interface LibroConSimilitud {
  libro: any;
  similitud: number;
  razon: string;
}

@Injectable()
export class RecomendacionesService {
  private readonly logger = new Logger(RecomendacionesService.name);

  constructor(private readonly neo4jService: Neo4jService) {}

  /**
   * Obtiene recomendaciones personalizadas para un usuario
   * Combina similitud del coseno (datos numéricos) y Jaccard (géneros)
   */
  async getRecomendaciones(usuarioId: string, limit: number = 10) {
    try {
      // 1. Verificar que el usuario existe
      const usuario = await this.neo4jService.usuarios.find(usuarioId);
      if (!usuario) {
        throw new NotFoundException(`Usuario con ID ${usuarioId} no encontrado`);
      }

      // 2. Obtener el perfil del usuario (libros comprados y valorados)
      const perfilUsuario = await this.obtenerPerfilUsuario(usuarioId);

      if (perfilUsuario.librosInteractuados.length === 0) {
        // Si no tiene historial, retornar libros más populares
        return this.getLibrosMasPopulares(limit);
      }

      // 3. Obtener todos los libros candidatos (que no ha comprado)
      const candidatos = await this.obtenerLibrosCandidatos(usuarioId);

      // 4. Calcular similitud para cada candidato
      const recomendaciones: LibroConSimilitud[] = [];

      for (const candidato of candidatos) {
        const similitud = await this.calcularSimilitudTotal(
          perfilUsuario,
          candidato,
        );

        recomendaciones.push({
          libro: candidato,
          similitud: similitud.total,
          razon: similitud.razon,
        });
      }

      // 5. Ordenar por similitud descendente y limitar resultados
      recomendaciones.sort((a, b) => b.similitud - a.similitud);
      const topRecomendaciones = recomendaciones.slice(0, limit);

      this.logger.log(
        `Generadas ${topRecomendaciones.length} recomendaciones para usuario ${usuarioId}`,
      );

      return {
        message: 'Recomendaciones generadas exitosamente',
        data: topRecomendaciones.map((r) => ({
          ...r.libro,
          similitud: Math.round(r.similitud * 100) / 100,
          razon: r.razon,
        })),
        metadata: {
          algoritmos: ['Jaccard (géneros)', 'Similitud del Coseno (ratings, año)'],
          basadoEn: {
            librosComprados: perfilUsuario.librosInteractuados.length,
            generosPreferidos: perfilUsuario.generosPreferidos.slice(0, 3),
          },
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error al generar recomendaciones: ${error.message}`);
      throw new Error('Error al generar recomendaciones');
    }
  }

  /**
   * Obtiene el perfil del usuario basado en sus compras y valoraciones
   */
  private async obtenerPerfilUsuario(usuarioId: string) {
    const query = `
      MATCH (u:Usuario {id: $usuarioId})
      
      // Libros comprados con sus géneros
      OPTIONAL MATCH (u)-[c:COMPRO]->(lc:${LIBRO_MODEL})
      OPTIONAL MATCH (lc)-[:PERTENECE_A]->(gc:Genero)
      WITH u, lc, collect(DISTINCT gc.nombre) as generosLibro
      
      // Libros valorados
      OPTIONAL MATCH (u)-[v:CALIFICO]->(lv:${LIBRO_MODEL})
      
      WITH u,
           collect(DISTINCT {
             id: lc.id, 
             titulo: lc.titulo,
             año: lc.añoPublicacion,
             rating: lc.valoracionPromedio,
             generos: generosLibro
           }) as librosComprados,
           collect(DISTINCT {
             libroId: lv.id,
             puntuacion: v.puntuacion
           }) as valoraciones
      
      // Obtener todos los géneros (de libros comprados)
      OPTIONAL MATCH (u)-[:COMPRO]->(lb:${LIBRO_MODEL})-[:PERTENECE_A]->(g:Genero)
      
      RETURN u,
             librosComprados,
             valoraciones,
             collect(DISTINCT g.nombre) as todosGeneros
    `;

    const result = await this.neo4jService.cypherRead(query, { usuarioId });
    const record = result.records[0];

    const librosComprados = record.get('librosComprados').filter((l: any) => l.id);
    const valoraciones = record.get('valoraciones').filter((v: any) => v.libroId);
    const todosGeneros = record.get('todosGeneros');

    // Contar frecuencia de géneros para obtener preferencias
    const generosFrecuencia: { [key: string]: number } = {};
    todosGeneros.forEach((genero: string) => {
      generosFrecuencia[genero] = (generosFrecuencia[genero] || 0) + 1;
    });

    const generosPreferidos = Object.entries(generosFrecuencia)
      .sort(([, a], [, b]) => b - a)
      .map(([genero]) => genero);

    // Calcular rating promedio que da el usuario
    const ratingPromedio =
      valoraciones.length > 0
        ? valoraciones.reduce((sum: number, v: any) => sum + v.puntuacion, 0) /
          valoraciones.length
        : 3.5;

    return {
      librosInteractuados: librosComprados,
      valoraciones,
      generosPreferidos,
      ratingPromedio,
    };
  }

  /**
   * Obtiene libros que el usuario no ha comprado
   */
  private async obtenerLibrosCandidatos(usuarioId: string) {
    const query = `
      MATCH (l:${LIBRO_MODEL})
      WHERE l.activo = true
        AND NOT EXISTS {
          MATCH (u:Usuario {id: $usuarioId})-[:COMPRO]->(l)
        }
      OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
      OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
      
      RETURN l, 
             collect(DISTINCT g.nombre) as generos,
             collect(DISTINCT {
               tipo: f.nombre, 
               descripcion: f.descripcion, 
               precio: rf.precio, 
               stock: rf.stock, 
               disponible: rf.disponible, 
               duracion: rf.duracion, 
               tamaño: rf.tamaño, 
               paginas: rf.paginas, 
               peso: rf.peso
             }) as formatos
      LIMIT 100
    `;

    const result = await this.neo4jService.cypherRead(query, { usuarioId });

    return result.records.map((record: any) => {
      const libro = record.get('l').properties;
      const generos = record.get('generos').filter((g: string) => g);
      const formatos = record
        .get('formatos')
        .filter((f: any) => f && f.tipo)
        .map((f: any) => {
          const formatoLimpio: any = {
            tipo: f.tipo,
            precio: f.precio,
            stock: f.stock,
            disponible: f.disponible,
          };
          
          if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
          if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
          if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
          if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
          if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
          
          return formatoLimpio;
        });

      return {
        ...libro,
        generos,
        formatos,
      };
    });
  }

  /**
   * Calcula la similitud total combinando Jaccard y Coseno
   */
  private async calcularSimilitudTotal(perfilUsuario: any, candidato: any) {
    // 1. Similitud de Jaccard para géneros (70% peso)
    const similitudJaccard = this.calcularJaccard(
      perfilUsuario.generosPreferidos,
      candidato.generos,
    );

    // 2. Similitud del Coseno para atributos numéricos (30% peso)
    const similitudCoseno = this.calcularCosenoNumerico(
      perfilUsuario,
      candidato,
    );

    // Combinar similitudes con pesos
    const pesoJaccard = 0.7;
    const pesoCoseno = 0.3;

    const similitudTotal =
      similitudJaccard * pesoJaccard + similitudCoseno * pesoCoseno;

    // Generar razón de recomendación
    const generosComunes = perfilUsuario.generosPreferidos.filter((g: string) =>
      candidato.generos.includes(g),
    );

    let razon = '';
    if (generosComunes.length > 0) {
      razon = `Géneros en común: ${generosComunes.slice(0, 2).join(', ')}`;
    }
    if (candidato.valoracionPromedio >= 4.0) {
      razon += razon ? ' | ' : '';
      razon += `Excelente rating (${candidato.valoracionPromedio.toFixed(1)})`;
    }

    return {
      total: similitudTotal,
      jaccard: similitudJaccard,
      coseno: similitudCoseno,
      razon: razon || 'Basado en tus preferencias',
    };
  }

  /**
   * Índice de Jaccard para similitud de conjuntos (géneros)
   * Jaccard = |A ∩ B| / |A ∪ B|
   */
  private calcularJaccard(conjuntoA: string[], conjuntoB: string[]): number {
    if (conjuntoA.length === 0 || conjuntoB.length === 0) {
      return 0;
    }

    const setA = new Set(conjuntoA);
    const setB = new Set(conjuntoB);

    // Intersección
    const interseccion = new Set([...setA].filter((x) => setB.has(x)));

    // Unión
    const union = new Set([...setA, ...setB]);

    return interseccion.size / union.size;
  }

  /**
   * Similitud del Coseno para atributos numéricos
   * Coseno = (A · B) / (||A|| * ||B||)
   */
  private calcularCosenoNumerico(perfilUsuario: any, candidato: any): number {
    // Crear vectores normalizados
    const vectorUsuario = this.crearVectorUsuario(perfilUsuario);
    const vectorCandidato = this.crearVectorCandidato(candidato);

    // Producto punto
    const productoPunto =
      vectorUsuario.rating * vectorCandidato.rating +
      vectorUsuario.año * vectorCandidato.año;

    // Magnitudes
    const magnitudUsuario = Math.sqrt(
      vectorUsuario.rating ** 2 + vectorUsuario.año ** 2,
    );

    const magnitudCandidato = Math.sqrt(
      vectorCandidato.rating ** 2 + vectorCandidato.año ** 2,
    );

    if (magnitudUsuario === 0 || magnitudCandidato === 0) {
      return 0;
    }

    return productoPunto / (magnitudUsuario * magnitudCandidato);
  }

  /**
   * Crea vector normalizado del perfil del usuario
   */
  private crearVectorUsuario(perfilUsuario: any) {
    // Normalizar rating (0-5 -> 0-1)
    const rating = perfilUsuario.ratingPromedio / 5;

    // Normalizar año (últimos 50 años -> 0-1)
    const añoActual = new Date().getFullYear();
    const añosUsuario = perfilUsuario.librosInteractuados.map(
      (l: any) => l.año,
    );
    const añoPromedio =
      añosUsuario.length > 0
        ? añosUsuario.reduce((sum: number, a: number) => sum + a, 0) /
          añosUsuario.length
        : añoActual;

    const año = Math.max(0, Math.min(1, (añoPromedio - (añoActual - 50)) / 50));

    return { rating, año };
  }

  /**
   * Crea vector normalizado del libro candidato
   */
  private crearVectorCandidato(candidato: any) {
    // Normalizar rating (0-5 -> 0-1)
    const rating = (candidato.valoracionPromedio || 0) / 5;

    // Normalizar año
    const añoActual = new Date().getFullYear();
    const año = Math.max(
      0,
      Math.min(1, (candidato.añoPublicacion - (añoActual - 50)) / 50),
    );

    return { rating, año };
  }

  /**
   * Obtiene los libros más populares (fallback cuando no hay historial)
   */
  private async getLibrosMasPopulares(limit: number = 10) {
    const query = `
      MATCH (l:${LIBRO_MODEL})
      WHERE l.activo = true
      OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
      OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
      
      WITH l, 
           collect(DISTINCT g.nombre) as generos,
           collect(DISTINCT {
             tipo: f.nombre, 
             descripcion: f.descripcion, 
             precio: rf.precio, 
             stock: rf.stock, 
             disponible: rf.disponible, 
             duracion: rf.duracion, 
             tamaño: rf.tamaño, 
             paginas: rf.paginas, 
             peso: rf.peso
           }) as formatos
      ORDER BY l.valoracionPromedio DESC, l.numeroValoraciones DESC
      LIMIT $limit
      
      RETURN l, generos, formatos
    `;

    const result = await this.neo4jService.cypherRead(query, { 
      limit: neo4j.int(limit) 
    });

    const libros = result.records.map((record: any) => {
      const libro = record.get('l').properties;
      const generos = record.get('generos').filter((g: string) => g);
      const formatos = record
        .get('formatos')
        .filter((f: any) => f && f.tipo)
        .map((f: any) => {
          const formatoLimpio: any = {
            tipo: f.tipo,
            precio: f.precio,
            stock: f.stock,
            disponible: f.disponible,
          };
          
          if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
          if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
          if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
          if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
          if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
          
          return formatoLimpio;
        });

      return {
        ...libro,
        generos,
        formatos,
      };
    });

    return {
      message:
        'No tienes historial de compras. Aquí están los libros más populares',
      data: libros,
      metadata: {
        tipo: 'populares',
        basadoEn: 'Rating promedio y número de valoraciones',
      },
    };
  }

  /**
   * Obtiene recomendaciones similares a un libro específico
   */
  async getRecomendacionesPorLibro(libroId: string, limit: number = 5) {
    try {
      // Obtener el libro base
      const queryLibro = `
        MATCH (l:${LIBRO_MODEL} {id: $libroId})
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        RETURN l, collect(DISTINCT g.nombre) as generos
      `;

      const resultLibro = await this.neo4jService.cypherRead(queryLibro, {
        libroId,
      });

      if (resultLibro.records.length === 0) {
        throw new NotFoundException(`Libro con ID ${libroId} no encontrado`);
      }

      const libroBase = resultLibro.records[0].get('l').properties;
      const generosBase = resultLibro.records[0]
        .get('generos')
        .filter((g: string) => g);

      // Obtener libros similares
      const querySimilares = `
        MATCH (l:${LIBRO_MODEL})
        WHERE l.activo = true AND l.id <> $libroId
        OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
        OPTIONAL MATCH (l)-[rf:TIENE_FORMATO]->(f:TipoFormato)
        
        RETURN l, 
               collect(DISTINCT g.nombre) as generos,
               collect(DISTINCT {
                 tipo: f.nombre, 
                 descripcion: f.descripcion, 
                 precio: rf.precio, 
                 stock: rf.stock, 
                 disponible: rf.disponible, 
                 duracion: rf.duracion, 
                 tamaño: rf.tamaño, 
                 paginas: rf.paginas, 
                 peso: rf.peso
               }) as formatos
        LIMIT 50
      `;

      const resultSimilares = await this.neo4jService.cypherRead(
        querySimilares,
        { libroId },
      );

      const similitudes: LibroConSimilitud[] = [];

      for (const record of resultSimilares.records) {
        const libro = record.get('l').properties;
        const generos = record.get('generos').filter((g: string) => g);
        const formatos = record
          .get('formatos')
          .filter((f: any) => f && f.tipo)
          .map((f: any) => {
            const formatoLimpio: any = {
              tipo: f.tipo,
              precio: f.precio,
              stock: f.stock,
              disponible: f.disponible,
            };
            
            if (f.descripcion) formatoLimpio.descripcion = f.descripcion;
            if (f.duracion !== null && f.duracion !== undefined) formatoLimpio.duracion = f.duracion;
            if (f.tamaño !== null && f.tamaño !== undefined) formatoLimpio.tamaño = f.tamaño;
            if (f.paginas !== null && f.paginas !== undefined) formatoLimpio.paginas = f.paginas;
            if (f.peso !== null && f.peso !== undefined) formatoLimpio.peso = f.peso;
            
            return formatoLimpio;
          });

        // Calcular similitud Jaccard de géneros
        const similitudJaccard = this.calcularJaccard(generosBase, generos);

        // Similitud por año (más cercano = más similar)
        const diferenciaAños = Math.abs(
          libroBase.añoPublicacion - libro.añoPublicacion,
        );
        const similitudAño = Math.max(0, 1 - diferenciaAños / 50);

        // Similitud total (70% géneros, 30% año)
        const similitudTotal = similitudJaccard * 0.7 + similitudAño * 0.3;

        const generosComunes = generosBase.filter((g: string) =>
          generos.includes(g),
        );

        similitudes.push({
          libro: { ...libro, generos, formatos },
          similitud: similitudTotal,
          razon: `Géneros en común: ${generosComunes.join(', ') || 'Ninguno'}`,
        });
      }

      // Ordenar y limitar
      similitudes.sort((a, b) => b.similitud - a.similitud);
      const topSimilares = similitudes.slice(0, limit);

      return {
        message: `Libros similares a "${libroBase.titulo}"`,
        data: topSimilares.map((s) => ({
          ...s.libro,
          similitud: Math.round(s.similitud * 100) / 100,
          razon: s.razon,
        })),
        libroBase: {
          id: libroBase.id,
          titulo: libroBase.titulo,
          generos: generosBase,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error al generar recomendaciones por libro: ${error.message}`,
      );
      throw new Error('Error al generar recomendaciones por libro');
    }
  }
}
