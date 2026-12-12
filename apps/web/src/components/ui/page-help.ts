import { useMatches } from 'react-router';

/** Ajuda da tela: o assunto lido pelo leitor de tela e o link do artigo do manual. */
export interface PageHelp {
  readonly topic: string;
  readonly href: string;
}

/** `handle` das rotas da casca do app. Exemplo: { path: 'minha-loja', handle: { help } } */
export interface AppRouteHandle {
  readonly help: PageHelp;
}

function isAppRouteHandle(handle: unknown): handle is AppRouteHandle {
  return typeof handle === 'object' && handle !== null && 'help' in handle;
}

/**
 * Ajuda da rota aberta (a mais funda que declarar `handle.help`), ou null. A TopBar mostra o "?"
 * no celular e o cabeçalho da página a partir de 768px, sem repetir o mapa em cada tela.
 * Exemplo: const help = usePageHelp(); help === null ? null : <HelpLink {...help} />
 */
export function usePageHelp(): PageHelp | null {
  const handles = useMatches().map((match) => match.handle);
  const last = handles.filter(isAppRouteHandle).at(-1);
  return last?.help ?? null;
}
