# 📚 API de Libros - Ejemplos de uso

## Base URL
```
http://localhost:3000
```

---

## 📖 Crear un libro

### POST `/libros`

```json
{
  "titulo": "Cien años de soledad",
  "isbn": "978-3-16-148410-0",
  "autor": "Gabriel García Márquez",
  "editorial": "Editorial Sudamericana",
  "sinopsis": "La historia de la familia Buendía a lo largo de siete generaciones en el pueblo ficticio de Macondo.",
  "añoPublicacion": 1967,
  "genero": ["Realismo mágico", "Drama", "Ficción"],
  "idioma": "español",
  "palabrasClave": ["familia", "memoria", "soledad", "América Latina"],
  "portada": "https://ejemplo.com/portadas/cien-anos.jpg",
  "formatos": [
    {
      "tipo": "fisico",
      "precio": 19.99,
      "stock": 50,
      "disponible": true,
      "paginas": 417,
      "peso": 450
    },
    {
      "tipo": "ebook",
      "precio": 9.99,
      "disponible": true,
      "tamaño": 5.2
    },
    {
      "tipo": "audiolibro",
      "precio": 14.99,
      "disponible": true,
      "duracion": 840
    }
  ]
}
```

---

## 📚 Listar todos los libros

### GET `/libros`

Sin filtros:
```
GET /libros
```

Con paginación:
```
GET /libros?page=1&limit=10
```

Con filtros:
```
GET /libros?autor=García&genero=Realismo mágico&idioma=español&añoMin=1960&añoMax=2000
```

---

## 🔍 Buscar libros

### GET `/libros/buscar?q=termino`

```
GET /libros/buscar?q=García Márquez
GET /libros/buscar?q=soledad
GET /libros/buscar?q=realismo mágico
```

---

## 📖 Obtener un libro por ID

### GET `/libros/:id`

```
GET /libros/550e8400-e29b-41d4-a716-446655440000
```

---

## ✏️ Actualizar un libro

### PATCH `/libros/:id`

```json
{
  "titulo": "Cien años de soledad (Edición Conmemorativa)",
  "sinopsis": "Nueva sinopsis actualizada...",
  "genero": ["Realismo mágico", "Drama", "Ficción", "Clásicos"]
}
```

---

## 🗑️ Eliminar un libro

### DELETE `/libros/:id`

```
DELETE /libros/550e8400-e29b-41d4-a716-446655440000
```

---

## 📝 Ejemplos adicionales de libros

### Pedro Páramo - Juan Rulfo

```json
{
  "titulo": "Pedro Páramo",
  "isbn": "978-0-8021-5006-3",
  "autor": "Juan Rulfo",
  "editorial": "Fondo de Cultura Económica",
  "sinopsis": "Una de las obras maestras de la literatura mexicana que narra la búsqueda de Pedro Páramo.",
  "añoPublicacion": 1955,
  "genero": ["Realismo mágico", "Novela"],
  "idioma": "español",
  "palabrasClave": ["muerte", "México", "fantasmas", "tradición"],
  "portada": "https://ejemplo.com/portadas/pedro-paramo.jpg",
  "formatos": [
    {
      "tipo": "fisico",
      "precio": 15.99,
      "stock": 30,
      "disponible": true,
      "paginas": 124,
      "peso": 250
    },
    {
      "tipo": "ebook",
      "precio": 7.99,
      "disponible": true,
      "tamaño": 2.1
    }
  ]
}
```

### 1984 - George Orwell

```json
{
  "titulo": "1984",
  "isbn": "978-0-452-28423-4",
  "autor": "George Orwell",
  "editorial": "Secker & Warburg",
  "sinopsis": "Una novela distópica sobre un futuro totalitario donde el Gran Hermano todo lo ve.",
  "añoPublicacion": 1949,
  "genero": ["Ciencia ficción", "Distopía", "Política"],
  "idioma": "inglés",
  "palabrasClave": ["totalitarismo", "vigilancia", "libertad", "control"],
  "portada": "https://ejemplo.com/portadas/1984.jpg",
  "formatos": [
    {
      "tipo": "fisico",
      "precio": 12.99,
      "stock": 100,
      "disponible": true,
      "paginas": 328,
      "peso": 400
    },
    {
      "tipo": "ebook",
      "precio": 5.99,
      "disponible": true,
      "tamaño": 3.8
    },
    {
      "tipo": "audiolibro",
      "precio": 11.99,
      "disponible": true,
      "duracion": 660
    }
  ]
}
```

---

## 🧪 Respuestas esperadas

### Éxito (201 Created)
```json
{
  "message": "Libro creado exitosamente",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "titulo": "Cien años de soledad",
    "isbn": "978-3-16-148410-0",
    "autor": "Gabriel García Márquez",
    "genero": ["Realismo mágico", "Drama", "Ficción"],
    "formatos": [
      {
        "id": "...",
        "tipo": "fisico",
        "precio": 19.99,
        "stock": 50
      }
    ]
  }
}
```

### Error (409 Conflict)
```json
{
  "statusCode": 409,
  "message": "El ISBN ya está registrado",
  "error": "Conflict"
}
```

### Error (404 Not Found)
```json
{
  "statusCode": 404,
  "message": "Libro con ID xxx no encontrado",
  "error": "Not Found"
}
```
