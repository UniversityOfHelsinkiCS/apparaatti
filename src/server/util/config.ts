export const DATABASE_URL = process.env.DATABASE_URL || ''
export const inProduction = Boolean(process.env.IN_PRODUCTION)
export const inDevelopment = process.env.NODE_ENV === 'development'
export const inStaging = process.env.STAGING === 'true'
export const IN_E2E = process.env.IN_E2E === 'true'
export const TEST_CURRENT_DATE = process.env.TEST_CURRENT_DATE || null

export const SESSION_SECRET = process.env.SESSION_SECRET || '1234'

export const HOST_APP_PORT = process.env.HOST_APP_PORT || null
export const HOST_API_PORT = process.env.HOST_API_PORT || null
export const HOST_DB_PORT = process.env.HOST_DB_PORT || null

export const OIDC_ISSUER = inProduction
  ? 'https://login.helsinki.fi/.well-known/openid-configuration'
  : 'https://login-test.it.helsinki.fi/.well-known/openid-configuration'

export const OIDC_CLIENT_ID = process.env.OIDC_CLIENT_ID || '1234'

export const OIDC_CLIENT_SECRET = process.env.OIDC_CLIENT_SECRET || ''

export const OIDC_REDIRECT_URI = process.env.OIDC_REDIRECT_URI || ''

export const REDIS_HOST = process.env.REDIS_HOST || 'redis'

//used by updater
export const API_TOKEN = process.env.API_TOKEN || 'dontuse1234'
export const UPDATER_CRON_ENABLED = process.env.UPDATER_CRON_ENABLED || false

export const IMPORTER_URL = process.env.IMPORTER_URL || 'localhost:3003/importer'

export const LOKI_HOST = process.env.LOKI_HOST || 'http://loki-svc.toska-lokki.svc.cluster.local:3100'

export const GIT_SHA = process.env.GIT_SHA || 'unknown'
export const IMAGE_SHA = process.env.IMAGE_SHA || GIT_SHA
export const RELEASE_VERSION = process.env.RELEASE_VERSION || undefined
export const PACKAGE_VERSION = process.env.APP_VERSION || process.env.npm_package_version

export const UPDATER_RUN_URL = process.env.UPDATER_RUN_URL || 'http://apparaatti-updater:8001/api/updater/run'

if (inProduction && UPDATER_CRON_ENABLED) {
  if (!process.env.API_TOKEN) throw new Error('API_TOKEN must be set in production')
  if (!process.env.IMPORTER_URL) throw new Error('IMPORTER_URL must be set in production')
}

if (inProduction && !UPDATER_CRON_ENABLED) {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET must be set in production')
  if (!process.env.OIDC_CLIENT_SECRET) throw new Error('OIDC_CLIENT_SECRET must be set in production')
  if (!process.env.OIDC_REDIRECT_URI) throw new Error('OIDC_REDIRECT_URI must be set in production')
}
