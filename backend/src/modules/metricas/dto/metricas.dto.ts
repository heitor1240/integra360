import { ArrayMinSize, IsArray, IsDateString, IsInt } from 'class-validator';

export class ImportarMetricasDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  idsClientes!: number[];

  @IsDateString()
  inicio!: string;

  @IsDateString()
  fim!: string;
}
