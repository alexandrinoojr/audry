import { z } from 'zod';

/** Nome e foto do perfil lidos do JWT; cada um só existe quando passou na regra. */
export type ProfileClaims = {
  readonly fullName?: string;
  readonly avatarUrl?: string;
};

// Mesmo limite de profiles.full_name (varchar(120)).
export const FULL_NAME_MAX_LENGTH = 120;
// Única origem de foto aceita: a do Google (UI-SPEC, conta no celular; CSP img-src).
const AVATAR_HOST = 'lh3.googleusercontent.com';

// Leitura tolerante: metadado estranho não derruba o login, só é ignorado.
const UserMetadataSchema = z.object({
  full_name: z.string().optional(),
  name: z.string().optional(),
  avatar_url: z.string().optional(),
  picture: z.string().optional(),
});

/**
 * Extrai nome e foto do `user_metadata` do access token já verificado. Nome: `full_name` ou
 * `name`, sem espaços nas pontas, cortado em 120. Foto: só `https://lh3.googleusercontent.com/...`.
 * Exemplo: readProfileClaims({ full_name: 'Ana', avatar_url: 'https://lh3.googleusercontent.com/a/x' })
 */
export function readProfileClaims(userMetadata: unknown): ProfileClaims {
  const parsed = UserMetadataSchema.safeParse(userMetadata ?? {});
  if (!parsed.success) return {};
  const fullName = normalizeFullName(parsed.data.full_name ?? parsed.data.name);
  const avatarUrl = acceptAvatarUrl(parsed.data.avatar_url ?? parsed.data.picture);
  return {
    ...(fullName === null ? {} : { fullName }),
    ...(avatarUrl === null ? {} : { avatarUrl }),
  };
}

function normalizeFullName(raw: string | undefined): string | null {
  const trimmed = raw?.trim().slice(0, FULL_NAME_MAX_LENGTH).trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** URL da foto só se for https no host do Google; o resto vira null. */
export function acceptAvatarUrl(raw: string | undefined): string | null {
  if (raw === undefined || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  return url.protocol === 'https:' && url.hostname === AVATAR_HOST ? url.href : null;
}
