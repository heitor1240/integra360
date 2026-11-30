import { StatusContrato, TipoServico } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class CreateContratoDto {
  @Type(() => Number)
  @IsInt()
  clienteId!: number;

  @Transform(({ value }) => (typeof value === 'string' ? JSON.parse(value) : value))
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(TipoServico, { each: true })
  servicosContratados!: TipoServico[];

  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  valorMensal!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  horasMensais?: number;

  @IsDateString()
  dataInicio!: string;

  @IsDateString()
  dataTermino!: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  renovacaoAutomatica?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  diasAvisoRenovacao?: number;
}

export class UpdateContratoDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? JSON.parse(value) : value))
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(TipoServico, { each: true })
  servicosContratados?: TipoServico[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  valorMensal?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  horasMensais?: number;

  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @IsOptional()
  @IsDateString()
  dataTermino?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  renovacaoAutomatica?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  diasAvisoRenovacao?: number;

  @IsOptional()
  @IsEnum(StatusContrato)
  status?: StatusContrato;
}

export class CancelarContratoDto {
  @IsOptional()
  @IsString()
  motivo?: string;
}
