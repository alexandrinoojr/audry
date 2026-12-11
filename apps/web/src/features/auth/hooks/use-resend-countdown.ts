import { useEffect, useState } from 'react';

/** Espera entre dois envios do link, em segundos (decisão 7 do dono, UI-SPEC B). */
export const RESEND_WAIT_SECONDS = 60;
const TICK_MS = 1000;

/**
 * Contagem regressiva do "Reenviar link": recomeça em 60 s sempre que `restartKey` muda para um
 * valor maior que 0 (a cada envio aceito) e para em 0.
 * Exemplo: const secondsLeft = useResendCountdown(form.sentCount); // 60, 59, ... 0
 */
export function useResendCountdown(restartKey: number): number {
  const [secondsLeft, setSecondsLeft] = useState(0);
  useEffect(() => {
    if (restartKey === 0) return;
    setSecondsLeft(RESEND_WAIT_SECONDS);
    const timer = setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [restartKey]);
  return secondsLeft;
}
