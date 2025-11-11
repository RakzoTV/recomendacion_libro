# Módulo de Subida de Imágenes (Portadas de Libros)

## 📋 Descripción
Este módulo permite subir imágenes de portadas para los libros del catálogo. Las imágenes se almacenan en el servidor y se sirven como archivos estáticos.

## 🔧 Configuración

### Dependencias
```bash
npm install multer @types/multer
```

### Estructura de Carpetas
```
uploads/
  └── covers/          # Portadas de libros
      └── .gitkeep     # Mantiene la carpeta en Git
```

### Configuración de Multer
- **Ubicación**: `src/libros/multer.config.ts`
- **Formatos permitidos**: JPG, JPEG, PNG, GIF, WEBP
- **Tamaño máximo**: 5MB
- **Nombres de archivo**: UUID + extensión original

## 📡 Endpoints

### Subir Portada de Libro
**POST** `/libros/:id/portada`

Sube una imagen para la portada de un libro específico.

#### Headers
```
Content-Type: multipart/form-data
```

#### Parámetros de Ruta
- `id` (string, UUID): ID del libro

#### Body (Form-Data)
- `file` (file): Archivo de imagen (JPG, PNG, GIF, WEBP - máx 5MB)

#### Respuesta Exitosa (200)
```json
{
  "message": "Portada actualizada exitosamente",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "portada": "/uploads/covers/a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg"
  }
}
```

#### Errores
- **404**: Libro no encontrado
- **400**: Archivo inválido o muy grande

## 🖼️ Acceso a las Imágenes

Las imágenes subidas se sirven como archivos estáticos:

```
GET http://localhost:3000/uploads/covers/[filename]
```

Ejemplo:
```
http://localhost:3000/uploads/covers/a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg
```

## 🔐 Seguridad

### Validaciones Implementadas
1. **Tipo de archivo**: Solo se permiten imágenes (validación por MIME type)
2. **Tamaño de archivo**: Máximo 5MB
3. **Nombres únicos**: Se usan UUIDs para evitar colisiones
4. **Libro existente**: Se valida que el libro exista antes de subir

### Recomendaciones
- Las portadas se almacenan en el sistema de archivos local
- Para producción, considerar usar servicios de almacenamiento en la nube (AWS S3, Azure Blob Storage, etc.)
- Implementar limpieza de archivos huérfanos (portadas de libros eliminados)

## 📝 Uso con cURL

```bash
# Subir portada
curl -X POST http://localhost:3000/libros/[LIBRO_ID]/portada \
  -F "file=@/ruta/a/portada.jpg"
```

## 📝 Uso con JavaScript/Fetch

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch(`http://localhost:3000/libros/${libroId}/portada`, {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log('Portada URL:', result.data.portada);
```

## 🏗️ Arquitectura

### Flujo de Subida
1. Cliente envía archivo multipart/form-data
2. Multer intercepta y valida el archivo
3. Se guarda en `uploads/covers/` con nombre UUID
4. Se actualiza el campo `portada` del libro en Neo4j
5. Se retorna la URL relativa de la imagen

### Almacenamiento en Neo4j
El campo `portada` del nodo `Libro` almacena la ruta relativa:
```
portada: "/uploads/covers/uuid.jpg"
```

## 📦 Archivos Relacionados

- `src/libros/multer.config.ts` - Configuración de Multer
- `src/libros/libros.controller.ts` - Endpoint de upload
- `src/libros/libros.service.ts` - Método `updatePortada()`
- `src/main.ts` - Configuración de archivos estáticos
- `uploads/covers/` - Almacenamiento de imágenes

## 🔄 Mejoras Futuras

1. **Procesamiento de imágenes**:
   - Redimensionar automáticamente
   - Generar thumbnails
   - Optimizar para web (compresión)

2. **Almacenamiento en la nube**:
   - Integración con AWS S3
   - Azure Blob Storage
   - Google Cloud Storage

3. **Limpieza automática**:
   - Eliminar portadas al borrar libros
   - Limpiar archivos huérfanos periódicamente

4. **CDN**:
   - Servir imágenes desde CDN para mejor performance
   - Caché de imágenes

5. **Validaciones adicionales**:
   - Detección de contenido inapropiado
   - Verificación de dimensiones mínimas
   - Análisis de calidad de imagen
