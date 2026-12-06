import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CONTENT_SECURITY_POLICY,
  PERMISSIONS_POLICY,
  securityHeaders,
  sentryIngestOrigin,
} from '../securityHeaders';

const originalEnv = { ...process.env };

const createResponse = () => {
  const headers = new Map<string, string>();
  const response = {
    setHeader: vi.fn((name: string, value: string) => {
      headers.set(name, value);
    }),
    removeHeader: vi.fn((name: string) => {
      headers.delete(name);
    }),
  } as unknown as Response;

  return { headers, response };
};

const runMiddleware = (request: Partial<Request>) => {
  const { headers, response } = createResponse();
  const next = vi.fn() as NextFunction;

  securityHeaders(request as Request, response, next);

  return { headers, next, response };
};

describe('securityHeaders', () => {
  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('sets browser hardening headers on every response', () => {
    process.env.NODE_ENV = 'development';
    process.env.SERVER_BASE_URL = 'http://localhost:4000';
    const { headers, next, response } = runMiddleware({
      secure: false,
      headers: {},
    });

    expect(headers.get('Content-Security-Policy')).toBe(CONTENT_SECURITY_POLICY);
    expect(headers.get('Permissions-Policy')).toBe(PERMISSIONS_POLICY);
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('X-XSS-Protection')).toBe('0');
    expect(headers.get('X-Download-Options')).toBe('noopen');
    expect(headers.get('X-Permitted-Cross-Domain-Policies')).toBe('none');
    expect(headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    expect(headers.get('Origin-Agent-Cluster')).toBe('?1');
    expect(headers.get('X-DNS-Prefetch-Control')).toBe('off');
    expect(headers.has('Strict-Transport-Security')).toBe(false);
    expect(response.removeHeader).toHaveBeenCalledWith('X-Powered-By');
    expect(next).toHaveBeenCalledOnce();
  });

  it('keeps CSP script execution restricted to self', () => {
    const scriptDirective = CONTENT_SECURITY_POLICY.split('; ').find((directive) =>
      directive.startsWith('script-src '),
    );

    expect(scriptDirective).toBe("script-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("base-uri 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(scriptDirective).not.toContain("'unsafe-eval'");
  });

  it.each([
    ['production', 'https://yalelabs.io'],
    ['development', 'http://localhost:4000'],
  ])('allows no Google Analytics or Google tag origin in the %s CSP', (nodeEnv, serverBaseUrl) => {
    process.env.NODE_ENV = nodeEnv;
    process.env.SERVER_BASE_URL = serverBaseUrl;
    const { headers } = runMiddleware({ secure: false, headers: {} });
    const csp = headers.get('Content-Security-Policy') || '';

    expect(csp).not.toMatch(
      /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/,
    );
  });

  it('keeps form submissions restricted to self and Yale CAS', () => {
    const formDirective = CONTENT_SECURITY_POLICY.split('; ').find((directive) =>
      directive.startsWith('form-action '),
    );

    expect(formDirective).toBe(
      "form-action 'self' https://secure.its.yale.edu https://secure.its.yale.edu/cas",
    );
    expect(formDirective).not.toContain('accounts.google.com');
  });

  it('omits local development connect origins from production CSP', () => {
    process.env.NODE_ENV = 'production';
    const { headers } = runMiddleware({
      secure: false,
      headers: {},
    });
    const csp = headers.get('Content-Security-Policy') || '';
    const connectDirective = csp
      .split('; ')
      .find((directive) => directive.startsWith('connect-src '));

    expect(connectDirective).toBe(
      "connect-src 'self' https://yalelabs.io https://www.yalelabs.io https://yalelabs.onrender.com https://ylabs-gr4v.onrender.com",
    );
    expect(csp).not.toContain('http://localhost:4000');
    expect(connectDirective).not.toMatch(/\shttps:(?:\s|$)/);
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('allows the configured client Sentry ingest host in production connect-src', () => {
    process.env.NODE_ENV = 'production';
    process.env.VITE_SENTRY_DSN = 'https://publickey@o123.ingest.us.sentry.io/456';
    const { headers } = runMiddleware({ secure: false, headers: {} });
    const connectDirective = (headers.get('Content-Security-Policy') || '')
      .split('; ')
      .find((directive) => directive.startsWith('connect-src '));

    expect(connectDirective?.split(' ')).toContain('https://o123.ingest.us.sentry.io');
    expect(connectDirective).not.toContain('publickey');
    expect(connectDirective).not.toContain('/456');
  });

  it('adds no Sentry origin without a client DSN', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.VITE_SENTRY_DSN;
    const { headers } = runMiddleware({ secure: false, headers: {} });

    expect(headers.get('Content-Security-Policy')).not.toContain('sentry.io');
  });

  it.each([
    ['a non-Sentry host', 'https://publickey@collector.example.test/1'],
    ['a look-alike host', 'https://publickey@o123.ingest.us.sentry.io.example.test/1'],
    ['plain http', 'http://publickey@o123.ingest.us.sentry.io/1'],
    ['an explicit port', 'https://publickey@o123.ingest.us.sentry.io:8443/1'],
    ['a malformed value', 'not a url'],
  ])('refuses %s as a connect-src origin', (_label, dsn) => {
    expect(sentryIngestOrigin(dsn)).toBeUndefined();
  });

  it('emits only the parsed origin when the DSN carries trailing directive text', () => {
    expect(
      sentryIngestOrigin(
        "https://publickey@o123.ingest.us.sentry.io/1; script-src 'unsafe-inline'",
      ),
    ).toBe('https://o123.ingest.us.sentry.io');
  });

  const POSTHOG_ENV = {
    MONGODBURL: 'mongodb+srv://cluster.example.test/Prod',
    MEILISEARCH_INDEX_PREFIX: 'prod',
    VITE_POSTHOG_KEY: 'phc_syntheticTestKey0000000000000000000000',
    VITE_POSTHOG_HOST: 'https://us.i.posthog.com',
  };

  const productionDirectives = () =>
    (runMiddleware({ secure: false, headers: {} }).headers.get('Content-Security-Policy') || '')
      .split('; ')
      .reduce<Record<string, string>>((byName, directive) => {
        byName[directive.split(' ')[0]] = directive;
        return byName;
      }, {});

  it('adds exactly the PostHog US ingest and assets origins to production connect-src and nothing to script-src', () => {
    process.env.NODE_ENV = 'production';
    process.env.SERVER_BASE_URL = 'https://yalelabs.io';
    delete process.env.SCRAPER_ENV;
    delete process.env.VITE_SENTRY_DSN;
    Object.assign(process.env, POSTHOG_ENV);
    const directives = productionDirectives();

    expect(directives['connect-src']).toBe(
      "connect-src 'self' https://yalelabs.io https://www.yalelabs.io https://yalelabs.onrender.com https://ylabs-gr4v.onrender.com https://us.i.posthog.com https://us-assets.i.posthog.com",
    );
    expect(directives['script-src']).toBe("script-src 'self'");
    expect(directives['img-src']).not.toContain('posthog');
    expect(Object.values(directives).join('; ')).not.toMatch(
      /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/,
    );
  });

  it.each([
    ['in Beta', { SCRAPER_ENV: 'beta' }],
    ['on the Beta database', { MONGODBURL: 'mongodb+srv://cluster.example.test/Beta' }],
    ['on the Beta search index', { MEILISEARCH_INDEX_PREFIX: 'beta' }],
    ['without a project key', { VITE_POSTHOG_KEY: '' }],
    ['for a non-US host', { VITE_POSTHOG_HOST: 'https://eu.i.posthog.com' }],
    ['for a look-alike host', { VITE_POSTHOG_HOST: 'https://us.i.posthog.com.example.test' }],
    ['for a host with a port', { VITE_POSTHOG_HOST: 'https://us.i.posthog.com:8443' }],
    ['for a host with a path', { VITE_POSTHOG_HOST: 'https://us.i.posthog.com/e' }],
  ])('adds no PostHog origin %s', (_label, overrides) => {
    process.env.NODE_ENV = 'production';
    process.env.SERVER_BASE_URL = 'https://yalelabs.io';
    delete process.env.SCRAPER_ENV;
    Object.assign(process.env, POSTHOG_ENV, overrides);

    expect(Object.values(productionDirectives()).join('; ')).not.toContain('posthog');
  });

  it('adds no PostHog origin to the local development CSP even with a project key', () => {
    process.env.NODE_ENV = 'development';
    process.env.SERVER_BASE_URL = 'http://localhost:4000';
    Object.assign(process.env, POSTHOG_ENV);
    const { headers } = runMiddleware({ secure: false, headers: {} });

    expect(headers.get('Content-Security-Policy')).not.toContain('posthog');
  });

  it('limits production image sources to self, local data/blob URLs, and trusted image origins', () => {
    process.env.NODE_ENV = 'production';
    const { headers } = runMiddleware({
      secure: false,
      headers: {},
    });
    const csp = headers.get('Content-Security-Policy') || '';
    const imageDirective = csp.split('; ').find((directive) => directive.startsWith('img-src '));

    expect(imageDirective).toBe(
      "img-src 'self' data: blob: https://yale.edu https://*.yale.edu https://ysm-res.cloudinary.com https://yalies.io https://*.yalies.io https://storage.googleapis.com/yalemoji-avatars/",
    );
    expect(imageDirective).not.toMatch(/\shttps:(?:\s|$)/);
  });

  it('omits local development connect origins from remote development-labelled CSP', () => {
    process.env.NODE_ENV = 'development';
    process.env.SERVER_BASE_URL = 'https://yalelabs.io';
    const { headers } = runMiddleware({
      secure: false,
      headers: {},
    });
    const csp = headers.get('Content-Security-Policy') || '';
    const connectDirective = csp
      .split('; ')
      .find((directive) => directive.startsWith('connect-src '));

    expect(connectDirective).not.toContain('http://localhost:4000');
    expect(connectDirective).not.toMatch(/\shttps:(?:\s|$)/);
    expect(csp).not.toContain('http://localhost:4000');
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('keeps localhost API access only for true local development CSP', () => {
    process.env.NODE_ENV = 'development';
    process.env.SERVER_BASE_URL = 'http://localhost:4000';
    const { headers } = runMiddleware({
      secure: false,
      headers: {},
    });
    const csp = headers.get('Content-Security-Policy') || '';
    const connectDirective = csp
      .split('; ')
      .find((directive) => directive.startsWith('connect-src '));

    expect(connectDirective).toContain('http://localhost:4000');
    expect(connectDirective).not.toMatch(/\shttps:(?:\s|$)/);
    expect(csp).not.toContain('upgrade-insecure-requests');
  });

  it('sets HSTS for direct HTTPS, proxied HTTPS, and deployed runtimes', () => {
    const directHttps = runMiddleware({ secure: true, headers: {} });
    expect(directHttps.headers.get('Strict-Transport-Security')).toBe(
      'max-age=31536000; includeSubDomains',
    );

    const proxiedHttps = runMiddleware({
      secure: false,
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(proxiedHttps.headers.get('Strict-Transport-Security')).toBe(
      'max-age=31536000; includeSubDomains',
    );

    process.env.NODE_ENV = 'production';
    process.env.SERVER_BASE_URL = 'https://yalelabs.io';
    const deployedHttpShaped = runMiddleware({
      secure: false,
      headers: {},
    });
    expect(deployedHttpShaped.headers.get('Strict-Transport-Security')).toBe(
      'max-age=31536000; includeSubDomains',
    );
  });
});
