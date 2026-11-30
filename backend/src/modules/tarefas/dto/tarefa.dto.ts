import { IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class AnexarEntregaDto {
  @IsString()
  descricao!: string;
}

export class RegistrarHorasDto {
  @IsNumber()
  @IsPositive()
  horas!: number;

  @IsOptional()
  @IsString()
  descricao?: string;
}
