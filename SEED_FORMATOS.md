# Seed de Formatos Iniciales

## Formatos por defecto

Antes de crear libros, necesitas crear los 3 tipos de formato estándar:

### 1. Formato Físico
```bash
POST http://localhost:3000/formatos

{
  "nombre": "fisico",
  "descripcion": "Libro físico impreso en papel",
  "activo": true
}
```

### 2. Formato eBook
```bash
POST http://localhost:3000/formatos

{
  "nombre": "ebook",
  "descripcion": "Libro en formato electrónico compatible con lectores digitales",
  "activo": true
}
```

### 3. Formato Audiolibro
```bash
POST http://localhost:3000/formatos

{
  "nombre": "audiolibro",
  "descripcion": "Libro narrado en formato de audio",
  "activo": true
}
```

## Query Cypher para crear todos de una vez

```cypher
CREATE (f1:TipoFormato {
  id: randomUUID(),
  nombre: 'fisico',
  descripcion: 'Libro físico impreso en papel',
  activo: true,
  fechaCreacion: datetime()
})
CREATE (f2:TipoFormato {
  id: randomUUID(),
  nombre: 'ebook',
  descripcion: 'Libro en formato electrónico compatible con lectores digitales',
  activo: true,
  fechaCreacion: datetime()
})
CREATE (f3:TipoFormato {
  id: randomUUID(),
  nombre: 'audiolibro',
  descripcion: 'Libro narrado en formato de audio',
  activo: true,
  fechaCreacion: datetime()
})
RETURN f1, f2, f3
```

## Verificar formatos creados

```bash
GET http://localhost:3000/formatos
```

---

**Nota:** El sistema creará automáticamente los formatos si no existen al crear un libro, pero es recomendable crearlos manualmente primero para tener descripciones personalizadas.
