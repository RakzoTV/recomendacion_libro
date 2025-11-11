import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Neo4jService } from './neo4j.service';
import { Neo4jController } from './neo4j.controller';
import neo4jConfig from './neo4j.config';

@Global()
@Module({
  imports: [
    ConfigModule.forFeature(neo4jConfig),
  ],
  controllers: [Neo4jController],
  providers: [Neo4jService],
  exports: [Neo4jService],
})
export class Neo4jModule {}
