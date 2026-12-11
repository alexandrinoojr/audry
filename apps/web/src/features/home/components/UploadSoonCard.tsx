import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { messages } from '../../../lib/messages';

/**
 * Primeiro cartão da Início (D-18): "Enviar relatório do iFood" com o selo "Em breve". Não é botão
 * nem link (sem controle morto); o envio chega na fase 2.
 * Exemplo: <UploadSoonCard />
 */
export function UploadSoonCard() {
  return (
    <section aria-labelledby="upload-soon-title">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-link">
            <Icon name="upload" size={24} />
          </span>
          <h2 id="upload-soon-title" className="min-w-0 flex-1 text-body font-bold">
            {messages.home.uploadTitle}
          </h2>
          <Badge tone="neutral" icon="clock" label={messages.home.soon} />
        </div>
        <p>{messages.home.uploadBody}</p>
      </Card>
    </section>
  );
}
