import { Module } from '@nestjs/common';
import { LibrosService } from './libros.service';
import { LibrosController } from './libros.controller';
import { GenerosModule } from '../generos/generos.module';
import { FormatosModule } from '../formatos/formatos.module';

@Module({
  imports: [GenerosModule, FormatosModule],
  controllers: [LibrosController],
  providers: [LibrosService],
  exports: [LibrosService], // Exportar para usar en otros módulos
})
export class LibrosModule {}
