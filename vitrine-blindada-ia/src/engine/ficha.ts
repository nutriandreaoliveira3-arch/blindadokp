// Ficha de Produto Verificada: a fonte da verdade do que o vídeo pode mostrar e dizer.
// Ver docs/PLANO-FICHA-PRODUTO.md.

export type Evidencia = 'anuncio' | 'live' | 'ia' | 'usuario';
export type Confianca = 'verde' | 'amarelo' | 'vermelho';

export interface PecaFicha {
  nome: string;
  qtd: number;
  /** Tamanho por comparação (nunca em número), ex.: "do tamanho de um prato raso". */
  tamanho?: string;
  temTampa?: boolean;
}

export interface RefFicha {
  arquivo: string;
  evidencia: Evidencia;
  nota: string;
}

export interface FichaProduto {
  tituloOficial: string;
  /** Cor, tamanho ou versão vendida. Ex.: "Creme". */
  variante: string;
  pecas: PecaFicha[];
  /** O que o Flow costuma inventar e NÃO vem no kit. */
  naoVemNoKit: string[];
  /** Promessas do anúncio que o vídeo não repete. */
  alegacoesDoAnuncio: string[];
  /** Se for false, a personagem não abre o produto (o Flow inventa o interior). */
  interiorConhecido: boolean;
  /** Marcas que não podem ser citadas no vídeo. */
  marcasNaoCitar: string[];
  referencias: RefFicha[];
  /** ISO. Preenchido quando alguém conferiu a ficha com o anúncio. */
  verificadoEm?: string;
}

export function fichaVazia(): FichaProduto {
  return {
    tituloOficial: '',
    variante: '',
    pecas: [],
    naoVemNoKit: [],
    alegacoesDoAnuncio: [],
    interiorConhecido: false,
    marcasNaoCitar: [],
    referencias: [],
  };
}

export function totalDePecas(f: FichaProduto): number {
  return f.pecas.reduce((s, p) => s + (Number.isFinite(p.qtd) ? p.qtd : 0), 0);
}

export function totalDeTampas(f: FichaProduto): number {
  return f.pecas.reduce((s, p) => s + (p.temTampa ? p.qtd : 0), 0);
}

/** Números que a fala ou a legenda podem citar sem divergir do anúncio. */
export function quantidadesPermitidas(f: FichaProduto): number[] {
  const s = new Set<number>();
  for (const p of f.pecas) if (p.qtd > 0) s.add(p.qtd);
  const total = totalDePecas(f);
  if (total > 0) s.add(total);
  const tampas = totalDeTampas(f);
  if (tampas > 0) s.add(tampas);
  if (f.pecas.length > 0) s.add(f.pecas.length);
  return [...s].sort((a, b) => a - b);
}

export interface ConfiancaFicha {
  nivel: Confianca;
  motivos: string[];
}

/** Verde só com título, peças, variante, ao menos uma foto real do anúncio e a conferência datada. */
export function confiancaDaFicha(f: FichaProduto): ConfiancaFicha {
  const vermelho: string[] = [];
  const amarelo: string[] = [];
  if (!f.tituloOficial.trim()) vermelho.push('Falta o título oficial do anúncio.');
  if (f.pecas.length === 0) vermelho.push('Falta a lista de peças.');
  if (vermelho.length) return { nivel: 'vermelho', motivos: vermelho };
  if (!f.variante.trim()) amarelo.push('Falta a variante (cor ou tamanho vendido).');
  if (!f.referencias.some((r) => r.evidencia === 'anuncio')) {
    amarelo.push('Falta ao menos uma foto real do anúncio. Imagem melhorada pela IA não conta.');
  }
  if (!f.verificadoEm) amarelo.push('Falta marcar que alguém conferiu a ficha com o anúncio.');
  if (amarelo.length) return { nivel: 'amarelo', motivos: amarelo };
  return { nivel: 'verde', motivos: [] };
}

export function resumoDaFicha(f: FichaProduto): string {
  const pecas = f.pecas.map((p) => `${p.qtd}x ${p.nome}${p.temTampa ? ' (com tampa)' : ''}`).join(', ');
  return [
    f.tituloOficial && `Título: ${f.tituloOficial}`,
    f.variante && `Variante: ${f.variante}`,
    pecas && `Peças: ${pecas}`,
    f.naoVemNoKit.length ? `Não vem: ${f.naoVemNoKit.join(', ')}` : '',
    f.interiorConhecido ? 'Interior conhecido.' : 'Interior desconhecido: a personagem não abre o produto.',
  ]
    .filter(Boolean)
    .join('\n');
}
