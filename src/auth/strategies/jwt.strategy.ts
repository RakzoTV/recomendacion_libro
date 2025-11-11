import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Neo4jService } from '../../neo4j/neo4j.service';

export interface JwtPayload {
  sub: string; // Usuario ID
  email: string;
  nombre: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly neo4jService: Neo4jService,
    private readonly configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'your-secret-key-change-this-in-production',
    });
  }

  async validate(payload: JwtPayload) {
    // Verificar que el usuario aún existe y está activo
    const usuario = await this.neo4jService.usuarios.find(payload.sub);

    if (!usuario) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (!usuario.get('activo')) {
      throw new UnauthorizedException('Usuario inactivo');
    }

    // Retornar datos del usuario que estarán disponibles en req.user
    return {
      id: usuario.get('id'),
      email: usuario.get('email'),
      nombre: usuario.get('nombre'),
    };
  }
}
