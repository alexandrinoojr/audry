import type { ReactNode } from 'react';
import { useIsInsideAppShell } from '../../components/ui/app-shell-context';
import { Logo } from '../../components/ui/Logo';
import { useDocumentTitle } from '../../lib/use-document-title';
import { useFocusOnMount } from '../../lib/use-focus-on-mount';

export interface ErrorScreenProps {
  /** Frase do UI-SPEC (estados globais), que vira o `h1` e o `<title>`. */
  readonly title: string;
  /** O botão da saída (ex.: "Voltar ao início"). */
  readonly action: ReactNode;
}

/**
 * Tela de erro global (UI-SPEC G): `h1` com foco ao abrir e uma saída. Dentro da casca do app ocupa
 * só o conteúdo (o menu continua); fora dela ganha o cabeçalho com o Logo, como o login.
 * Exemplo: <ErrorScreen title="Não achamos essa página." action={<BackHomeButton />} />
 */
export function ErrorScreen({ title, action }: ErrorScreenProps) {
  useDocumentTitle(`${title} — Audry`);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const content = (
    <div className="flex flex-col items-start gap-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-heading font-bold">
        {title}
      </h1>
      {action}
    </div>
  );
  if (useIsInsideAppShell()) return content;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-8">
      <header>
        <Logo />
      </header>
      <main>{content}</main>
    </div>
  );
}
