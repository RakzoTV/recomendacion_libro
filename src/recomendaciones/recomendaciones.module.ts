import { Module } from '@nestjs/common';
import { RecomendacionesService } from './recomendaciones.service';
import { RecomendacionesController } from './recomendaciones.controller';
import { Neo4jModule } from '../neo4j/neo4j.module';
import { UsuariosModule } from '../usuarios/usuarios.module';

@Module({
  imports: [Neo4jModule, UsuariosModule],
  controllers: [RecomendacionesController],
  providers: [RecomendacionesService],
  exports: [RecomendacionesService],
})
export class RecomendacionesModule {}
