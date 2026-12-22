import type { AccountCoordinator } from './coordinator/do.ts';
import type { StripeReader } from './connectors/stripe-payments.ts';
import type { PrepaidReader } from './connectors/prepaid.ts';
import type { ConversionReader } from './connectors/google-conversions.ts';

export interface Env {
  DB: D1Database;
  HUB_DB?: D1Database;            // the Hub's database, read-only (Google Ads rows from the Hub's script)
  ARCHIVE: R2Bucket;
  ASSETS: Fetcher;
  COORDINATOR: DurableObjectNamespace<AccountCoordinator>;
  STRIPE?: StripeReader;          // the wine club Worker's StripeRead entrypoint: card payments, read-only, no personal data
  PULSO?: PrepaidReader;          // Pulso's PrepagosRead entrypoint: prepaid income per visit day, as Pulso counts it
  PULSO_CONV?: ConversionReader;  // Pulso's ConversionesGoogle entrypoint: reservations and visits to upload, hashed
  DAILY_REVIEW: Workflow;
  WEEKLY_REVIEW: Workflow;
  ENVIRONMENT: 'dev' | 'demo' | 'staging' | 'production';
  DATA_KIND: 'demo' | 'real';
  ADS_PROVIDER: 'mock' | 'google_ads_api' | 'google_ads_script';
  ANTHROPIC_MODEL: string;
  WINERY_TZ: string;
  OPENTABLE_RID?: string;           // OpenTable restaurant id (public, same as canario's RID)
  // secrets (optional where noted)
  HUB_SECRET?: string;              // required outside dev
  HUB_SESSION_SECRET?: { get(): Promise<string> }; // Secrets Store binding; fills HUB_SECRET (src/api/hub-secret.ts)
  DEV_USER_EMAIL?: string;          // dev only
  ANTHROPIC_API_KEY?: string | { get(): Promise<string> }; // shared key from the account Secrets Store (or a plain secret); optional
  FEED_TOKEN_PEPPER?: string;       // required to create/verify feed tokens
  TOKEN_ENCRYPTION_KEY_V1?: string;
  PARROT_API_KEY?: string;          // Parrot POS external API private key (Bearer); read-only use
  KLAVIYO_API_KEY?: string;         // Klaviyo private key, read-only (events:read, metrics:read, custom-objects:read): OpenTable reservations; profiles:read only for the KlaviyoGuests entrypoint
  RESEND_API_KEY?: string;          // weekly summary email (optional; same provider as spark/)
  REPORT_EMAIL_TO?: string;         // comma-separated recipients of the weekly summary (secret: keeps addresses out of the repo)
  GA4_SA_KEY?: string;              // service account JSON key, Viewer on the GA4 property (read-only) // required before storing OAuth refresh tokens
}

export type Role = 'admin' | 'editor' | 'viewer';
export interface User { email: string; name: string; role: Role }
