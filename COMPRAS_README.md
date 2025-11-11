# 🛒 Módulo de Compras

Sistema de compras para el sistema de recomendación de libros.

## 📋 Características

- ✅ Realizar compras de libros en diferentes formatos
- ✅ Validación de stock disponible
- ✅ Actualización automática de inventario
- ✅ Historial de compras por usuario
- ✅ Seguimiento de estado de entrega
- ✅ Protección con JWT (solo usuarios autenticados)
- ✅ Relación en Neo4j: `(Usuario)-[:COMPRO]->(Libro)`

---

## 🚀 Endpoints

### 1. Realizar una compra (`POST /compras`) 🔒

Crea una nueva compra de un libro.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Body:**
```json
{
  "libroId": "uuid-del-libro",
  "formatoId": "uuid-del-formato",
  "cantidad": 1,
  "metodoPago": "tarjeta"
}
```

**Validaciones:**
- ✅ El libro existe
- ✅ El formato existe y pertenece al libro
- ✅ Hay stock disponible
- ✅ El formato está disponible para venta
- ✅ Cantidad mínima: 1

**Respuesta exitosa (201):**
```json
{
  "message": "Compra realizada exitosamente",
  "data": {
    "id": "uuid-compra",
    "libro": {
      "id": "uuid-libro",
      "titulo": "Harry Potter y la Piedra Filosofal",
      "autor": "J.K. Rowling"
    },
    "formato": {
      "id": "uuid-formato",
      "tipo": "fisico",
      "precio": 299.99
    },
    "cantidad": 1,
    "precioUnitario": 299.99,
    "total": 299.99,
    "fechaCompra": "2025-11-11T18:30:00.000Z",
    "metodoPago": "tarjeta",
    "estadoEntrega": "pendiente"
  }
}
```

**Efectos secundarios:**
- ⬇️ Reduce el stock del formato automáticamente
- 📊 Crea relación `(Usuario)-[:COMPRO]->(Libro)`

---

### 2. Mi historial de compras (`GET /compras/mis-compras`) 🔒

Obtiene todas las compras del usuario autenticado.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Respuesta exitosa (200):**
```json
{
  "message": "Historial de compras obtenido exitosamente",
  "data": [
    {
      "id": "uuid-compra",
      "libro": {
        "id": "uuid-libro",
        "titulo": "Harry Potter y la Piedra Filosofal",
        "autor": "J.K. Rowling",
        "portada": "url-portada",
        "generos": [
          { "id": "uuid-genero", "nombre": "Fantasía" }
        ]
      },
      "formato": {
        "id": "uuid-formato",
        "tipo": "fisico"
      },
      "cantidad": 1,
      "precioUnitario": 299.99,
      "total": 299.99,
      "fechaCompra": "2025-11-11T18:30:00.000Z",
      "metodoPago": "tarjeta",
      "estadoEntrega": "enviado"
    }
  ],
  "total": 1
}
```

---

### 3. Detalles de una compra (`GET /compras/:id`) 🔒

Obtiene los detalles completos de una compra específica.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Parámetros:**
- `id`: UUID de la compra

**Respuesta exitosa (200):**
```json
{
  "message": "Compra encontrada",
  "data": {
    "id": "uuid-compra",
    "libro": {
      "id": "uuid-libro",
      "titulo": "Harry Potter y la Piedra Filosofal",
      "autor": "J.K. Rowling",
      "isbn": "978-0439708180",
      "portada": "url-portada",
      "sinopsis": "La historia de un niño mago...",
      "generos": [
        { "id": "uuid", "nombre": "Fantasía" },
        { "id": "uuid", "nombre": "Aventura" }
      ]
    },
    "formato": {
      "id": "uuid-formato",
      "tipo": "fisico",
      "precio": 299.99
    },
    "cantidad": 1,
    "precioUnitario": 299.99,
    "total": 299.99,
    "fechaCompra": "2025-11-11T18:30:00.000Z",
    "metodoPago": "tarjeta",
    "estadoEntrega": "enviado"
  }
}
```

---

### 4. Actualizar estado de entrega (`PATCH /compras/:id`) 🔒

Actualiza el estado de entrega de una compra.

**Headers:**
```
Authorization: Bearer <tu-token-jwt>
```

**Parámetros:**
- `id`: UUID de la compra

**Body:**
```json
{
  "estadoEntrega": "enviado"
}
```

**Estados permitidos:**
- `pendiente` - Orden recibida
- `enviado` - En tránsito
- `entregado` - Recibido
- `cancelado` - Cancelado

**Respuesta exitosa (200):**
```json
{
  "message": "Estado de compra actualizado exitosamente"
}
```

---

## 🗄️ Estructura de datos en Neo4j

### Relación COMPRO

```cypher
(Usuario)-[:COMPRO {
  id: string,
  libroId: string,
  usuarioId: string,
  formatoId: string,
  precio: number,
  cantidad: number,
  total: number,
  fechaCompra: DateTime,
  metodoPago: string,
  estadoEntrega: string
}]->(Libro)
```

### Ejemplo de creación manual (Cypher)

```cypher
MATCH (u:Usuario {email: "juan@ejemplo.com"})
MATCH (l:Libro {isbn: "978-0439708180"})
MATCH (f:LibroFormato {tipo: "fisico"})<-[:TIENE_FORMATO]-(l)
CREATE (u)-[:COMPRO {
  id: randomUUID(),
  libroId: l.id,
  usuarioId: u.id,
  formatoId: f.id,
  precio: 299.99,
  cantidad: 1,
  total: 299.99,
  fechaCompra: datetime(),
  metodoPago: "tarjeta",
  estadoEntrega: "pendiente"
}]->(l)
SET f.stock = f.stock - 1
RETURN u, l, f
```

---

## 🔄 Flujo de compra

1. **Usuario autenticado** quiere comprar un libro
2. **Sistema valida:**
   - Libro existe
   - Formato existe y pertenece al libro
   - Hay stock disponible
   - Formato disponible para venta
3. **Sistema crea:**
   - Relación COMPRO entre Usuario y Libro
   - Propiedades: precio, cantidad, total, fecha, etc.
4. **Sistema actualiza:**
   - Reduce el stock del formato
5. **Retorna:**
   - Detalles completos de la compra

---

## 🧪 Ejemplos de uso

### Comprar un libro físico

```bash
POST http://localhost:3000/compras
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "libroId": "abc-123",
  "formatoId": "def-456",
  "cantidad": 2,
  "metodoPago": "paypal"
}
```

### Ver mi historial

```bash
GET http://localhost:3000/compras/mis-compras
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Actualizar estado

```bash
PATCH http://localhost:3000/compras/abc-xyz-789
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "estadoEntrega": "entregado"
}
```

---

## 📊 Consultas útiles en Neo4j

### Ver todas las compras de un usuario

```cypher
MATCH (u:Usuario {email: "juan@ejemplo.com"})-[c:COMPRO]->(l:Libro)
RETURN u.nombre, l.titulo, c.total, c.fechaCompra, c.estadoEntrega
ORDER BY c.fechaCompra DESC
```

### Libros más comprados

```cypher
MATCH (:Usuario)-[c:COMPRO]->(l:Libro)
RETURN l.titulo, l.autor, count(c) as totalCompras, sum(c.cantidad) as totalUnidades
ORDER BY totalCompras DESC
LIMIT 10
```

### Ingresos totales por libro

```cypher
MATCH (:Usuario)-[c:COMPRO]->(l:Libro)
RETURN l.titulo, sum(c.total) as ingresoTotal
ORDER BY ingresoTotal DESC
```

### Verificar si un usuario compró un libro

```cypher
MATCH (u:Usuario {id: $usuarioId})-[c:COMPRO]->(l:Libro {id: $libroId})
RETURN count(c) > 0 as haComprado
```

---

## 🔐 Seguridad

- ✅ Todos los endpoints requieren autenticación JWT
- ✅ Los usuarios solo pueden ver sus propias compras
- ✅ Validación de stock antes de comprar
- ✅ Validación de relación Libro-Formato
- ✅ Actualización atómica de stock

---

## 🎯 Casos de uso

### 1. Usuario compra un libro
- Login → Obtener token
- Buscar libro → Obtener libroId y formatoId
- Crear compra con los IDs
- Recibir confirmación

### 2. Usuario revisa su historial
- Login → Obtener token
- GET /compras/mis-compras
- Ver lista de todas sus compras

### 3. Sistema verifica compra antes de permitir valoración
- Usar método `hasUserPurchasedBook(usuarioId, libroId)`
- Solo permitir valorar si retorna `true`

---

## 🔜 Próximos pasos

Ahora que tienes compras, puedes:
1. ✅ Crear módulo de Valoraciones (requiere haber comprado el libro)
2. ✅ Crear módulo de Carrito (mejora UX antes de comprar)
3. ✅ Implementar Recomendaciones basadas en historial de compras
