import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { MetricaDiariaExterna } from './google-ads.client';

@Injectable()
export class MetaAdsClient {
  async obterMetricas(
    idExterno: string,
    inicio: Date,
    fim: Date,
  ): Promise<MetricaDiariaExterna[]> {
    const accessToken = process.env.META_ADS_ACCESS_TOKEN;
    if (!accessToken) {
      throw new BadRequestException(
        'Token da Meta Ads API não configurado (META_ADS_ACCESS_TOKEN).',
      );
    }

    const params = new URLSearchParams({
      access_token: accessToken,
      fields: 'date_start,impressions,clicks,spend,actions,action_values',
      time_increment: '1',
      time_range: JSON.stringify({
        since: inicio.toISOString().slice(0, 10),
        until: fim.toISOString().slice(0, 10),
      }),
    });

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(idExterno)}/insights?${params.toString()}`,
    );

    if (res.status === 404 || res.status === 400) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: { code?: number } };
      if (errBody.error?.code === 100) {
        throw new Error('CAMPANHA_NAO_ENCONTRADA');
      }
    }
    if (!res.ok) {
      throw new ServiceUnavailableException(`Meta Ads API indisponível (${res.status}).`);
    }

    const json = (await res.json()) as {
      data?: {
        date_start: string;
        impressions?: string;
        clicks?: string;
        spend?: string;
        actions?: { action_type: string; value: string }[];
        action_values?: { action_type: string; value: string }[];
      }[];
    };

    const conversionTypes = new Set([
      'purchase',
      'lead',
      'offsite_conversion.fb_pixel_purchase',
      'offsite_conversion.fb_pixel_lead',
    ]);

    return (json.data ?? []).map((row) => {
      const conversoes = (row.actions ?? [])
        .filter((a) => conversionTypes.has(a.action_type))
        .reduce((sum, a) => sum + Number(a.value ?? 0), 0);

      const receita = (row.action_values ?? [])
        .filter((a) => conversionTypes.has(a.action_type))
        .reduce((sum, a) => sum + Number(a.value ?? 0), 0);

      return {
        data: new Date(row.date_start + 'T00:00:00Z'),
        impressoes: Number(row.impressions ?? 0),
        cliques: Number(row.clicks ?? 0),
        conversoes: Math.round(conversoes),
        investimento: Number(Number(row.spend ?? 0).toFixed(2)),
        receita: Number(receita.toFixed(2)),
      };
    });
  }
}
