# Normalización de Géneros - Completado ✅

## Cambios Realizados

### 1. Nuevo Módulo de Géneros
Se creó un módulo completo para gestionar los géneros de forma independiente:

**Entidad (genero.entity.ts):**
- `id`: UUID único
- `nombre`: String único (ej: "Ficción", "Ciencia Ficción")
- `descripcion`: Descripción opcional del género
- `activo`: Estado del género
- `fechaCreacion`: Timestamp de creación

**Service (generos.service.ts):**
- `create()`: Crear nuevo género
- `findAll()`: Listar todos los géneros activos
- `findOne()`: Obtener por ID
- `findByNombre()`: Buscar por nombre exacto
- `update()`: Actualizar género
- `remove()`: Eliminar (con validación de dependencias)
- `getOrCreate()`: Helper para crear o recuperar género automáticamente

**Controller (generos.controller.ts):**
- `GET /generos`: Listar géneros
- `GET /generos/:id`: Obtener género
- `POST /generos`: Crear género
- `PATCH /generos/:id`: Actualizar género
- `DELETE /generos/:id`: Eliminar género

### 2. Modificación del Modelo de Libros

**Antes:**
```typescript
// LibroSchema contenía:
genero: {
  type: 'string',  // CSV: "Ficción,Aventura,Histórica"
}
```

**Después:**
```typescript
// LibroSchema YA NO tiene propiedad genero
// Se usa relación PERTENECE_A a nodos Genero
```

**Estructura en Neo4j:**
```cypher
(libro:Libro)-[:PERTENECE_A]->(genero:Genero)
```

### 3. Actualización del LibrosService

#### Método `create()`:
- ✅ Elimina la propiedad `genero` del nodo Libro
- ✅ Itera sobre cada género en `createLibroDto.genero[]`
- ✅ Usa `GenerosService.getOrCreate()` para obtener/crear cada género
- ✅ Crea relación `PERTENECE_A` entre libro y cada género
- ✅ Retorna array `generos` con objetos completos

#### Método `findAll()`:
- ✅ Query actualizado con `OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)`
- ✅ Usa `collect(DISTINCT g)` para agrupar géneros
- ✅ Retorna `generos` como array de objetos en lugar de CSV

#### Método `findOne()`:
- ✅ Query actualizado para incluir géneros via relación
- ✅ Retorna `generos` como array de objetos

#### Método `update()`:
- ✅ Extrae `genero` del DTO antes de actualizar
- ✅ Si se proporcionan géneros:
  - Elimina todas las relaciones `PERTENECE_A` existentes
  - Crea nuevas relaciones para cada género
  - Usa `getOrCreate()` para manejar géneros nuevos automáticamente
- ✅ Permite actualizar géneros parcialmente

#### Método `remove()`:
- ✅ Elimina relaciones `PERTENECE_A` antes de borrar el libro
- ✅ NO elimina los nodos de Género (pueden estar relacionados con otros libros)

#### Método `buscar()`:
- ✅ Query actualizado para buscar en nombres de géneros
- ✅ Busca en `g.nombre` en lugar de string CSV
- ✅ Usa `WITH` para agrupar géneros antes de formatos
- ✅ Retorna géneros como array de objetos

### 4. Registro en Neo4jService

```typescript
// neo4j.service.ts
this.neode.model(GENERO_MODEL, GeneroSchema as any);

get generos() {
  return this.neode.model(GENERO_MODEL);
}
```

## Beneficios de la Normalización

### 1. **Eficiencia en Queries**
- Búsquedas más rápidas usando índices en `Genero.nombre`
- Traversal de grafo optimizado para recomendaciones

### 2. **Integridad de Datos**
- Un solo lugar para cada género (no duplicados con diferentes formatos)
- Validaciones centralizadas
- Nombres consistentes

### 3. **Escalabilidad**
- Fácil agregar propiedades a géneros (descripción, icono, etc.)
- Posibilidad de crear jerarquías de géneros
- Relaciones entre géneros (subgéneros, géneros relacionados)

### 4. **Algoritmos de Recomendación**
- **Jaccard Similarity**: Calcular similitud entre usuarios/libros basado en géneros compartidos
  ```cypher
  MATCH (u1:Usuario)-[:COMPRO]->(:Libro)-[:PERTENECE_A]->(g:Genero)
  MATCH (u2:Usuario)-[:COMPRO]->(:Libro)-[:PERTENECE_A]->(g)
  RETURN count(DISTINCT g) as generosComunes
  ```

- **Cosine Similarity**: Vectorizar géneros para calcular similitud
  ```cypher
  MATCH (l:Libro)-[:PERTENECE_A]->(g:Genero)
  RETURN l.id, collect(g.nombre) as vectorGeneros
  ```

### 5. **Análisis y Reportes**
- Top géneros más populares
- Distribución de libros por género
- Trending genres
- Recomendaciones "más libros de X género"

## Estructura de Respuestas API

### Antes:
```json
{
  "id": "abc-123",
  "titulo": "El Señor de los Anillos",
  "genero": ["Fantasía", "Aventura", "Épica"]  // CSV convertido a array
}
```

### Ahora:
```json
{
  "id": "abc-123",
  "titulo": "El Señor de los Anillos",
  "generos": [
    {
      "id": "gen-001",
      "nombre": "Fantasía",
      "descripcion": "Mundos imaginarios y magia",
      "activo": true
    },
    {
      "id": "gen-002",
      "nombre": "Aventura",
      "descripcion": "Historias de exploración y acción",
      "activo": true
    },
    {
      "id": "gen-003",
      "nombre": "Épica",
      "descripcion": "Grandes historias heroicas",
      "activo": true
    }
  ]
}
```

## Queries Neo4j de Ejemplo

### Crear libro con géneros:
```cypher
// 1. Crear libro
CREATE (l:Libro {id: $libroId, titulo: $titulo, ...})

// 2. Para cada género:
MERGE (g:Genero {nombre: $nombreGenero})
ON CREATE SET g.id = $generoId, g.fechaCreacion = datetime()

// 3. Crear relación
MATCH (l:Libro {id: $libroId})
MATCH (g:Genero {id: $generoId})
MERGE (l)-[:PERTENECE_A]->(g)
```

### Obtener libros con géneros:
```cypher
MATCH (l:Libro)
OPTIONAL MATCH (l)-[:PERTENECE_A]->(g:Genero)
RETURN l, collect(DISTINCT g) as generos
```

### Buscar por género:
```cypher
MATCH (l:Libro)-[:PERTENECE_A]->(g:Genero)
WHERE toLower(g.nombre) CONTAINS toLower($termino)
RETURN l, collect(DISTINCT g) as generos
```

### Libros similares por género (Jaccard):
```cypher
MATCH (libro1:Libro {id: $libroId})-[:PERTENECE_A]->(g1:Genero)
WITH libro1, collect(DISTINCT g1.id) as generos1
MATCH (libro2:Libro)-[:PERTENECE_A]->(g2:Genero)
WHERE libro2.id <> libro1.id
WITH libro1, libro2, generos1, collect(DISTINCT g2.id) as generos2
WITH libro1, libro2, generos1, generos2,
     [g IN generos1 WHERE g IN generos2] as interseccion,
     generos1 + [g IN generos2 WHERE NOT g IN generos1] as union
RETURN libro2, 
       toFloat(size(interseccion)) / size(union) as similitudJaccard
ORDER BY similitudJaccard DESC
LIMIT 10
```

## Próximos Pasos

### 1. Normalización de Formatos (Opcional)
Actualmente los formatos están bien como nodos hijos de Libro con `TIENE_FORMATO`, 
ya que cada formato tiene precio/stock específico del libro.

**Considerar normalización si:**
- Se quiere información global de tipos de formato
- Se necesitan configuraciones por tipo de formato
- Se requiere facturación separada por formato

### 2. Implementar Recomendaciones
- Módulo de recomendaciones con algoritmos:
  - Content-based usando géneros (Jaccard)
  - Content-based usando atributos (Cosine)
  - Collaborative filtering con compras

### 3. Estadísticas de Géneros
- Endpoint para géneros más populares
- Conteo de libros por género
- Trending genres por período

## Testing de la Normalización

### Probar con Scalar (http://localhost:3000/docs):

1. **Crear géneros:**
```bash
POST /generos
{
  "nombre": "Ciencia Ficción",
  "descripcion": "Especulación científica y tecnológica"
}
```

2. **Crear libro con géneros:**
```bash
POST /libros
{
  "titulo": "Dune",
  "isbn": "978-0-441-17271-9",
  "autor": "Frank Herbert",
  "genero": ["Ciencia Ficción", "Aventura"],
  ...
}
```

3. **Buscar por género:**
```bash
GET /libros/buscar?termino=Ciencia
```

4. **Ver géneros del libro:**
```bash
GET /libros/{id}
```

## Conclusión

✅ **Normalización completada exitosamente**
- Todos los métodos actualizados
- Queries optimizadas para grafos
- API consistente
- Base lista para algoritmos de recomendación

🚀 **Siguiente fase:** Autenticación y módulo de compras para comenzar con las recomendaciones.
