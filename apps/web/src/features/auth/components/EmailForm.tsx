import type { FormEvent, Ref } from 'react';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { Input } from '../../../components/ui/Input';
import { messages } from '../../../lib/messages';

export interface EmailFormProps {
  readonly email: string;
  readonly emailError: string | null;
  readonly isSending: boolean;
  readonly emailInputRef: Ref<HTMLInputElement>;
  readonly onEmailChange: (value: string) => void;
  readonly onEmailBlur: () => void;
  readonly onSubmit: () => void;
}

/**
 * Campo "Seu e-mail" e o botão "Receber link por e-mail" (UI-SPEC B, item 4). Componente puro:
 * a validação e o envio ficam no `useEmailCode`.
 * Exemplo: <EmailForm email={form.email} onSubmit={handleSubmitEmail} ... />
 */
export function EmailForm(props: EmailFormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    props.onSubmit();
  }
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        label={messages.login.emailLabel}
        hint={messages.login.emailHint}
        error={props.emailError}
      >
        {(control) => (
          <Input
            {...control}
            ref={props.emailInputRef}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={props.email}
            isReadOnly={props.isSending}
            onValueChange={props.onEmailChange}
            onBlur={props.onEmailBlur}
          />
        )}
      </Field>
      <Button
        type="submit"
        variant="secondary"
        isFullWidth
        isLoading={props.isSending}
        loadingLabel={messages.login.sending}
      >
        {messages.login.sendLink}
      </Button>
    </form>
  );
}
