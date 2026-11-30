import { IsString } from 'class-validator';

export class SolicitarAjusteDto {
  @IsString()
  comentario!: string;
}
