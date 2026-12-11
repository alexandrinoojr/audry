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

export class UnauthorizedError extends AppError {
  constructor(code: string, internalMessage: string) {
    super(code, 401, internalMessage);
  }
}

export class ForbiddenError extends AppError {
  constructor(internalMessage: string) {
    super('FORBIDDEN', 403, internalMessage);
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
