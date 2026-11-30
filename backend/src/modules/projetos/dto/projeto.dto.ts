import { StatusProjeto, TipoServico } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProjetoDto {
  @IsString()
  @MaxLength(100)
  nome!: string;

  @IsInt()
  clienteId!: number;

  @IsEnum(TipoServico)
  tipoServico!: TipoServico;

  @IsOptional()
  @IsString()
  descricao?: string;

  @IsDateString()
  dataInicio!: string;

  @IsDateString()
  dataPrevistaTermino!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  orcamento?: number;

  @IsInt()
  responsavelId!: number;
}

export class UpdateProjetoDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nome?: string;

  @IsOptional()
  @IsInt()
  clienteId?: number;

  @IsOptional()
  @IsEnum(TipoServico)
  tipoServico?: TipoServico;

  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @IsOptional()
  @IsDateString()
  dataPrevistaTermino?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  orcamento?: number;

  @IsOptional()
  @IsInt()
  responsavelId?: number;

  @IsOptional()
  @IsEnum(StatusProjeto)
  status?: StatusProjeto;
}
