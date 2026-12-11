import { Logo } from '../../../components/ui/Logo';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { SignOutButton } from '../../auth/components/SignOutButton';
import { useMe } from '../../session/hooks/use-me';

/**
 * Tela Início (`/`) em estado vazio (D-18): o nome da loja como eyebrow e "Falta só trazer seus
 * números". O cabeçalho com "Sair da conta" fica aqui até a casca do app (01-14).
 * Exemplo: { index: true, element: <HomePage /> }
 */
export function HomePage() {
  useDocumentTitle(messages.home.documentTitle);
  const me = useMe();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex items-start justify-between gap-4">
        <Logo />
        <SignOutButton />
      </header>
      <main className="flex flex-col gap-2">
        <p className="text-label font-bold text-text-muted">{me.data?.store?.name}</p>
        <h1 className="text-heading font-bold">{messages.home.title}</h1>
        <p className="max-w-prose">{messages.home.body}</p>
      </main>
    </div>
  );
}
