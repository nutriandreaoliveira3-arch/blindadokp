import { describe, expect, it } from 'vitest';
import { isReceipt, linkCheck, lookAlikes, receiptNotes, tokens } from './vinculo';

describe('conferência de vínculo', () => {
  it('nomes iguais, mesmo com acento e com detalhe a mais', () => {
    expect(linkCheck('Constilivre Fibras', 'CONSTILIVRE FIBRAS - caixa com 30 sachês').status).toBe('igual');
    expect(linkCheck('Ômega 3 AlwaysFit', 'Omega 3 Always Fit Essencial 60 cápsulas').status).not.toBe('diferente');
  });
  it('produto errado é diferente (Constilivre x Greemy)', () => {
    const r = linkCheck('Constilivre Fibras', 'Greemy sachês individuais');
    expect(r.status).toBe('diferente');
    expect(r.shared).toEqual([]);
  });
  it('versões diferentes do mesmo produto não passam como iguais', () => {
    expect(linkCheck('Vitamina D3 K2 AlwaysFit', 'Vitamina C AlwaysFit').status).not.toBe('igual');
    expect(linkCheck('Exsynutriment 150mg', 'Exsynutriment 300 mg').status).not.toBe('igual');
    expect(linkCheck('Exsynutriment 150mg', 'Exsynutriment 150 mg 60 cápsulas').status).toBe('igual');
  });
  it('nomes que dividem só metade das palavras são parecidos', () => {
    expect(linkCheck('Hydro Whey Sports', 'Hydro Whey Concentrado').status).toBe('parecido');
  });
  it('vazio quando falta o nome', () => {
    expect(linkCheck('Constilivre', '').status).toBe('vazio');
  });
  it('tokens ignoram palavras curtas e de ligação', () => {
    expect(tokens('Óleo de Prímula, Borragem e Linhaça')).toEqual(['oleo', 'primula', 'borragem', 'linhaca']);
  });
  it('lista produtos parecidos da conta', () => {
    const lib = [
      { id: '1', name: 'Constilivre Fibras', category: 'Suplemento', brand: '' },
      { id: '2', name: 'Greemy', category: 'Suplemento', brand: '' },
      { id: '3', name: 'Vestido floral', category: 'Moda', brand: 'Bella' },
    ];
    expect(lookAlikes(lib[0], lib).map((p) => p.name)).toEqual(['Greemy']);
    expect(lookAlikes(lib[2], lib)).toEqual([]);
  });
  it('recibo guarda o que foi mostrado e confirmado', () => {
    const n = receiptNotes({ videoProduct: 'Constilivre Fibras', linkedProduct: 'Constilivre Fibras', status: 'igual', lookAlikes: ['Greemy'], confirmedAt: '2026-11-30T12:00:00.000Z' });
    expect(isReceipt(n)).toBe(true);
    expect(n).toContain('Greemy');
    expect(n).toContain('Não é prova perante a plataforma');
    expect(isReceipt('outra nota')).toBe(false);
  });
});
