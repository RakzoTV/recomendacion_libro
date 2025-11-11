# Módulo de Recomendaciones

## 📋 Descripción
Sistema de recomendación de libros basado en contenido que utiliza dos algoritmos principales:
- **Similitud del Coseno**: Para datos numéricos (ratings, año de publicación)
- **Índice de Jaccard**: Para datos categóricos (géneros)

**NOTA**: Este sistema NO utiliza palabras clave, solo géneros, valoraciones, compras previas, año y rating.

## 🧮 Algoritmos Implementados

### 1. Índice de Jaccard (Similitud de Conjuntos)
Mide la similitud entre dos conjuntos de géneros.

**Fórmula:**
```
Jaccard(A, B) = |A ∩ B| / |A ∪ B|
```

**Ejemplo:**
```javascript
Géneros Usuario: ["Fantasía", "Aventura", "Juvenil"]
Géneros Libro: ["Fantasía", "Magia", "Juvenil"]

Intersección: {"Fantasía", "Juvenil"} = 2
Unión: {"Fantasía", "Aventura", "Juvenil", "Magia"} = 4

Jaccard = 2/4 = 0.5 (50% similitud)
```

**Peso en el sistema:** 70%

### 2. Similitud del Coseno (Vectores Numéricos)
Mide el ángulo entre dos vectores en un espacio multidimensional.

**Fórmula:**
```
Coseno(A, B) = (A · B) / (||A|| × ||B||)
```

**Vectores utilizados:**
- **Rating normalizado**: valoración promedio del libro (0-5 → 0-1)
- **Año normalizado**: año de publicación (últimos 50 años → 0-1)

**Ejemplo:**
```javascript
Vector Usuario: [rating: 0.8, año: 0.6]  // Prefiere libros modernos con buen rating
Vector Libro: [rating: 0.9, año: 0.7]    // Libro reciente bien valorado

Producto punto = (0.8 × 0.9) + (0.6 × 0.7) = 0.72 + 0.42 = 1.14
||A|| = √(0.8² + 0.6²) = √(0.64 + 0.36) = 1.0
||B|| = √(0.9² + 0.7²) = √(0.81 + 0.49) = 1.14

Coseno = 1.14 / (1.0 × 1.14) = 1.0 (100% similitud)
```

**Peso en el sistema:** 30%

### 3. Similitud Total Combinada
```
Similitud Total = (Jaccard × 0.7) + (Coseno × 0.3)
```

## 📡 Endpoints

### 1. Recomendaciones Personalizadas
**GET** `/recomendaciones/personalizadas`

Genera recomendaciones basadas en el historial del usuario autenticado.

#### Headers
```
Authorization: Bearer [JWT_TOKEN]
```

#### Query Parameters
- `limit` (opcional): Número de recomendaciones (default: 10)

#### Respuesta Exitosa (200)
```json
{
  "message": "Recomendaciones generadas exitosamente",
  "data": [
    {
      "id": "libro-uuid",
      "titulo": "El Hobbit",
      "autor": "J.R.R. Tolkien",
      "generos": ["Fantasía", "Aventura"],
      "valoracionPromedio": 4.8,
      "añoPublicacion": 1937,
      "similitud": 0.85,
      "razon": "Géneros en común: Fantasía, Aventura | Excelente rating (4.8)"
    }
  ],
  "metadata": {
    "algoritmos": [
      "Jaccard (géneros)",
      "Similitud del Coseno (ratings, año)"
    ],
    "basadoEn": {
      "librosComprados": 5,
      "generosPreferidos": ["Fantasía", "Ciencia Ficción", "Aventura"]
    }
  }
}
```

#### Caso Sin Historial
Si el usuario no tiene compras previas, retorna los libros más populares:
```json
{
  "message": "No tienes historial de compras. Aquí están los libros más populares",
  "data": [...],
  "metadata": {
    "tipo": "populares",
    "basadoEn": "Rating promedio y número de valoraciones"
  }
}
```

---

### 2. Libros Similares a Uno Específico
**GET** `/recomendaciones/libro/:id`

Encuentra libros similares a uno dado (sin autenticación requerida).

#### Parámetros de Ruta
- `id` (string, UUID): ID del libro base

#### Query Parameters
- `limit` (opcional): Número de recomendaciones (default: 5)

#### Respuesta Exitosa (200)
```json
{
  "message": "Libros similares a \"Harry Potter y la Piedra Filosofal\"",
  "data": [
    {
      "id": "libro-uuid",
      "titulo": "Percy Jackson y el Ladrón del Rayo",
      "generos": ["Fantasía", "Aventura", "Juvenil"],
      "similitud": 0.75,
      "razon": "Géneros en común: Fantasía, Aventura, Juvenil"
    }
  ],
  "libroBase": {
    "id": "base-uuid",
    "titulo": "Harry Potter y la Piedra Filosofal",
    "generos": ["Fantasía", "Aventura", "Juvenil"]
  }
}
```

---

### 3. Libros Más Populares
**GET** `/recomendaciones/populares`

Retorna los libros mejor valorados (sin autenticación requerida).

#### Query Parameters
- `limit` (opcional): Número de libros (default: 10)

#### Respuesta Exitosa (200)
```json
{
  "message": "No tienes historial de compras. Aquí están los libros más populares",
  "data": [
    {
      "id": "libro-uuid",
      "titulo": "Cien Años de Soledad",
      "autor": "Gabriel García Márquez",
      "valoracionPromedio": 4.9,
      "numeroValoraciones": 1523,
      "generos": ["Realismo Mágico", "Ficción"]
    }
  ],
  "metadata": {
    "tipo": "populares",
    "basadoEn": "Rating promedio y número de valoraciones"
  }
}
```

---

## 🔧 Funcionamiento Interno

### Flujo de Recomendaciones Personalizadas

```mermaid
graph TD
    A[Usuario solicita recomendaciones] --> B[Obtener perfil del usuario]
    B --> C{¿Tiene historial?}
    C -->|No| D[Retornar libros populares]
    C -->|Sí| E[Obtener libros candidatos]
    E --> F[Calcular similitud para cada candidato]
    F --> G[Combinar Jaccard + Coseno]
    G --> H[Ordenar por similitud DESC]
    H --> I[Retornar top N recomendaciones]
```

### Perfil del Usuario
El sistema construye un perfil basándose en:

1. **Libros Comprados**: Historial de compras del usuario
2. **Valoraciones**: Puntuaciones que ha dado a los libros
3. **Géneros Preferidos**: Géneros más frecuentes en sus compras
4. **Rating Promedio**: Promedio de las puntuaciones que otorga

### Libros Candidatos
Se consideran candidatos todos los libros que:
- Están activos (`activo = true`)
- **NO** han sido comprados por el usuario
- Límite de 100 libros por performance

### Cálculo de Similitud

#### Para cada libro candidato:

1. **Similitud Jaccard (70% peso)**
   ```typescript
   jaccard = intersección_géneros / unión_géneros
   ```

2. **Similitud Coseno (30% peso)**
   ```typescript
   // Normalizar atributos
   rating_usuario_norm = rating_promedio_usuario / 5
   año_usuario_norm = (año_promedio - (actual - 50)) / 50
   
   rating_libro_norm = rating_libro / 5
   año_libro_norm = (año_libro - (actual - 50)) / 50
   
   // Vectores
   V_usuario = [rating_usuario_norm, año_usuario_norm]
   V_libro = [rating_libro_norm, año_libro_norm]
   
   // Coseno
   coseno = dot(V_usuario, V_libro) / (||V_usuario|| × ||V_libro||)
   ```

3. **Similitud Total**
   ```typescript
   similitud_total = (jaccard × 0.7) + (coseno × 0.3)
   ```

---

## 🎯 Razones de Recomendación

El sistema genera explicaciones automáticas:

| Condición | Razón |
|-----------|-------|
| Géneros en común | "Géneros en común: Fantasía, Aventura" |
| Rating ≥ 4.0 | "Excelente rating (4.8)" |
| Sin razón específica | "Basado en tus preferencias" |

---

## 📊 Pesos y Configuración

### Distribución de Pesos
```typescript
const PESO_JACCARD = 0.7;   // 70% - Géneros
const PESO_COSENO = 0.3;    // 30% - Ratings + Año
```

### Límites
```typescript
const MAX_CANDIDATOS = 100;        // Libros a evaluar
const DEFAULT_RECOMENDACIONES = 10; // Recomendaciones por defecto
const DEFAULT_SIMILARES = 5;        // Libros similares por defecto
```

### Normalización
```typescript
// Ratings: 0-5 → 0-1
rating_normalizado = rating / 5

// Años: últimos 50 años → 0-1
año_normalizado = (año - (actual - 50)) / 50
```

---

## 🧪 Ejemplos de Uso

### Con cURL

```bash
# 1. Recomendaciones personalizadas (requiere token)
curl -X GET http://localhost:3000/recomendaciones/personalizadas?limit=10 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 2. Libros similares (sin token)
curl -X GET http://localhost:3000/recomendaciones/libro/[LIBRO_ID]?limit=5

# 3. Libros populares (sin token)
curl -X GET http://localhost:3000/recomendaciones/populares?limit=10
```

### Con JavaScript/Fetch

```javascript
// 1. Recomendaciones personalizadas
const token = localStorage.getItem('jwt_token');
const response = await fetch('http://localhost:3000/recomendaciones/personalizadas?limit=10', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
const recomendaciones = await response.json();

// 2. Libros similares
const similares = await fetch(`http://localhost:3000/recomendaciones/libro/${libroId}?limit=5`)
  .then(r => r.json());

// 3. Libros populares
const populares = await fetch('http://localhost:3000/recomendaciones/populares?limit=10')
  .then(r => r.json());
```

---

## 🔐 Seguridad

- ✅ Endpoint `/personalizadas` requiere JWT (solo usuarios autenticados)
- ✅ Endpoints `/libro/:id` y `/populares` son públicos
- ✅ Validación de existencia de usuario y libro
- ✅ Límite de candidatos para evitar sobrecarga

---

## 📈 Mejoras Futuras

1. **Filtro colaborativo**:
   - Agregar recomendaciones basadas en usuarios similares
   - "Usuarios que compraron esto también compraron..."

2. **Más atributos**:
   - Autor (usuarios que leen al mismo autor)
   - Editorial
   - Idioma

3. **Machine Learning**:
   - Ajuste dinámico de pesos según efectividad
   - Aprendizaje de preferencias del usuario

4. **Personalización de pesos**:
   - Permitir al usuario ajustar importancia de géneros vs ratings

5. **Caché**:
   - Cachear recomendaciones por usuario
   - Regenerar solo cuando hay nuevas compras/valoraciones

6. **Diversidad**:
   - Evitar recomendar solo libros muy similares
   - Incluir "descubrimiento" de nuevos géneros

7. **Tiempo real**:
   - Actualizar recomendaciones inmediatamente después de compra/valoración

---

## 📝 Notas Técnicas

- **Sin palabras clave**: Este sistema NO utiliza el campo `palabrasClave` de los libros
- **Géneros normalizados**: Usa la tabla de géneros normalizada
- **Performance**: Limita a 100 candidatos para mantener respuesta rápida
- **Fallback**: Si no hay historial, muestra libros populares
- **Neo4j optimizado**: Usa `cypherRead()` para consultas de solo lectura
