# Refactorización de Arquitectura de Formatos

## Problema Identificado

Los formatos de libros se estaban creando como nodos duplicados (`LibroFormato`) que combinaban:
- **Datos normalizados** (tipo de formato: "fisico", "ebook", "audiolibro")
- **Datos específicos de instancia** (precio, stock, disponibilidad, páginas, etc.)

Esto causaba que cada libro creara su propio nodo de formato, incluso si era del mismo tipo:

```
❌ ANTES (incorrecto):
Libro1 → LibroFormato{tipo:"fisico", precio:25, stock:10}
Libro2 → LibroFormato{tipo:"fisico", precio:30, stock:5}  // Duplicado innecesario
```

## Solución Implementada

Se normalizó la arquitectura para usar:
- **Nodos `TipoFormato`**: Tipos normalizados reutilizables (fisico, ebook, audiolibro)
- **Relación `TIENE_FORMATO` con propiedades**: Datos específicos de cada libro-formato

```
✅ AHORA (correcto):
Libro1 -[:TIENE_FORMATO {precio:25, stock:10}]-> TipoFormato{nombre:"fisico"}
Libro2 -[:TIENE_FORMATO {precio:30, stock:5}]-> TipoFormato{nombre:"fisico"}  // Reutiliza el mismo nodo
```

## Archivos Modificados

### 1. **src/libros/entities/libro.entity.ts**
- ❌ Eliminado: `LibroFormatoSchema` y `LIBRO_FORMATO_MODEL`
- ❌ Eliminado: Interface `ILibroFormato`
- ✅ Agregado: Interface `IFormatoRelacion` para propiedades de la relación

### 2. **src/neo4j/neo4j.service.ts**
- ❌ Eliminado: Importación de `LibroFormatoSchema` y `LIBRO_FORMATO_MODEL`
- ❌ Eliminado: Registro del modelo `LibroFormato`
- ❌ Eliminado: Getter `librosFormatos()`
- ✅ Mantenido: Getter `tiposFormato()` para acceder a `TipoFormato`

### 3. **src/libros/libros.service.ts**
- ✅ Agregado: Helper `convertirFechasNeo4j()` para conversión de fechas Neo4j
- ✅ Modificado: `create()` - Ahora crea relaciones `TIENE_FORMATO` con propiedades
- ✅ Modificado: `findAll()` - Query actualizada para extraer propiedades de relaciones
- ✅ Modificado: `findOne()` - Query actualizada para extraer propiedades de relaciones
- ✅ Modificado: `update()` - Actualiza relaciones en lugar de nodos
- ✅ Modificado: `remove()` - Elimina solo relaciones, no nodos de formato
- ✅ Modificado: `buscar()` - Query actualizada para extraer propiedades de relaciones

### 4. **src/compras/dto/create-compra.dto.ts**
- ❌ Eliminado: Campo `formatoId: string`
- ✅ Agregado: Campo `formato: string` con validación `@IsIn(['fisico', 'ebook', 'audiolibro'])`

### 5. **src/compras/compras.service.ts**
- ✅ Modificado: `create()` - Busca formato por nombre, actualiza stock en relación
- ✅ Modificado: `findMyPurchases()` - Obtiene formato de propiedades de la relación `COMPRO`
- ✅ Modificado: `findOne()` - Obtiene formato de propiedades de la relación `COMPRO`

## Estructura de Datos

### Nodo TipoFormato
```typescript
{
  id: "uuid",
  nombre: "fisico" | "ebook" | "audiolibro",
  descripcion: "Descripción del formato"
}
```

### Relación TIENE_FORMATO (propiedades)
```typescript
{
  precio: number,           // Requerido
  stock: number,            // Requerido (default: 0)
  disponible: boolean,      // Requerido (default: true)
  
  // Opcionales según tipo:
  duracion?: number,        // Solo audiolibros (minutos)
  tamaño?: number,          // Solo ebooks (MB)
  paginas?: number,         // Solo físicos
  peso?: number             // Solo físicos (gramos)
}
```

### Relación COMPRO (propiedades)
```typescript
{
  id: "uuid",
  libroId: "uuid",
  usuarioId: "uuid",
  formato: "fisico" | "ebook" | "audiolibro",  // Tipo de formato comprado
  precio: number,
  cantidad: number,
  total: number,
  fechaCompra: DateTime,
  metodoPago: string,
  estadoEntrega: string
}
```

## Seed de Tipos de Formato

Usar el query del archivo `SEED_FORMATOS.md` para crear los 3 tipos de formato base:

```cypher
MERGE (f1:TipoFormato {nombre: 'fisico'})
SET f1.id = randomUUID(),
    f1.descripcion = 'Libro físico impreso'

MERGE (f2:TipoFormato {nombre: 'ebook'})
SET f2.id = randomUUID(),
    f2.descripcion = 'Libro digital en formato electrónico'

MERGE (f3:TipoFormato {nombre: 'audiolibro'})
SET f3.id = randomUUID(),
    f3.descripcion = 'Libro en formato de audio narrado'

RETURN f1, f2, f3
```

## Ventajas de la Nueva Arquitectura

1. ✅ **Normalización correcta**: Los tipos de formato se reutilizan
2. ✅ **Menos duplicación**: Solo 3 nodos TipoFormato en lugar de N×3
3. ✅ **Datos en el lugar correcto**: Precio/stock en la relación (donde pertenecen)
4. ✅ **Consultas más eficientes**: Menos nodos en la base de datos
5. ✅ **Escalabilidad**: Agregar nuevos libros no crea nuevos tipos de formato
6. ✅ **Consistencia**: Todos los "fisico" apuntan al mismo nodo normalizado

## Validación de Formatos

El DTO de compras ahora valida que el formato sea uno de los 3 permitidos:

```typescript
@IsIn(['fisico', 'ebook', 'audiolibro'], { 
  message: 'El formato debe ser fisico, ebook o audiolibro' 
})
formato: string;
```

## Queries Ejemplo

### Crear libro con formatos
```typescript
{
  "titulo": "El Quijote",
  "isbn": "978-3-16-148410-0",
  "autor": "Miguel de Cervantes",
  "genero": ["Clásico", "Ficción"],
  "formatos": [
    {
      "tipo": "fisico",
      "precio": 25.99,
      "stock": 10,
      "paginas": 500,
      "peso": 800
    },
    {
      "tipo": "ebook",
      "precio": 9.99,
      "stock": 999,
      "tamaño": 2.5
    }
  ]
}
```

### Comprar un libro
```typescript
{
  "libroId": "uuid-del-libro",
  "formato": "fisico",  // Ya no es formatoId
  "cantidad": 1,
  "metodoPago": "tarjeta"
}
```

## Migración de Datos Existentes

Como el usuario confirmó que **no tiene datos todavía**, no fue necesaria ninguna migración. 

Si hubiera datos existentes, la migración sería:
1. Crear los 3 nodos TipoFormato base
2. Para cada LibroFormato existente:
   - Buscar el TipoFormato correspondiente por nombre
   - Crear relación TIENE_FORMATO con las propiedades (precio, stock, etc.)
   - Eliminar el nodo LibroFormato
3. Actualizar las compras para usar `formato` en lugar de `formatoId`
