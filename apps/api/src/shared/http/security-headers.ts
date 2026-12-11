import type { MiddlewareHandler } from 'hono';
import { secureHeaders } from 'hono/secure-headers';

// Headers da skill seguranca §3.3 para respostas da API (FUND-05). A API só devolve JSON,
// então a CSP é a mais fechada possível. Mesma origem: nunca enviar header de CORS.
const apiSecureHeaders = secureHeaders({
  strictTransportSecurity: 'max-age=31536000; includeSubDomains',
  xFrameOptions: 'DENY',
  xContentTypeOptions: 'nosniff',
  referrerPolicy: 'strict-origin-when-cross-origin',
  crossOriginOpenerPolicy: 'same-origin',
  crossOriginResourcePolicy: 'same-origin',
  contentSecurityPolicy: {
    defaultSrc: ["'none'"],
    frameAncestors: ["'none'"],
  },
  permissionsPolicy: {
    camera: [],
    microphone: [],
    geolocation: [],
    payment: [],
    usb: [],
  },
});

/** Aplica os headers de segurança e `Cache-Control: no-store` em toda resposta de /api/*. */
export const applyApiSecurityHeaders: MiddlewareHandler = async (c, next) => {
  await apiSecureHeaders(c, async () => {
    await next();
  });
  // Depois do next(): vale para 200, 404 e erro, que o Hono já resolveu em c.res.
  c.res.headers.set('Cache-Control', 'no-store');
};
