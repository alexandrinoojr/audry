import { Button } from '../../components/ui/Button';
import { messages } from '../../lib/messages';
import { ErrorScreen } from './ErrorScreen';

/**
 * "Voltar ao início" (`primary`): navegação de página inteira para `/`, que também recomeça um app
 * que quebrou. Exemplo: <ErrorScreen title={...} action={<BackHomeButton />} />
 */
export function BackHomeButton() {
  return <Button href="/">{messages.global.backHome}</Button>;
}

/**
 * 404 (UI-SPEC G): rota desconhecida E loja de outra pessoa mostram a MESMA tela "Não achamos essa
 * página.", que nunca revela se o id existe (CONTA-12, T-01-48).
 * Exemplo: { path: '*', element: <NotFoundPage /> }
 */
export function NotFoundPage() {
  return <ErrorScreen title={messages.global.notFound} action={<BackHomeButton />} />;
}
