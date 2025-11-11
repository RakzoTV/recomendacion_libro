import { Module } from '@nestjs/common';
import { FormatosService } from './formatos.service';
import { FormatosController } from './formatos.controller';
import { Neo4jModule } from '../neo4j/neo4j.module';

@Module({
  imports: [Neo4jModule],
  controllers: [FormatosController],
  providers: [FormatosService],
  exports: [FormatosService],
})
export class FormatosModule {}
