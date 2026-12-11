import type { FormEvent, Ref } from 'react';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { messages } from '../../../lib/messages';

export interface CodePanelProps {
  readonly headingRef: Ref<HTMLHeadingElement>;
  readonly codeInputRef: Ref<HTMLInputElement>;
  readonly isCodeOpen: boolean;
  readonly code: string;
  readonly codeError: string | null;
  readonly isVerifying: boolean;
  /** Segundos até liberar o "Reenviar link"; 0 = liberado. */
  readonly resendSecondsLeft: number;
  readonly isResending: boolean;
  readonly onOpenCode: () => void;
  readonly onCodeChange: (value: string) => void;
  readonly onSubmitCode: () => void;
  readonly onUseOtherEmail: () => void;
  readonly onResend: () => void;
}

/**
 * Painel "Olhe seu e-mail" com o campo do código de 6 dígitos e as ações "Usar outro e-mail" e
 * "Reenviar link" (UI-SPEC B, estados do e-mail). O `h2` recebe o foco quando o painel aparece.
 * Exemplo: <CodePanel isCodeOpen={isStandalone || isCodeRequested} resendSecondsLeft={45} ... />
 */
export function CodePanel(props: CodePanelProps) {
  return (
    <section
      aria-labelledby="code-panel-title"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface-soft p-4"
    >
      <div className="flex items-center gap-2">
        <Icon name="mail" size={24} />
        <h2 id="code-panel-title" ref={props.headingRef} tabIndex={-1} className="font-bold">
          {messages.login.sentTitle}
        </h2>
      </div>
      <p>{messages.login.sentBody}</p>
      {props.isCodeOpen ? <CodeForm {...props} /> : <OpenCodeButton onClick={props.onOpenCode} />}
      <PanelActions {...props} />
    </section>
  );
}

function OpenCodeButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" onClick={onClick}>
      {messages.login.openCode}
    </Button>
  );
}

function CodeForm(props: CodePanelProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    props.onSubmitCode();
  }
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        label={messages.login.codeLabel}
        hint={messages.login.codeHint}
        error={props.codeError}
      >
        {(control) => (
          <Input
            {...control}
            ref={props.codeInputRef}
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            isNumeric
            value={props.code}
            onValueChange={props.onCodeChange}
          />
        )}
      </Field>
      <Button
        type="submit"
        isFullWidth
        isLoading={props.isVerifying}
        loadingLabel={messages.login.submittingCode}
      >
        {messages.login.submitCode}
      </Button>
    </form>
  );
}

function PanelActions(props: CodePanelProps) {
  const isWaiting = props.resendSecondsLeft > 0;
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="ghost" size="md" onClick={props.onUseOtherEmail}>
        {messages.login.useOtherEmail}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="md"
        isDisabled={isWaiting}
        isLoading={props.isResending}
        loadingLabel={messages.login.sending}
        onClick={props.onResend}
      >
        {isWaiting ? messages.login.resendIn(props.resendSecondsLeft) : messages.login.resend}
      </Button>
    </div>
  );
}
