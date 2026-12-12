import type { CampaignView } from '@audry/contracts/campaign';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  PromotionList,
  type PromotionListProps,
} from '../src/features/store/components/PromotionList';
import { helpArticleUrl } from '../src/lib/help-articles';
import { messages } from '../src/lib/messages';

const TODAY = '2026-12-11';
const { promotionList } = messages;

function campaign(id: string, overrides: Partial<CampaignView> = {}): CampaignView {
  return {
    id,
    campaignType: 'coupon',
    discount: { kind: 'amount', amountCents: 1000 },
    startDate: null,
    endDate: null,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    ...overrides,
  };
}

const COUPON = campaign('44444444-4444-4444-8444-444444444444');

interface ListEvents {
  readonly calls: string[];
}

function renderList(overrides: Partial<PromotionListProps> = {}): ListEvents {
  const calls: string[] = [];
  render(
    <PromotionList
      status="success"
      campaigns={[]}
      today={TODAY}
      endingCampaignId={null}
      onRetry={() => calls.push('retry')}
      onEdit={(item) => calls.push(`edit:${item.id}`)}
      onEnd={(item) => calls.push(`end:${item.id}`)}
      onRemove={(item) => calls.push(`remove:${item.id}`)}
      {...overrides}
    />,
  );
  return { calls };
}

describe('PromotionList: estados (UI Considerations, list-collection)', () => {
  it('vazia: texto do UI-SPEC, Adicionar promoção e o link do artigo 3', () => {
    const added: number[] = [];
    renderList({ onAdd: () => added.push(1) });
    fireEvent.click(screen.getByRole('button', { name: messages.promotionsStep.add }));
    const link = screen.getByRole('link', { name: new RegExp(promotionList.helpLink) });

    expect(screen.getByText(promotionList.emptyTitle)).toBeDefined();
    expect(screen.getByText(promotionList.emptyBody)).toBeDefined();
    expect(added).toEqual([1]);
    expect(link.getAttribute('href')).toBe(helpArticleUrl('promocoes'));
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('vazia sem onAdd (passo 3) não repete o botão do rodapé', () => {
    renderList();

    expect(screen.queryByRole('button', { name: messages.promotionsStep.add })).toBeNull();
  });

  it('carregando: esqueleto com "Carregando…"', () => {
    renderList({ status: 'pending' });

    expect(screen.getByRole('status').textContent).toContain(messages.global.loading);
  });

  it('erro: Alert sem detalhe técnico e "Tentar de novo"', () => {
    const { calls } = renderList({ status: 'error' });
    fireEvent.click(screen.getByRole('button', { name: messages.global.retry }));

    expect(screen.getByRole('alert').textContent).toBe(messages.home.loadFailed);
    expect(calls).toEqual(['retry']);
  });
});

describe('PromotionList: contador com plural (zero-one-many)', () => {
  it.each([
    [1, '1 promoção cadastrada'],
    [3, '3 promoções cadastradas'],
  ])('%i → %s', (total, label) => {
    const campaigns = Array.from({ length: total }, (_, index) =>
      campaign(`44444444-4444-4444-8444-44444444444${index}`),
    );
    renderList({ campaigns });

    expect(screen.getByText(label)).toBeDefined();
    expect(screen.getAllByRole('article')).toHaveLength(total);
  });
});

describe('PromotionCard: conteúdo e ações (decisão 8 do dono)', () => {
  it('título em 700, detalhe e as ações Editar, Encerrar e Remover', () => {
    const { calls } = renderList({ campaigns: [COUPON] });
    const card = screen.getByRole('article', { name: 'Cupom de R$ 10,00' });
    for (const name of [promotionList.edit, promotionList.end, promotionList.remove]) {
      fireEvent.click(within(card).getByRole('button', { name }));
    }

    expect(within(card).getByText('Todos os dias · Sem data definida')).toBeDefined();
    expect(calls).toEqual([`edit:${COUPON.id}`, `end:${COUPON.id}`, `remove:${COUPON.id}`]);
  });

  it('promoção encerrada (fim hoje ou antes) não mostra Encerrar', () => {
    renderList({ campaigns: [{ ...COUPON, endDate: TODAY }] });
    const card = screen.getByRole('article');

    expect(within(card).queryByRole('button', { name: promotionList.end })).toBeNull();
    expect(within(card).getByRole('button', { name: promotionList.remove })).toBeDefined();
  });

  it('cartões empilhados com 16 px entre eles', () => {
    renderList({ campaigns: [COUPON] });

    expect(screen.getByRole('list').className).toContain('gap-4');
  });
});
