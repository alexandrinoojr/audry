import { describe, expect, it } from 'vitest';
import { type AuthGateway, AuthGatewayError } from '../src/modules/auth/application/auth-gateway';
import {
  classifyGotrueFailure,
  createGotrueRestGateway,
} from '../src/modules/auth/infra/gotrue-rest-gateway';
import { FakeFetch } from './fakes/fake-fetch';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const AUTH_URL = `${SUPABASE_URL}/auth/v1`;
const PUBLISHABLE_KEY = 'sb_publishable_test_key';
const SESSION_BODY = { access_token: 'at', refresh_token: 'rt', expires_in: 900, user: {} };

function buildGateway(fakeFetch: FakeFetch): AuthGateway {
  return createGotrueRestGateway({
    supabaseUrl: SUPABASE_URL,
    publishableKey: PUBLISHABLE_KEY,
    fetchImpl: fakeFetch.fetch,
  });
}

async function failureOf(task: Promise<unknown>): Promise<AuthGatewayError> {
  const error: unknown = await task.then(
    () => null,
    (failure: unknown) => failure,
  );
  if (!(error instanceof AuthGatewayError)) throw new Error('expected AuthGatewayError');
  return error;
}

describe('createGotrueRestGateway', () => {
  it('envia o código com apikey, create_user e sem Authorization', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/otp`, 200, {});
    await buildGateway(fakeFetch).sendEmailCode('dono@exemplo.com');
    const request = fakeFetch.requests[0];

    expect(request?.method).toBe('POST');
    expect(request?.headers.get('apikey')).toBe(PUBLISHABLE_KEY);
    expect(request?.headers.has('authorization')).toBe(false);
    expect(JSON.parse(request?.body ?? '')).toEqual({
      email: 'dono@exemplo.com',
      create_user: true,
    });
  });

  it('confirma o código por email+token e devolve o par de tokens', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/verify`, 200, SESSION_BODY);
    const tokens = await buildGateway(fakeFetch).verifyEmailCode('dono@exemplo.com', '123456');

    expect(tokens).toEqual({ accessToken: 'at', refreshToken: 'rt', expiresInSeconds: 900 });
    expect(JSON.parse(fakeFetch.requests[0]?.body ?? '')).toEqual({
      email: 'dono@exemplo.com',
      token: '123456',
      type: 'email',
    });
  });

  it('código vencido (403 otp_expired) vira invalid_code', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/verify`, 403, { code: 403, error_code: 'otp_expired' });
    const error = await failureOf(buildGateway(fakeFetch).verifyEmailCode('a@b.co', '000000'));

    expect(error.kind).toBe('invalid_code');
    expect(error.upstreamCode).toBe('otp_expired');
  });

  it('link vencido vira invalid_link', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/verify`, 403, { error_code: 'otp_expired' });
    const error = await failureOf(buildGateway(fakeFetch).verifyTokenHash('x'.repeat(56)));

    expect(error.kind).toBe('invalid_link');
  });

  it('refresh usa grant_type=refresh_token e mapeia refresh_token_already_used para refresh_reused', async () => {
    const fakeFetch = new FakeFetch();
    const url = `${AUTH_URL}/token?grant_type=refresh_token`;
    fakeFetch.replyJson(url, 400, { error_code: 'refresh_token_already_used' });
    const error = await failureOf(buildGateway(fakeFetch).refresh('rt-old'));

    expect(error.kind).toBe('refresh_reused');
    expect(JSON.parse(fakeFetch.requests[0]?.body ?? '')).toEqual({ refresh_token: 'rt-old' });
  });

  it('refresh de sessão encerrada (refresh_token_not_found) vira session_not_found', async () => {
    const fakeFetch = new FakeFetch();
    const url = `${AUTH_URL}/token?grant_type=refresh_token`;
    fakeFetch.replyJson(url, 400, { error_code: 'refresh_token_not_found' });

    expect((await failureOf(buildGateway(fakeFetch).refresh('rt'))).kind).toBe('session_not_found');
  });

  it('logout usa scope=local com Bearer do access token', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyEmpty(`${AUTH_URL}/logout?scope=local`, 204);
    await buildGateway(fakeFetch).logout('at-owner');
    const request = fakeFetch.requests[0];

    expect(request?.url).toBe(`${AUTH_URL}/logout?scope=local`);
    expect(request?.headers.get('authorization')).toBe('Bearer at-owner');
    expect(request?.headers.get('apikey')).toBe(PUBLISHABLE_KEY);
  });

  it('PKCE troca auth_code e code_verifier', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/token?grant_type=pkce`, 200, SESSION_BODY);
    await buildGateway(fakeFetch).exchangePkceCode('code-1', 'verifier-1');

    expect(JSON.parse(fakeFetch.requests[0]?.body ?? '')).toEqual({
      auth_code: 'code-1',
      code_verifier: 'verifier-1',
    });
  });

  it('falha de rede ou timeout vira upstream_unavailable sem vazar detalhe', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.failWith(`${AUTH_URL}/otp`, new DOMException('timed out', 'TimeoutError'));
    const error = await failureOf(buildGateway(fakeFetch).sendEmailCode('dono@exemplo.com'));

    expect(error.kind).toBe('upstream_unavailable');
    expect(error.message).not.toContain('dono@exemplo.com');
  });

  it('resposta 200 sem tokens vira upstream_unavailable (corpo validado)', async () => {
    const fakeFetch = new FakeFetch();
    fakeFetch.replyJson(`${AUTH_URL}/verify`, 200, { access_token: 'at' });
    const error = await failureOf(buildGateway(fakeFetch).verifyEmailCode('a@b.co', '123456'));

    expect(error.kind).toBe('upstream_unavailable');
    expect(error.upstreamCode).toBe('malformed_session');
  });
});

describe('classifyGotrueFailure', () => {
  it.each([
    { status: 429, code: 'http_429', expected: 'rate_limited' },
    { status: 400, code: 'over_email_send_rate_limit', expected: 'rate_limited' },
    { status: 400, code: 'refresh_token_already_used', expected: 'refresh_reused' },
    { status: 502, code: 'http_502', expected: 'upstream_unavailable' },
    { status: 403, code: 'otp_expired', expected: 'invalid_code' },
  ] as const)('$status $code → $expected', ({ status, code, expected }) => {
    expect(classifyGotrueFailure(status, code, 'invalid_code')).toBe(expected);
  });
});
