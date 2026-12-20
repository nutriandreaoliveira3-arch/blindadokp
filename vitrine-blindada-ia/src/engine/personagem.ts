import type { FichaProduto } from './ficha';
import type { OpcoesVerificacao } from './marcas';
import { normalizar, verificarTexto, type Achado } from './verificador';

/**
 * Personagem virtual da conta (apresentadora). Ela só apresenta:
 * nunca dá depoimento de uso. O bloco fixo entra em todo prompt de vídeo,
 * para o rosto, as mãos, a voz e o cenário não mudarem de um vídeo para outro.
 */
export interface Personagem {
  nome: string;
  perfil: string;
  hashtag: string;
  rotulo: string;
  rosto: string;
  corpo: string;
  roupa: string;
  cenario: string;
  maos: string;
  voz: string;
  aberturas: string[];
  fechamentos: string[];
  regras: string[];
}

export const LUA_DA_DEDA: Personagem = {
  nome: 'Lua da Deda',
  perfil: 'Lua da Deda, assistente virtual de @dedaseleciona',
  hashtag: '#luadadeda',
  rotulo: 'Conteúdo gerado por IA',
  rosto: 'mesmo rosto, mesmos olhos azuis claros, mesma idade aparente (cerca de 32 anos) e mesmo cabelo castanho médio ondulado até o peito',
  corpo: 'mesmo corpo natural e saudável, sem ficar mais magra e sem curvas exageradas',
  roupa: 'polo de malha rosé antigo, lisa, e calça de alfaiataria preta, com um pequeno ícone branco no peito da polo que fica nítido e imóvel, sem mudar de forma',
  cenario: 'mesmo cantinho de loja claro, com nicho iluminado, vaso rosé, pote dourado fosco, planta pendente e balcão off-white',
  maos:
    'Mãos delicadas e naturais, cinco dedos em cada mão, unhas curtas a médias arredondadas com esmaltação francesinha (base rosa clara nude e ponta branca fina). Sem anéis, sem pulseiras, sem relógio e sem qualquer joia nas mãos ou nos pulsos, a não ser que a joia seja o produto apresentado',
  voz: 'Voz feminina brasileira, calma, simpática e confiante, de mulher de cerca de 32 anos, ritmo natural, sem sotaque estrangeiro',
  aberturas: [
    'Oi, eu sou a Lua da Deda. Olha só o que a Deda selecionou hoje.',
    'Oi, eu sou a Lua, da Deda Seleciona. Vem ver o que a Deda escolheu pra você.',
    'Oi, eu sou a Lua da Deda. Separei uma seleção especial pra você.',
    'Oi, eu sou a Lua da Deda. Deixa eu te mostrar uma escolha da Deda.',
  ],
  fechamentos: ['O link está logo abaixo.', 'Se gostou, confere no link.', 'Essa e outras seleções estão no perfil da Deda.'],
  regras: [
    'Ela só apresenta. Nunca diz que usa, que testou ou que o produto mudou algo nela.',
    'Sem número de quantidade, medida ou preço na fala.',
    'Sem promessa de resultado.',
    'Produto sempre pela foto real, nunca inventado pela IA.',
    'Rótulo "Conteúdo gerado por IA" ativado ao postar.',
  ],
};

export function personagemOuPadrao(p?: Personagem): Personagem {
  return p ? { ...LUA_DA_DEDA, ...p } : LUA_DA_DEDA;
}

export type Enquadramento = 'aberto' | 'cintura';

export interface OpcoesPrompt {
  fala: string;
  enquadramento: Enquadramento;
  /** Nome do produto, tirado da ficha. Opcional. */
  produto?: string;
  /** O que ela faz com o produto, ex.: "apoia a mão sobre o produto no balcão". */
  acao?: string;
}

/** Bloco fixo da personagem: vai no começo de todo prompt de vídeo. */
export function blocoFixo(p: Personagem): string {
  return [
    `A mulher da imagem inicial, exatamente como está: ${p.rosto}, ${p.corpo}, ${p.roupa}, e ${p.cenario}.`,
    `${p.voz}.`,
    `${p.maos}.`,
    'Sem texto, números, letras ou legendas na tela.',
  ].join(' ');
}

const ponto = (s: string) => {
  const t = s.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
};

/** Monta o prompt de vídeo completo, pronto para colar no gerador. */
export function montarPromptVideo(pers: Personagem, o: OpcoesPrompt): string {
  const p = personagemOuPadrao(pers);
  const fala = o.fala.trim().replace(/"/g, '');
  const enquad = o.enquadramento === 'cintura'
    ? 'Enquadramento da cintura para cima, câmera parada, sem zoom brusco.'
    : 'Câmera parada, sem zoom brusco.';
  const produto = o.produto?.trim()
    ? ` O produto apresentado é "${o.produto.trim()}", exatamente como aparece na foto real: mesma cor, mesmo formato e mesmos detalhes, sem inventar nenhuma parte.`
    : '';
  const acao = o.acao?.trim() ? ` ${ponto(o.acao)}` : ' Mãos apoiadas no balcão, sem gesticular.';
  return [
    blocoFixo(p),
    '',
    `${enquad}${produto} Ela olha para a câmera, sorri de forma discreta e diz apenas esta frase, uma única vez: "${fala}" Depois da frase, fica em silêncio, sorrindo de leve, com a boca fechada, até o fim do vídeo. Expressão calma e elegante, sem mostrar muitos dentes e sem exagerar a abertura da boca. Movimento leve de cabeça.${acao} O cenário não muda.`,
  ].join('\n');
}

const DEPOIMENTO = [
  'eu uso',
  'eu usei',
  'eu testei',
  'eu provei',
  'eu comprei',
  'eu tenho esse',
  'eu tenho essa',
  'uso ha',
  'uso todo dia',
  'minha pele',
  'meu cabelo',
  'mudou minha',
  'mudou a minha',
  'me ajudou',
  'comigo funcionou',
  'na minha casa',
];

const TOM_BREGA = ['achadinho', 'achadinhos', 'imperdivel', 'corre ', 'corra ', 'promocao', 'queima de estoque', 'ultimas unidades'];

/**
 * Confere a fala da personagem: as regras de conformidade de sempre
 * (verificador) mais as regras dela (nunca depoimento, tom da marca).
 */
export function verificarFala(texto: string, ficha?: FichaProduto, op?: OpcoesVerificacao): Achado[] {
  const out: Achado[] = verificarTexto(texto, 'fala', ficha, op);
  const n = ` ${normalizar(texto)} `;
  for (const d of DEPOIMENTO) {
    if (n.includes(` ${d}`)) {
      out.push({
        codigo: 'depoimento',
        gravidade: 'bloqueio',
        mensagem: 'A personagem é virtual e só apresenta: não pode dizer que usa, testou ou que o produto fez algo por ela.',
        trecho: d,
      });
      break;
    }
  }
  for (const t of TOM_BREGA) {
    if (n.includes(` ${t.trim()}`)) {
      out.push({ codigo: 'tom', gravidade: 'aviso', mensagem: 'Palavra fora do tom da marca (elegante, sem cara de oferta).', trecho: t.trim() });
    }
  }
  return out;
}
