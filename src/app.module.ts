import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Neo4jModule } from './neo4j/neo4j.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { LibrosModule } from './libros/libros.module';
import { GenerosModule } from './generos/generos.module';
import { FormatosModule } from './formatos/formatos.module';
import { AuthModule } from './auth/auth.module';
import { ComprasModule } from './compras/compras.module';
import { ValoracionesModule } from './valoraciones/valoraciones.module';
import { RecomendacionesModule } from './recomendaciones/recomendaciones.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    Neo4jModule,
    UsuariosModule,
    LibrosModule,
    GenerosModule,
    FormatosModule,
    AuthModule,
    ComprasModule,
    ValoracionesModule,
    RecomendacionesModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
