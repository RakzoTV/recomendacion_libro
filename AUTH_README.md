# 🔐 Módulo de Autenticación

Sistema de autenticación JWT para el sistema de recomendación de libros.

## 📋 Características

- ✅ Registro de usuarios con validación
- ✅ Login con JWT
- ✅ Protección de rutas con Guards
- ✅ Tokens que expiran en 24 horas
- ✅ Hash seguro de contraseñas con bcrypt
- ✅ Validación de usuario activo

## 🚀 Endpoints

### 1. Registro (`POST /auth/register`)

Crea un nuevo usuario en el sistema.

**Body:**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "email": "juan.perez@ejemplo.com",
  "password": "Password123!",
  "telefono": "+52 123 456 7890"
}
```

**Respuesta exitosa (201):**
```json
{
  "message": "Usuario registrado exitosamente",
  "data": {
    "usuario": {
      "id": "uuid-generado",
      "nombre": "Juan Pérez",
      "email": "juan.perez@ejemplo.com",
      "telefono": "+52 123 456 7890"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Errores:**
- `409 Conflict`: El correo ya está registrado
- `400 Bad Request`: Datos inválidos

---

### 2. Login (`POST /auth/login`)

Autentica un usuario existente.

**Body:**
```json
{
  "email": "juan.perez@ejemplo.com",
  "password": "Password123!"
}
```

**Respuesta exitosa (200):**
```json
{
  "message": "Login exitoso",
  "data": {
    "usuario": {
      "id": "uuid-del-usuario",
      "nombre": "Juan Pérez",
      "email": "juan.perez@ejemplo.com",
      "telefono": "+52 123 456 7890"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Errores:**
- `401 Unauthorized`: Credenciales inválidas
- `401 Unauthorized`: Usuario inactivo

---

### 3. Perfil (`GET /auth/profile`) 🔒

Obtiene el perfil del usuario autenticado. **Requiere token JWT**.

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Respuesta exitosa (200):**
```json
{
  "message": "Perfil obtenido exitosamente",
  "data": {
    "id": "uuid-del-usuario",
    "nombre": "Juan Pérez",
    "email": "juan.perez@ejemplo.com",
    "telefono": "+52 123 456 7890",
    "fechaRegistro": "2025-11-11T10:30:00.000Z",
    "activo": true
  }
}
```

**Errores:**
- `401 Unauthorized`: Token inválido o expirado
- `401 Unauthorized`: Usuario no encontrado

---

## 🛡️ Cómo usar en otros módulos

### 1. Proteger un endpoint completo

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('mi-recurso')
export class MiRecursoController {
  
  @Get()
  @UseGuards(JwtAuthGuard)  // 🔒 Requiere autenticación
  async getMiRecurso() {
    return { message: 'Solo usuarios autenticados pueden ver esto' };
  }
}
```

### 2. Obtener el usuario autenticado

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, GetUser } from '../auth';

@Controller('compras')
export class ComprasController {
  
  @Get('mis-compras')
  @UseGuards(JwtAuthGuard)
  async getMisCompras(@GetUser() user) {
    // user contiene: { id, email, nombre }
    console.log(`Usuario autenticado: ${user.nombre}`);
    
    // Usar user.id para consultas
    return this.comprasService.findByUsuarioId(user.id);
  }
}
```

### 3. Documentar con Swagger

```typescript
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('compras')
export class ComprasController {
  
  @Get('mis-compras')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()  // 📚 Documenta que requiere token
  @ApiOperation({ summary: 'Obtener mis compras' })
  async getMisCompras(@GetUser() user) {
    return this.comprasService.findByUsuarioId(user.id);
  }
}
```

---

## 🔑 Payload del JWT

El token JWT contiene:

```typescript
{
  sub: "uuid-del-usuario",  // ID del usuario
  email: "juan@ejemplo.com",
  nombre: "Juan Pérez",
  iat: 1699704000,           // Timestamp de creación
  exp: 1699790400            // Timestamp de expiración (24h)
}
```

---

## 🧪 Pruebas en Scalar/Postman

### Paso 1: Registrarse o hacer login
```bash
POST http://localhost:3000/auth/login
Content-Type: application/json

{
  "email": "test@ejemplo.com",
  "password": "Password123!"
}
```

### Paso 2: Copiar el `accessToken` de la respuesta

### Paso 3: Usar el token en rutas protegidas
```bash
GET http://localhost:3000/auth/profile
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

En **Scalar** (`http://localhost:3000/docs`):
1. Haz click en el botón "Authorize" 🔓
2. Pega tu token (sin "Bearer ")
3. Haz click en "Authorize"
4. Ahora puedes probar endpoints protegidos

---

## ⚙️ Configuración

Variables de entorno en `.env`:

```env
JWT_SECRET=tu-secreto-super-seguro-cambialo-en-produccion
JWT_EXPIRATION=24h
```

**⚠️ IMPORTANTE:** 
- Cambia `JWT_SECRET` en producción
- Usa una clave segura de al menos 32 caracteres
- Nunca commites el archivo `.env` a Git

---

## 🔒 Seguridad

- ✅ Contraseñas hasheadas con bcrypt (10 rounds)
- ✅ Tokens firmados con HS256
- ✅ Validación de usuario activo en cada request
- ✅ Tokens con expiración de 24 horas
- ✅ Validación de entrada con class-validator
- ✅ Email único por usuario

---

## 📚 Próximos pasos

Ahora puedes:
1. Proteger endpoints de compras, carrito y valoraciones
2. Crear el módulo de compras con relación COMPRO
3. Implementar el carrito de compras
4. Crear el sistema de valoraciones
5. Implementar las recomendaciones basadas en usuario
