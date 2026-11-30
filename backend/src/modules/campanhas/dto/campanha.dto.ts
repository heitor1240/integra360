import { Objetivo, Plataforma, StatusCampanha } from '@prisma/client';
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

export class CreateCampanhaDto {
  @IsString()
  @MaxLength(100)
  nome!: string;

  @IsInt()
  projetoId!: number;

  @IsEnum(Plataforma)
  plataforma!: Plataforma;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  idExterno?: string;

  @IsEnum(Objetivo)
  objetivo!: Objetivo;

  @IsNumber()
  @IsPositive()
  orcamentoPrevisto!: number;

  @IsDateString()
  dataInicio!: string;

  @IsOptional()
  @IsDateString()
  dataTermino?: string;
}

export class UpdateCampanhaDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nome?: string;

  @IsOptional()
  @IsEnum(Plataforma)
  plataforma?: Plataforma;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  idExterno?: string;

  @IsOptional()
  @IsEnum(Objetivo)
  objetivo?: Objetivo;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  orcamentoPrevisto?: number;

  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @IsOptional()
  @IsDateString()
  dataTermino?: string;

  @IsOptional()
  @IsEnum(StatusCampanha)
  status?: StatusCampanha;
}
