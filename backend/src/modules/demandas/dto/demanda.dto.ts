import { Prioridade, TipoServico } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateDemandaDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  clienteId?: number;

  @IsEnum(TipoServico)
  tipoServico!: TipoServico;

  @IsString()
  @MaxLength(150)
  titulo!: string;

  @IsString()
  descricao!: string;

  @IsEnum(Prioridade)
  prioridade!: Prioridade;

  @IsDateString()
  dataDesejada!: string;
}

export class AceitarDemandaDto {
  @IsInt()
  projetoId!: number;

  @IsDateString()
  prazoFinal!: string;

  @IsOptional()
  @IsString()
  justificativaPrazo?: string;
}

export class RecusarDemandaDto {
  @IsString()
  motivoRecusa!: string;
}

export class AguardarClienteDto {
  @IsString()
  informacoesFaltantes!: string;
}

export class CreateTarefaDemandaDto {
  @IsString()
  @MaxLength(150)
  titulo!: string;

  @IsString()
  descricao!: string;

  @IsInt()
  responsavelId!: number;

  @IsDateString()
  prazo!: string;

  @IsNumber()
  @IsPositive()
  estimativaHoras!: number;
}
