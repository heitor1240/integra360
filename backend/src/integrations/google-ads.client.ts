import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface MetricaDiariaExterna {
  data: Date;
  impressoes: number;
  cliques: number;
  conversoes: number;
  investimento: number;
  receita: number;
}

@Injectable()
export class GoogleAdsClient {
  private async obterAccessToken(): Promise<string> {
    const clientId = process.env.GOOGLE_ADS_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;

    if (!clientId || !clientSecret || !refreshToken) {
      throw new BadRequestException(
        'Credenciais OAuth2 do Google Ads não configuradas (GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_REFRESH_TOKEN).',
      );
    }

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!res.ok) {
      throw new ServiceUnavailableException('Falha ao renovar token OAuth2 do Google Ads.');
    }

    const json = (await res.json()) as { access_token?: string };
    if (!json.access_token) {
      throw new ServiceUnavailableException('Token de acesso não retornado pelo Google Ads.');
    }
    return json.access_token;
  }

  async obterMetricas(
    idExterno: string,
    inicio: Date,
    fim: Date,
  ): Promise<MetricaDiariaExterna[]> {
    const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
    const customerId = process.env.GOOGLE_ADS_CUSTOMER_ID?.replace(/\D/g, '');

    if (!developerToken || !customerId) {
      throw new BadRequestException(
        'Credenciais do Google Ads não configuradas (GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CUSTOMER_ID).',
      );
    }

    const accessToken = await this.obterAccessToken();
    const inicioIso = inicio.toISOString().slice(0, 10);
    const fimIso = fim.toISOString().slice(0, 10);

    const gaql = `
      SELECT
        segments.date,
        metrics.impressions,
        metrics.clicks,
        metrics.conversions,
        metrics.cost_micros,
        metrics.conversions_value
      FROM campaign
      WHERE campaign.id = ${idExterno.replace(/\D/g, '')}
        AND segments.date BETWEEN '${inicioIso}' AND '${fimIso}'
      ORDER BY segments.date ASC
    `;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      'developer-token': developerToken,
      'Content-Type': 'application/json',
    };
    if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
      headers['login-customer-id'] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/\D/g, '');
    }

    const res = await fetch(
      `https://googleads.googleapis.com/v18/customers/${customerId}/googleAds:searchStream`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: gaql }),
      },
    );

    if (res.status === 404) {
      throw new Error('CAMPANHA_NAO_ENCONTRADA');
    }
    if (!res.ok) {
      throw new ServiceUnavailableException(
        `Google Ads API indisponível (${res.status}).`,
      );
    }

    const chunks = (await res.json()) as {
      results?: {
        segments?: { date?: string };
        metrics?: {
          impressions?: string;
          clicks?: string;
          conversions?: number;
          costMicros?: string;
          conversionsValue?: number;
        };
      }[];
    }[];

    const out: MetricaDiariaExterna[] = [];
    for (const chunk of chunks) {
      for (const row of chunk.results ?? []) {
        const dateStr = row.segments?.date;
        if (!dateStr) continue;
        out.push({
          data: new Date(dateStr + 'T00:00:00Z'),
          impressoes: Number(row.metrics?.impressions ?? 0),
          cliques: Number(row.metrics?.clicks ?? 0),
          conversoes: Math.round(Number(row.metrics?.conversions ?? 0)),
          investimento: Number((Number(row.metrics?.costMicros ?? 0) / 1_000_000).toFixed(2)),
          receita: Number(Number(row.metrics?.conversionsValue ?? 0).toFixed(2)),
        });
      }
    }
    return out;
  }
}
