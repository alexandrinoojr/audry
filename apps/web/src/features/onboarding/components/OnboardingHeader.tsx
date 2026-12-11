import { Logo } from '../../../components/ui/Logo';
import { SignOutButton } from '../../auth/components/SignOutButton';

/**
 * Cabeçalho dos passos do cadastro (UI-SPEC, Layout): Logo à esquerda e "Sair da conta" (`ghost`,
 * `md`) à direita, para cumprir "sair em qualquer tela" (CONTA-05). Sem abas nem menu lateral.
 * Exemplo: <OnboardingHeader />
 */
export function OnboardingHeader() {
  return (
    <header className="flex items-start justify-between gap-4">
      <Logo />
      <SignOutButton />
    </header>
  );
}
