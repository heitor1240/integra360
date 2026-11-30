import { Segmento, StatusCliente } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateClienteDto {
  @IsString()
  @MaxLength(150)
  razaoSocial!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nomeFantasia?: string;

  @IsString()
  cnpj!: string;

  @IsEnum(Segmento)
  segmento!: Segmento;

  @IsEmail({}, { message: 'E-mail do contato inválido.' })
  @MaxLength(120)
  emailContato!: string;

  @IsString()
  @MaxLength(100)
  nomeContato!: string;

  @IsString()
  @Matches(/^\d{10,11}$/, { message: 'Telefone deve conter 10 ou 11 dígitos numéricos com DDD.' })
  telefone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  endereco?: string;

  @IsString()
  @MaxLength(60)
  planoContratado!: string;

  @IsInt()
  gerenteResponsavelId!: number;
}

export class UpdateClienteDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  razaoSocial?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nomeFantasia?: string;

  @IsOptional()
  @IsEnum(Segmento)
  segmento?: Segmento;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  emailContato?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  nomeContato?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10,11}$/)
  telefone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  endereco?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  planoContratado?: string;

  @IsOptional()
  @IsInt()
  gerenteResponsavelId?: number;

  @IsOptional()
  @IsEnum(StatusCliente)
  status?: StatusCliente;
}
