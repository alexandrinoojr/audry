/**
 * Erros de aplicação com código estável e status HTTP. A `message` é interna (vai para depuração,
 * traz o valor recebido e o formato esperado) e NUNCA sai no corpo HTTP: só `code` e `fields`.
 * Exemplo: throw new NotFoundError(`store ${storeId} não encontrada; esperado id de loja do usuário`)
 */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, internalMessage: string) {
    super(internalMessage);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
  }
}

export class NotFoundError extends AppError {
  constructor(internalMessage: string) {
    super('NOT_FOUND', 404, internalMessage);
  }
}

/** 422 com mensagens públicas por campo (o front mostra ao lado do campo). */
export class ValidationError extends AppError {
  readonly fields: Readonly<Record<string, string>>;

  constructor(fields: Readonly<Record<string, string>>, internalMessage: string) {
    super('VALIDATION_FAILED', 422, internalMessage);
    this.fields = fields;
  }
}

/**
 * 422 de regra de negócio com código próprio e sem campo (ex.: CAMPAIGN_LIMIT_REACHED); o app
 * mostra a frase do código. Exemplo: throw new UnprocessableError('CAMPAIGN_NOT_STARTED', msg)
 */
export class UnprocessableError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 422, internalMessage);
  }
}

export class UnauthorizedError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 401, internalMessage);
  }
}

/** 403; o código padrão é FORBIDDEN, e os guardas de Origin/CSRF passam o seu (ORIGIN_NOT_ALLOWED...). */
export class ForbiddenError extends AppError {
  constructor(internalMessage: string, code = 'FORBIDDEN') {
    super(code, 403, internalMessage);
  }
}

/** 400 para requisição malformada ou credencial de uso único recusada (ex.: CODE_INVALID). */
export class BadRequestError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 400, internalMessage);
  }
}

/** 415: mutação sem `Content-Type: application/json`. */
export class UnsupportedMediaTypeError extends AppError {
  constructor(internalMessage: string) {
    super('UNSUPPORTED_MEDIA_TYPE', 415, internalMessage);
  }
}

/** 503: dependência externa (ex.: Supabase Auth) fora do ar ou lenta demais. */
export class ServiceUnavailableError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 503, internalMessage);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 409, internalMessage);
  }
}

/** 429; o handler devolve `Retry-After` com `retryAfterSeconds`. */
export class RateLimitedError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number, internalMessage: string) {
    super('RATE_LIMITED', 429, internalMessage);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
