import type { SpotlightShape } from './geometry';

export type SpotlightTargetKey = 'type' | 'amount' | 'category' | 'account';

export interface SpotlightTextPart {
  text: string;
  bold?: boolean;
}

export interface SpotlightStep {
  key: SpotlightTargetKey;
  shape: SpotlightShape;
  placement?: 'above' | 'below';
  bodyParts: SpotlightTextPart[];
}

export const REGISTER_TRANSACTION_TOUR_STEPS: SpotlightStep[] = [
  {
    key: 'type',
    shape: 'roundedRect',
    placement: 'above',
    bodyParts: [
      { text: 'Escolha se o dinheiro entrou (' },
      { text: 'Crédito', bold: true },
      { text: '), saiu (' },
      { text: 'Débito', bold: true },
      { text: ') ou foi movimentado entre contas (' },
      { text: 'Transf', bold: true },
      { text: ').' },
    ],
  },
  {
    key: 'amount',
    shape: 'roundedRect',
    bodyParts: [
      {
        text: 'Digite o valor da transação. Precisa lançar em outra moeda? Toque no símbolo da moeda ao lado para alterar.',
      },
    ],
  },
  {
    key: 'category',
    shape: 'circle',
    bodyParts: [
      {
        text: 'Toque aqui para escolher uma categoria (como Alimentação ou Transporte). Já deixamos várias prontas para você!',
      },
    ],
  },
  {
    key: 'account',
    shape: 'roundedRect',
    bodyParts: [
      { text: 'Sua ' },
      { text: 'conta padrão', bold: true },
      {
        text: ' já vem selecionada para agilizar. Para trocar de conta ou importar dados automaticamente (PREMIUM), toque aqui ou acesse o menu Contas.',
      },
    ],
  },
];

export function getSpotlightStepText(step: SpotlightStep): string {
  return step.bodyParts.map((part) => part.text).join('');
}
