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
  /** Marca do produto. Só pode ser citada se estiver em Configurações → Marcas autorizadas. */
  marca?: string;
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

export interface FichaModelo {
  id: string;
  rotulo: string;
  ficha: FichaProduto;
}

const ev = (arquivo: string, evidencia: Evidencia, nota: string): RefFicha => ({ arquivo, evidencia, nota });

/** Fichas já levantadas na produção da linha Casa (01/12/2026). A pessoa revisa e marca como conferida. */
export const FICHAS_MODELO: FichaModelo[] = [
  {
    id: 'panelas-bege',
    rotulo: 'Panelas de cerâmica, creme (6 peças de cozinha, 5 utensílios, luvas e avental)',
    ficha: {
      tituloOficial: 'Conjunto de Panelas de Cerâmica Monaco Platinum Premium',
      variante: 'Creme (o anúncio também vende Dourado e Marrom)',
      pecas: [
        { nome: 'Caçarola com tampa de vidro (3 tamanhos)', qtd: 3, tamanho: 'a maior é do tamanho de um prato raso grande com as alças', temTampa: true },
        { nome: 'Frigideira grande com tampa de vidro', qtd: 1, tamanho: 'um pouco maior que um prato raso', temTampa: true },
        { nome: 'Frigideira pequena (sem tampa)', qtd: 1, tamanho: 'do tamanho de um prato de sobremesa' },
        { nome: 'Leiteira alta, cilíndrica, com cabo lateral', qtd: 1 },
        { nome: 'Utensílio de silicone e aço inox', qtd: 5 },
        { nome: 'Par de luvas de silicone', qtd: 1 },
        { nome: 'Par de luvas térmicas', qtd: 1 },
        { nome: 'Avental', qtd: 1 },
      ],
      naoVemNoKit: ['suporte de madeira', 'apoios pretos redondos', 'jarras de vidro'],
      alegacoesDoAnuncio: [
        'antiaderente', 'menos óleo', 'economia de energia', 'não descasca', 'resíduos prejudiciais',
        'todos os tipos de fogões', 'lava-louças', 'vidro temperado', 'camadas', 'indução',
      ],
      interiorConhecido: false,
      marcasNaoCitar: ['Monaco', 'Mônaco'],
      referencias: [
        ev('Descrição do anúncio (print)', 'anuncio', 'Lista de peças, medidas (caçarolas 28, 26 e 22 cm, frigideira 32 cm, frigideira 16 cm) e variantes'),
        ev('Live: tampa de perto', 'live', 'Vidro transparente com tom marrom, botão cilíndrico marrom, brasão prateado'),
        ev('Live: kit em cima da bancada', 'live', 'Corpo creme com relevo em losangos'),
        ev('Imagem da live melhorada pelo Flow', 'ia', 'Só referência de estilo. Mostra enfeites que não vêm no kit'),
      ],
    },
  },
  {
    id: 'panela-laranja',
    rotulo: 'Panelas caçarola laranja (3 peças)',
    ficha: {
      tituloOficial: 'Kit de 3 panelas caçarola com tampa',
      variante: 'Laranja',
      pecas: [
        { nome: 'Caçarola maior com tampa', qtd: 1, tamanho: 'do tamanho de um prato raso grande com as alças', temTampa: true },
        { nome: 'Caçarola menor com tampa', qtd: 1, temTampa: true },
        { nome: 'Caçarola baixa e larga com tampa', qtd: 1, temTampa: true },
      ],
      naoVemNoKit: ['comida dentro da panela', 'interior creme'],
      alegacoesDoAnuncio: ['fundo triplo', 'não usa óleo'],
      interiorConhecido: false,
      marcasNaoCitar: ['Lehavi'],
      referencias: [
        ev('Banner do anúncio', 'anuncio', 'Três panelas laranja com puxador de aço inox escovado, topo plano com a marca'),
        ev('Foto de perto do puxador', 'anuncio', 'Aço inox escovado, haste afunilada'),
      ],
    },
  },
  {
    id: 'potes-variados',
    rotulo: 'Potes organizadores com tampa (4 tamanhos)',
    ficha: {
      tituloOficial: 'Kit de potes organizadores com tampa (conferir o título exato e se o anúncio diz 16 peças)',
      variante: '',
      pecas: [
        { nome: 'Pote pequeno com tampa', qtd: 4, tamanho: 'mais baixo e largo, cabe numa mão', temTampa: true },
        { nome: 'Pote médio com tampa', qtd: 6, temTampa: true },
        { nome: 'Pote alto com tampa', qtd: 4, temTampa: true },
        { nome: 'Pote extra alto com tampa', qtd: 1, tamanho: 'o mais alto fica abaixo do ombro da pessoa', temTampa: true },
      ],
      naoVemNoKit: ['jarras de vidro', 'texto com medidas escrito nos potes'],
      alegacoesDoAnuncio: ['hermético', 'à prova de vazamento', 'frescos por mais tempo', 'resistente a manchas e odores'],
      interiorConhecido: true,
      marcasNaoCitar: [],
      referencias: [
        ev('Print "Tamanhos diversos" do anúncio', 'anuncio', '4 pequenos, 6 médios, 4 altos e 1 extra alto, base 10 x 14 cm'),
        ev('Banner com os potes empilhados', 'anuncio', 'A soma dá 15 recipientes. O anunciante fala em 16: confirmar o 16º item (folha de etiquetas?)'),
      ],
    },
  },
  {
    id: 'potes-6',
    rotulo: 'Kit de 6 potes com tampa cinza',
    ficha: {
      tituloOficial: 'Kit 6 potes (conferir o título exato e a capacidade de cada pote)',
      variante: '',
      pecas: [{ nome: 'Pote retangular com tampa cinza e travas', qtd: 6, tamanho: 'do tamanho de uma caixa de sapato pequena', temTampa: true }],
      naoVemNoKit: ['comida inclusa'],
      alegacoesDoAnuncio: [],
      interiorConhecido: true,
      marcasNaoCitar: [],
      referencias: [ev('Banner do anúncio', 'anuncio', 'Seis potes em duas pilhas de três, tampa cinza com travas')],
    },
  },
];
