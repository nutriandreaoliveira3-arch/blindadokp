import { describe, expect, it } from 'vitest';
import { FICHAS_MODELO, confiancaDaFicha, fichaVazia, quantidadesPermitidas, type FichaProduto } from './ficha';
import { numerosCitados, resumir, verificarTexto } from './verificador';

const panelas: FichaProduto = {
  ...fichaVazia(),
  tituloOficial: 'Conjunto de Panelas de Cerâmica',
  variante: 'Creme',
  pecas: [
    { nome: 'Caçarola', qtd: 3, temTampa: true },
    { nome: 'Frigideira grande', qtd: 1, temTampa: true },
    { nome: 'Frigideira pequena', qtd: 1 },
    { nome: 'Leiteira', qtd: 1 },
  ],
  naoVemNoKit: ['suporte de madeira'],
  alegacoesDoAnuncio: ['cozinhe com menos óleo', 'não descasca'],
  interiorConhecido: false,
  marcasNaoCitar: ['Monaco', 'Lehavi'],
  referencias: [{ arquivo: 'anuncio-1.jpg', evidencia: 'anuncio', nota: 'foto do anúncio' }],
  verificadoEm: '2026-12-01T12:00:00.000Z',
};

const codigos = (t: string, tipo: 'fala' | 'legenda' | 'prompt', f?: FichaProduto) => verificarTexto(t, tipo, f).map((a) => a.codigo);

describe('ficha', () => {
  it('quantidades permitidas vêm das peças, do total, das tampas e dos tipos', () => {
    expect(quantidadesPermitidas(panelas)).toEqual([1, 3, 4, 6]);
  });
  it('confiança: vermelho sem peças, amarelo sem foto do anúncio, verde completa', () => {
    expect(confiancaDaFicha(fichaVazia()).nivel).toBe('vermelho');
    expect(confiancaDaFicha({ ...panelas, referencias: [{ arquivo: 'ia.png', evidencia: 'ia', nota: '' }] }).nivel).toBe('amarelo');
    expect(confiancaDaFicha({ ...panelas, verificadoEm: undefined }).nivel).toBe('amarelo');
    expect(confiancaDaFicha(panelas).nivel).toBe('verde');
  });
});

describe('verificador de fala e legenda', () => {
  it('bloqueia hermético e à prova de vazamento', () => {
    expect(codigos('Olha esse kit de potes herméticos!', 'fala')).toContain('promessa_absoluta');
    expect(codigos('Potes à prova de vazamento', 'legenda')).toContain('promessa_absoluta');
  });
  it('bloqueia antiaderente, menos óleo e economia de energia', () => {
    expect(codigos('Panela antiaderente', 'fala')).toContain('promessa_absoluta');
    expect(codigos('Cozinhe com menos óleo', 'fala')).toContain('promessa_absoluta');
    expect(codigos('Tem economia de energia', 'legenda')).toContain('promessa_absoluta');
  });
  it('bloqueia alegação de saúde e emagrecimento', () => {
    expect(codigos('Ajuda a emagrecer', 'legenda')).toContain('saude');
    expect(codigos('Esse suplemento previne doenças', 'fala')).toContain('saude');
  });
  it('texto limpo passa', () => {
    const a = verificarTexto('Gente, olha esse kit de panelas que eu achei! Panelas com tampa e ainda vem os utensílios. Corre no carrinho laranja!', 'fala', panelas);
    expect(a).toEqual([]);
    expect(resumir(a).liberado).toBe(true);
  });
  it('número que bate com a ficha passa e número diferente bloqueia', () => {
    expect(codigos('Kit com seis peças de cozinha', 'legenda', panelas)).not.toContain('quantidade_diferente');
    expect(codigos('Kit com 16 peças', 'legenda', panelas)).toContain('quantidade_diferente');
    expect(codigos('Kit com dezesseis potes', 'fala', panelas)).toContain('quantidade_diferente');
  });
  it('sem ficha, número vira aviso e não bloqueio', () => {
    const a = verificarTexto('Kit com 6 potes', 'legenda');
    expect(a.map((x) => x.codigo)).toEqual(['quantidade_sem_ficha']);
    expect(resumir(a).liberado).toBe(true);
  });
  it('um e uma são artigos e preço e porcentagem não contam como quantidade', () => {
    expect(numerosCitados('Uma panela por R$ 199,90 com 30% de desconto')).toEqual([]);
  });
  it('bloqueia marca e alegação cadastrada na ficha, avisa item fora do kit', () => {
    expect(codigos('Panelas Monaco', 'fala', panelas)).toContain('marca');
    expect(codigos('Cozinhe com menos óleo', 'legenda', panelas)).toContain('alegacao_do_anuncio');
    expect(codigos('Vem com suporte de madeira', 'legenda', panelas)).toContain('item_fora_do_kit');
  });
  it('avisa oferta e urgência não verificadas', () => {
    const a = verificarTexto('Últimas unidades com frete grátis', 'legenda');
    expect(a.map((x) => x.codigo)).toContain('oferta_nao_verificada');
    expect(resumir(a).liberado).toBe(true);
  });
  it('avisa fala longa', () => {
    const longa = Array(30).fill('palavra').join(' ');
    expect(codigos(longa, 'fala')).toContain('fala_longa');
  });
});

describe('verificador de prompt de vídeo', () => {
  const base = [
    'Vertical 9:16, 8 seconds. Handheld smartphone feel.',
    'Laura stands behind the counter with the cookware in front of her.',
    'She says in Brazilian Portuguese: "Gente, olha esse kit de panelas! Corre no carrinho laranja!" She says exactly these words and nothing else.',
    'REAL SIZE (mandatory): the biggest pot is about as wide as a large dinner plate.',
  ].join('\n');
  it('prompt limpo passa', () => {
    expect(verificarTexto(base, 'prompt', panelas)).toEqual([]);
  });
  it('bloqueia medida em número', () => {
    expect(codigos(base + '\nEvery container is 10 cm by 14 cm at the base.', 'prompt', panelas)).toContain('medida_em_numero');
    expect(codigos(base + '\nThe heights are 9x14.', 'prompt', panelas)).toContain('medida_em_numero');
    expect(codigos(base + '\nA 2,2 L pot.', 'prompt', panelas)).toContain('medida_em_numero');
  });
  it('bloqueia abrir o produto quando o interior é desconhecido', () => {
    const a = verificarTexto(base + '\nShe lifts one lid by its handle.', 'prompt', panelas);
    const ab = a.find((x) => x.codigo === 'abrir_produto');
    expect(ab?.gravidade).toBe('bloqueio');
    const b = verificarTexto(base + '\nShe taps the lid and opens the lid.', 'prompt', { ...panelas, interiorConhecido: true });
    expect(b.find((x) => x.codigo === 'abrir_produto')?.gravidade).toBe('aviso');
  });
  it('confere a fala que está dentro do prompt', () => {
    const p = base.replace('Gente, olha esse kit de panelas!', 'Kit hermético com 16 peças!');
    const c = codigos(p, 'prompt', panelas);
    expect(c).toContain('promessa_absoluta');
    expect(c).toContain('quantidade_diferente');
  });
  it('avisa câmera travada', () => {
    expect(codigos('LOCKED PRODUCT SHOT. She says "oi".', 'prompt')).toContain('camera_travada');
  });
});

describe('fichas modelo da linha Casa', () => {
  const m = (id: string) => FICHAS_MODELO.find((x) => x.id === id)!.ficha;
  const falasAprovadas = [
    'Gente, olha esse kit de panelas que eu achei! Panelas com tampa e ainda vem os utensílios. Corre no carrinho laranja!',
    'Eu precisava trocar minhas panelas e achei esse kit. Panelas, tampas e utensílios. Toque no carrinho laranja!',
    'Olha só esse kit de cozinha! Panelas com tampa e utensílios, tudo combinando. Vem ver no link do produto!',
  ];
  it('as falas aprovadas das panelas passam sem bloqueio', () => {
    for (const f of falasAprovadas) expect(resumir(verificarTexto(f, 'fala', m('panelas-bege'))).liberado).toBe(true);
  });
  it('a ficha das panelas bloqueia as promessas do anúncio e a marca', () => {
    expect(codigos('Panelas antiaderente da Monaco', 'fala', m('panelas-bege'))).toEqual(expect.arrayContaining(['promessa_absoluta', 'marca']));
  });
  it('a ficha dos potes aceita 15 e quatro tamanhos, e barra 16', () => {
    expect(codigos('Kit com 15 potes em quatro tamanhos', 'legenda', m('potes-variados'))).not.toContain('quantidade_diferente');
    expect(codigos('Kit com 16 potes', 'legenda', m('potes-variados'))).toContain('quantidade_diferente');
  });
  it('as fichas modelo ficam em amarelo até alguém conferir', () => {
    for (const x of FICHAS_MODELO) expect(confiancaDaFicha(x.ficha).nivel).toBe('amarelo');
  });
});

describe('marcas autorizadas', () => {
  const zen = { marcasAutorizadas: [{ nome: 'Zencial', contrato: 'Programa de Criadores, 19/12/2026' }] };
  const sab: FichaProduto = { ...fichaVazia(), tituloOficial: 'Sérum', pecas: [{ nome: 'Sérum', qtd: 1 }], marca: 'Zencial' };
  const cod = (t: string, f?: FichaProduto, op?: typeof zen) => verificarTexto(t, 'fala', f, op).map((a) => a.codigo);

  it('sem cadastro, a marca da ficha fica bloqueada', () => {
    expect(cod('Olha o sérum da Zencial', sab)).toContain('marca');
  });
  it('com cadastro, o nome da marca é liberado', () => {
    expect(cod('Olha o sérum da Zencial', sab, zen)).not.toContain('marca');
  });
  it('a autorização vale só para a marca cadastrada', () => {
    const outra: FichaProduto = { ...sab, marca: 'Outra', marcasNaoCitar: ['Lehavi'] };
    expect(cod('Produto Lehavi', outra, zen)).toContain('marca');
    expect(cod('Produto Outra', outra, zen)).toContain('marca');
  });
  it('marca autorizada na lista de não citar também é liberada', () => {
    const f: FichaProduto = { ...sab, marca: undefined, marcasNaoCitar: ['Zencial'] };
    expect(cod('Zencial é ótima', f, zen)).not.toContain('marca');
  });
  it('bloqueia dizer loja oficial ou representante da marca autorizada', () => {
    expect(cod('Sou representante da Zencial', undefined, zen)).toContain('vinculo_oficial');
    expect(cod('Loja oficial Zencial', undefined, zen)).toContain('vinculo_oficial');
    expect(cod('Eu uso a Zencial todo dia', undefined, zen)).not.toContain('vinculo_oficial');
  });
  it('bloqueia promessa de resultado em cosmético', () => {
    for (const t of ['Clareia as manchas', 'Resultado garantido', 'Veja o antes e depois', 'Rejuvenesce a pele']) {
      expect(cod(t)).toContain('resultado_cosmetico');
    }
    expect(cod('Gel de limpeza, sérum, creme e protetor solar')).not.toContain('resultado_cosmetico');
  });
});
