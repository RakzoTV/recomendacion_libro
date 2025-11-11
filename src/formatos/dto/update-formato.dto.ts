import { PartialType } from '@nestjs/swagger';
import { CreateFormatoDto } from './create-formato.dto';

export class UpdateFormatoDto extends PartialType(CreateFormatoDto) {}
