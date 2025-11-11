# ⭐ Módulo de Valoraciones

Sistema de valoraciones y reseñas para libros.

## 📋 Características

- ✅ Crear valoraciones (1-5 estrellas + comentario)
- ✅ Solo usuarios que compraron el libro pueden valorar
- ✅ Una valoración por usuario por libro
- ✅ Actualización automática de rating promedio del libro
- ✅ Ver valoraciones por libro
- ✅ Ver mis valoraciones
- ✅ Actualizar y eliminar mis valoraciones
- ✅ Relación en Neo4j: `(Usuario)-[:CALIFICO]->(Libro)`

---

## 🚀 Endpoints

### 1. Crear valoración (`POST /valoraciones`) 🔒

Crea una valoración para un libro (requiere haberlo comprado).

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Body:**
```json
{
  "libroId": "uuid-del-libro",
  "puntuacion": 5,
  "comentario": "Excelente libro, muy recomendado. La historia es cautivadora y los personajes están muy bien desarrollados."
}
```

**Validaciones:**
- ✅ Usuario autenticado
- ✅ Libro existe
- ✅ Usuario compró el libro previamente
- ✅ No ha valorado este libro antes
- ✅ Puntuación entre 1-5
- ✅ Comentario máximo 1000 caracteres

**Respuesta exitosa (201):**
```json
{
  "message": "Valoración creada exitosamente",
  "data": {
    "id": "uuid-valoracion",
    "libro": {
      "id": "uuid-libro",
      "titulo": "Harry Potter y la Piedra Filosofal"
    },
    "usuario": {
      "id": "uuid-usuario",
      "nombre": "Juan Pérez"
    },
    "puntuacion": 5,
    "comentario": "Excelente libro, muy recomendado...",
    "fechaValoracion": "2025-11-11T20:30:00.000Z",
    "util": 0
  }
}
```

**Errores:**
- `400 Bad Request`: No has comprado este libro
- `404 Not Found`: Libro no encontrado
- `409 Conflict`: Ya valoraste este libro

**Efectos secundarios:**
- 📊 Actualiza `valoracionPromedio` del libro
- 📊 Actualiza `numeroValoraciones` del libro

---

### 2. Valoraciones de un libro (`GET /valoraciones/libro/:libroId`)

Obtiene todas las valoraciones de un libro específico. **No requiere autenticación**.

**Respuesta exitosa (200):**
```json
{
  "message": "Valoraciones obtenidas exitosamente",
  "data": {
    "libro": {
      "id": "uuid-libro",
      "titulo": "Harry Potter y la Piedra Filosofal",
      "valoracionPromedio": 4.7,
      "numeroValoraciones": 152
    },
    "valoraciones": [
      {
        "id": "uuid-valoracion",
        "usuario": {
          "id": "uuid-usuario",
          "nombre": "Juan Pérez"
        },
        "puntuacion": 5,
        "comentario": "Excelente libro...",
        "fechaValoracion": "2025-11-11T20:30:00.000Z",
        "util": 12
      }
    ]
  },
  "total": 152
}
```

---

### 3. Mis valoraciones (`GET /valoraciones/mis-valoraciones`) 🔒

Obtiene todas las valoraciones del usuario autenticado.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Respuesta exitosa (200):**
```json
{
  "message": "Mis valoraciones obtenidas exitosamente",
  "data": [
    {
      "id": "uuid-valoracion",
      "libro": {
        "id": "uuid-libro",
        "titulo": "Harry Potter y la Piedra Filosofal",
        "autor": "J.K. Rowling",
        "portada": "url-portada"
      },
      "puntuacion": 5,
      "comentario": "Excelente libro...",
      "fechaValoracion": "2025-11-11T20:30:00.000Z",
      "util": 12
    }
  ],
  "total": 3
}
```

---

### 4. Detalle de valoración (`GET /valoraciones/:id`) 🔒

Obtiene una valoración específica del usuario.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Respuesta exitosa (200):**
```json
{
  "message": "Valoración encontrada",
  "data": {
    "id": "uuid-valoracion",
    "libro": {
      "id": "uuid-libro",
      "titulo": "Harry Potter y la Piedra Filosofal",
      "autor": "J.K. Rowling",
      "portada": "url-portada"
    },
    "usuario": {
      "id": "uuid-usuario",
      "nombre": "Juan Pérez"
    },
    "puntuacion": 5,
    "comentario": "Excelente libro...",
    "fechaValoracion": "2025-11-11T20:30:00.000Z",
    "util": 12
  }
}
```

---

### 5. Actualizar valoración (`PATCH /valoraciones/:id`) 🔒

Actualiza una valoración existente.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Body:**
```json
{
  "puntuacion": 4,
  "comentario": "Actualizado: Después de una segunda lectura, sigo pensando que es excelente..."
}
```

**Respuesta exitosa (200):**
```json
{
  "message": "Valoración actualizada exitosamente"
}
```

**Efectos secundarios:**
- 📊 Recalcula `valoracionPromedio` del libro si cambió la puntuación

---

### 6. Eliminar valoración (`DELETE /valoraciones/:id`) 🔒

Elimina una valoración.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Respuesta exitosa (200):**
```json
{
  "message": "Valoración eliminada exitosamente"
}
```

**Efectos secundarios:**
- 📊 Recalcula `valoracionPromedio` del libro
- 📊 Decrementa `numeroValoraciones` del libro

---

## 🗄️ Estructura de datos en Neo4j

### Relación CALIFICO

```cypher
(Usuario)-[:CALIFICO {
  id: string,
  libroId: string,
  usuarioId: string,
  puntuacion: number,     // 1-5
  comentario: string,
  fechaValoracion: DateTime,
  util: number            // Contador de "útil"
}]->(Libro)
```

### Propiedades actualizadas en Libro

```cypher
(:Libro {
  ...
  valoracionPromedio: float,  // Promedio de todas las puntuaciones
  numeroValoraciones: int     // Cantidad de valoraciones
})
```

---

## 🔄 Flujo de valoración

1. **Usuario compra un libro**
   - Se crea relación `COMPRO`

2. **Usuario valora el libro**
   - Sistema verifica que lo compró
   - Crea relación `CALIFICO`
   - Actualiza promedio del libro

3. **Cálculo automático del promedio**
   ```cypher
   MATCH (l:Libro {id: $libroId})
   OPTIONAL MATCH (:Usuario)-[v:CALIFICO]->(l)
   WITH l, 
        count(v) as numValoraciones,
        round(avg(v.puntuacion) * 10.0) / 10.0 as promedio
   SET l.numeroValoraciones = numValoraciones,
       l.valoracionPromedio = promedio
   ```

---

## 🧪 Ejemplos de uso

### Valorar un libro

```bash
POST http://localhost:3000/valoraciones
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "libroId": "abc-123",
  "puntuacion": 5,
  "comentario": "Me encantó este libro. La trama es increíble y no pude dejarlo."
}
```

### Ver valoraciones de un libro

```bash
GET http://localhost:3000/valoraciones/libro/abc-123
```

### Ver mis valoraciones

```bash
GET http://localhost:3000/valoraciones/mis-valoraciones
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Actualizar mi valoración

```bash
PATCH http://localhost:3000/valoraciones/xyz-789
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "puntuacion": 4,
  "comentario": "Después de pensarlo mejor, le doy 4 estrellas..."
}
```

---

## 📊 Consultas útiles en Neo4j

### Libros mejor valorados

```cypher
MATCH (l:Libro)
WHERE l.numeroValoraciones >= 5
RETURN l.titulo, l.autor, l.valoracionPromedio, l.numeroValoraciones
ORDER BY l.valoracionPromedio DESC, l.numeroValoraciones DESC
LIMIT 10
```

### Usuarios más activos valorando

```cypher
MATCH (u:Usuario)-[v:CALIFICO]->(:Libro)
RETURN u.nombre, count(v) as totalValoraciones
ORDER BY totalValoraciones DESC
LIMIT 10
```

### Valoraciones recientes

```cypher
MATCH (u:Usuario)-[v:CALIFICO]->(l:Libro)
RETURN u.nombre, l.titulo, v.puntuacion, v.comentario, v.fechaValoracion
ORDER BY v.fechaValoracion DESC
LIMIT 20
```

### Promedio de valoraciones por género

```cypher
MATCH (l:Libro)-[:PERTENECE_A]->(g:Genero)
MATCH (:Usuario)-[v:CALIFICO]->(l)
WITH g, avg(v.puntuacion) as promedio, count(v) as total
RETURN g.nombre, round(promedio * 10.0) / 10.0 as valoracionPromedio, total
ORDER BY valoracionPromedio DESC
```

---

## 🔐 Seguridad

- ✅ Solo usuarios autenticados pueden valorar
- ✅ Solo puedes valorar libros que compraste
- ✅ Solo puedes actualizar/eliminar tus propias valoraciones
- ✅ Una valoración por usuario por libro
- ✅ Validación de puntuación (1-5)
- ✅ Validación de longitud de comentario (máx 1000 chars)

---

## 🎯 Casos de uso

### 1. Usuario valora un libro después de comprarlo

```
1. Usuario compra libro → POST /compras
2. Usuario lee el libro
3. Usuario valora → POST /valoraciones
4. Sistema verifica compra
5. Crea valoración
6. Actualiza promedio del libro
```

### 2. Sistema muestra valoraciones en detalle del libro

```
1. GET /libros/:id → Obtiene libro con valoracionPromedio
2. GET /valoraciones/libro/:id → Obtiene todas las reseñas
3. Mostrar estrellas + lista de comentarios
```

### 3. Usuario actualiza su opinión

```
1. GET /valoraciones/mis-valoraciones → Ve su valoración
2. PATCH /valoraciones/:id → Actualiza puntuación/comentario
3. Sistema recalcula promedio del libro
```

---

## 🔜 Mejoras futuras

- 🔄 Sistema de "útil" para valoraciones
- 🏆 Badges para usuarios reviewers activos
- 📝 Respuestas a comentarios
- 🔍 Filtrar valoraciones por puntuación
- 📊 Analytics de valoraciones
- 🚫 Sistema de reportes para comentarios inapropiados

---

## ✅ Integración con otros módulos

### Con Compras:
```typescript
// Verificar si puede valorar
const haComprado = await comprasService.hasUserPurchasedBook(userId, libroId);
```

### Con Libros:
```typescript
// Actualizar automáticamente el rating promedio
await updateLibroRating(libroId);
```

### Con Recomendaciones (futuro):
```typescript
// Recomendar basado en libros bien valorados
MATCH (u:Usuario)-[v:CALIFICO]->(l:Libro)
WHERE v.puntuacion >= 4
// Encontrar libros similares...
```

---

¡El módulo de valoraciones está listo! 🎉
