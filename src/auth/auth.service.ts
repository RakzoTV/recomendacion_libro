import { Injectable, UnauthorizedException, ConflictException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Neo4jService } from '../neo4j/neo4j.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from './strategies/jwt.strategy';
import { GetUser } from './decorators/get-user.decorator';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly neo4jService: Neo4jService,
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Registro de nuevo usuario
   */
  async register(registerDto: RegisterDto) {
    try {
      // Verificar si el email ya existe
      const existingUser = await this.neo4jService.usuarios.first('email', registerDto.email);
      
      if (existingUser) {
        throw new ConflictException('El correo electrónico ya está registrado');
      }

      // Crear el usuario usando el servicio de usuarios
      const newUser = await this.usuariosService.create({
        nombre: registerDto.nombre,
        apellido: registerDto.apellido,
        email: registerDto.email,
        password: registerDto.password,
        telefono: registerDto.telefono,
      });

      // Generar token JWT
      const payload: JwtPayload = {
        sub: newUser.data.id,
        email: newUser.data.email,
        nombre: newUser.data.nombre,
      };

      const accessToken = this.jwtService.sign(payload);


      return {
        message: 'Usuario registrado exitosamente',
        data: {
          usuario: {
            id: newUser.data.id,
            nombre: newUser.data.nombre,
            email: newUser.data.email,
            telefono: newUser.data.telefono,
          },
          accessToken,
        },
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error al registrar usuario: ${error.message}`);
      throw new Error('Error al registrar el usuario');
    }
  }

  /**
   * Login de usuario existente
   */
  async login(loginDto: LoginDto) {
    try {
      // Buscar usuario por email
      const usuario = await this.neo4jService.usuarios.first('email', loginDto.email);

      if (!usuario) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      // Verificar que el usuario esté activo
      if (!usuario.get('activo')) {
        throw new UnauthorizedException('Usuario inactivo');
      }

      // Verificar contraseña
      const passwordMatch = await bcrypt.compare(loginDto.password, usuario.get('password'));

      if (!passwordMatch) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      // Generar token JWT
      const payload: JwtPayload = {
        sub: usuario.get('id'),
        email: usuario.get('email'),
        nombre: usuario.get('nombre'),
      };

      const accessToken = this.jwtService.sign(payload);


      return {
        message: 'Login exitoso',
        data: {
          usuario: {
            id: usuario.get('id'),
            nombre: usuario.get('nombre'),
            email: usuario.get('email'),
            telefono: usuario.get('telefono'),
          },
          accessToken,
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(`Error al autenticar usuario: ${error.message}`);
      throw new UnauthorizedException('Error al autenticar');
    }
  }

  /**
   * Validar token y obtener perfil de usuario
   */
  async getProfile(userId: string) {
    try {
      const usuario = await this.neo4jService.usuarios.find(userId);

      if (!usuario) {
        throw new UnauthorizedException('Usuario no encontrado');
      }

      const usuarioJson: any = await usuario.toJson();

      return {
        message: 'Perfil obtenido exitosamente',
        data: {
          id: usuarioJson.id,
          nombre: usuarioJson.nombre,
          email: usuarioJson.email,
          telefono: usuarioJson.telefono,
          fechaRegistro: usuarioJson.fechaRegistro,
          activo: usuarioJson.activo,
        },
      };
    } catch (error) {
      this.logger.error(`Error al obtener perfil: ${error.message}`);
      throw new UnauthorizedException('Error al obtener el perfil');
    }
  }
}
