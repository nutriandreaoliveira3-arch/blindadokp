// Verificador determinístico (sem IA) de fala, legenda e prompt de vídeo.
// Bloqueia os erros já vistos na produção: promessa absoluta, quantidade divergente,
// medida em número (vira texto na tela), abrir o produto e citar marca.
import { type FichaProduto, quantidadesPermitidas } from './ficha';
import { citaMarca, marcaAutorizada, norm, type OpcoesVerificacao } from './marcas';

export type { OpcoesVerificacao } from './marcas';

export type TipoTexto = 'fala' | 'legenda' | 'prompt';
export type Gravidade = 'bloqueio' | 'aviso';

export interface Achado {
  codigo: string;
  gravidade: Gravidade;
  mensagem: string;
  trecho: string;
}

export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

interface Regra {
  codigo: string;
  gravidade: Gravidade;
  re: RegExp;
  mensagem: string;
}

/** Aplicadas ao texto já sem acento e em minúsculas. */
export const REGRAS: Regra[] = [
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /hermetic\w*/, mensagem: '"Hermético" é promessa absoluta. Não falar nem escrever.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /a prova de \w+/, mensagem: '"À prova de..." é promessa absoluta.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /anti-?aderente|nao gruda/, mensagem: '"Antiaderente" é promessa do anúncio que o vídeo não repete.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /(sem|menos|nao usa|sem usar)\s+oleo/, mensagem: '"Menos óleo" é promessa do anúncio que o vídeo não repete.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /economi(a|za|zar) de energia/, mensagem: '"Economia de energia" é promessa não verificada.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /nao descasca/, mensagem: '"Não descasca" é promessa absoluta.' },
  { codigo: 'saude', gravidade: 'bloqueio', re: /(nao libera|livre de|sem)\s+(residuos|toxic\w*|bpa|quimic\w*)/, mensagem: 'Afirmação de saúde ou segurança. Não repetir.' },
  { codigo: 'promessa_absoluta', gravidade: 'bloqueio', re: /(mantem|conserva|preserva)\s+(os\s+)?(alimentos|comida)\s+(frescos?|secos?|por mais tempo)/, mensagem: 'Promessa de conservação. Não repetir.' },
  { codigo: 'saude', gravidade: 'bloqueio', re: /\b(cura|curar|previne|prevenir|emagrec\w+|queima(r)? gordura|detox|milagr\w+)\b/, mensagem: 'Alegação de saúde, emagrecimento ou efeito milagroso. Proibida no TikTok Shop.' },
  { codigo: 'resultado_cosmetico', gravidade: 'bloqueio', re: /(clareia|clarear|tira(r)? manchas?|remove(r)? manchas?|elimina\w*\s+(rugas?|manchas?|acne|celulite|estrias?)|rejuvenesc\w+|antes e depois|resultado garantido|trata\w*\s+(acne|dermatite|melasma)|cicatriz\w*)/, mensagem: 'Promessa de resultado em cosmético. Diga só o que está no rótulo ou nas diretrizes da marca.' },
  { codigo: 'promessa_tecnica', gravidade: 'aviso', re: /compativel com todos os (tipos de )?fog/, mensagem: 'Promessa técnica do anúncio. Só use se a ficha confirmar.' },
  { codigo: 'oferta_nao_verificada', gravidade: 'aviso', re: /(ultimas? unidades|so hoje|acaba hoje|frete gratis|desconto|promocao|\d+\s?%\s?off|oferta imperdivel)/, mensagem: 'Oferta ou urgência: o preço e a condição precisam bater com o anúncio.' },
];

const NUMEROS: Record<string, number> = {
  dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11,
  doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18,
  dezenove: 19, vinte: 20,
};

/** Quantidades citadas no texto, por algarismo ou por extenso. "um" e "uma" não contam (artigo). */
export function numerosCitados(texto: string): { n: number; trecho: string }[] {
  const t = normalizar(texto)
    .replace(/r\$\s?\d+([.,]\d+)?/g, ' ')
    .replace(/\d+\s?%/g, ' ');
  const out: { n: number; trecho: string }[] = [];
  const re = /\b\d+\b|\b[a-z]+\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const w = m[0];
    if (/^\d+$/.test(w)) out.push({ n: Number(w), trecho: w });
    else if (w in NUMEROS) out.push({ n: NUMEROS[w], trecho: w });
  }
  return out;
}

const RE_MEDIDA = /\b\d+([.,]\d+)?\s?(cm|mm|m|l|ml|kg|g|litros?|centimetros?)\b|\b\d+\s?x\s?\d+\b/i;
const RE_ABRIR = /\b(lifts?|opens?|removes?|takes? off|lifting|opening)\b[^.\n]{0,40}\b(lid|lids|cover)\b|\b(levanta|levantar|abre|abrir|tira|tirar)\b[^.\n]{0,25}\btampa/i;

function contem(textoNorm: string, frase: string): boolean {
  const f = normalizar(frase).trim();
  return f.length > 1 && textoNorm.includes(f);
}

/** "Loja oficial", "representante da marca": o contrato de criadora não dá esse vínculo. */
const RE_VINCULO_OFICIAL = /\b(loja|site|distribuidor\w*|representante|revendedor\w*|parceir\w*|embaixador\w*)\s+(oficial|autorizad\w+)\b|\b(representante|distribuidor\w*|revendedor\w*)\s+d[aeo]\b/;

function checarRegras(texto: string, ficha: FichaProduto | undefined, out: Achado[], op?: OpcoesVerificacao): void {
  const t = normalizar(texto);
  for (const r of REGRAS) {
    const m = t.match(r.re);
    if (m) out.push({ codigo: r.codigo, gravidade: r.gravidade, mensagem: r.mensagem, trecho: m[0] });
  }
  const autorizadas = op?.marcasAutorizadas;
  const vinculo = t.match(RE_VINCULO_OFICIAL);
  if (vinculo) {
    for (const m of autorizadas ?? []) {
      if (citaMarca(t, m.nome)) {
        out.push({ codigo: 'vinculo_oficial', gravidade: 'bloqueio', mensagem: `Ter contrato com a ${m.nome} não faz de você loja oficial nem representante. Não diga isso.`, trecho: vinculo[0] });
        break;
      }
    }
  }
  if (!ficha) return;
  for (const a of ficha.alegacoesDoAnuncio) {
    if (contem(t, a)) out.push({ codigo: 'alegacao_do_anuncio', gravidade: 'bloqueio', mensagem: `Alegação do anúncio que o vídeo não repete: "${a}".`, trecho: a });
  }
  const proibidas = new Map<string, string>();
  for (const marca of ficha.marcasNaoCitar) proibidas.set(norm(marca), marca);
  if (ficha.marca?.trim()) proibidas.set(norm(ficha.marca), ficha.marca.trim());
  for (const [k, marca] of proibidas) {
    if (!k || marcaAutorizada(marca, autorizadas)) continue;
    if (citaMarca(t, marca)) {
      out.push({ codigo: 'marca', gravidade: 'bloqueio', mensagem: `Não citar a marca "${marca}".`, trecho: marca });
    }
  }
  for (const item of ficha.naoVemNoKit) {
    if (contem(t, item)) out.push({ codigo: 'item_fora_do_kit', gravidade: 'aviso', mensagem: `"${item}" não vem no kit. Não pedir nem mostrar.`, trecho: item });
  }
}

function checarQuantidade(texto: string, ficha: FichaProduto | undefined, out: Achado[]): void {
  const citados = numerosCitados(texto);
  if (citados.length === 0) return;
  if (!ficha || ficha.pecas.length === 0) {
    out.push({ codigo: 'quantidade_sem_ficha', gravidade: 'aviso', mensagem: 'Há número no texto, mas o produto não tem ficha para conferir.', trecho: citados.map((c) => c.trecho).join(', ') });
    return;
  }
  const ok = new Set(quantidadesPermitidas(ficha));
  for (const c of citados) {
    if (!ok.has(c.n)) {
      out.push({ codigo: 'quantidade_diferente', gravidade: 'bloqueio', mensagem: `O número ${c.n} não bate com a ficha (permitidos: ${[...ok].join(', ')}). Sem número também é aceito.`, trecho: c.trecho });
    }
  }
}

function extrairFala(prompt: string): string | null {
  const m = prompt.match(/says?[^"\n]*"([^"]+)"/i);
  return m ? m[1] : null;
}

export function verificarTexto(texto: string, tipo: TipoTexto, ficha?: FichaProduto, op?: OpcoesVerificacao): Achado[] {
  const out: Achado[] = [];
  if (!texto.trim()) return out;
  if (tipo === 'prompt') {
    checarRegras(texto, ficha, out, op);
    const medida = texto.match(RE_MEDIDA);
    if (medida) {
      out.push({ codigo: 'medida_em_numero', gravidade: 'bloqueio', mensagem: 'Medida em número no prompt vira texto na tela do vídeo. Use comparação (ex.: "do tamanho de um prato raso").', trecho: medida[0] });
    }
    const abrir = texto.match(RE_ABRIR);
    if (abrir) {
      out.push({
        codigo: 'abrir_produto',
        gravidade: ficha && ficha.interiorConhecido ? 'aviso' : 'bloqueio',
        mensagem: 'A personagem abre o produto. Se o anúncio não mostra o interior, o Flow inventa (comida, cor errada).',
        trecho: abrir[0],
      });
    }
    if (/LOCKED PRODUCT SHOT/i.test(texto)) {
      out.push({ codigo: 'camera_travada', gravidade: 'aviso', mensagem: 'Câmera travada deixa a personagem rígida. Prefira o prompt natural.', trecho: 'LOCKED PRODUCT SHOT' });
    }
    const fala = extrairFala(texto);
    if (fala) {
      const sub: Achado[] = [];
      checarQuantidade(fala, ficha, sub);
      for (const a of sub) out.push({ ...a, mensagem: `Na fala: ${a.mensagem}` });
      if (fala.trim().split(/\s+/).length > 24) {
        out.push({ codigo: 'fala_longa', gravidade: 'aviso', mensagem: 'Fala com mais de 24 palavras não cabe em 8 segundos.', trecho: fala.slice(0, 40) });
      }
    }
    return out;
  }
  checarRegras(texto, ficha, out, op);
  checarQuantidade(texto, ficha, out);
  if (tipo === 'fala' && texto.trim().split(/\s+/).length > 24) {
    out.push({ codigo: 'fala_longa', gravidade: 'aviso', mensagem: 'Fala com mais de 24 palavras não cabe em 8 segundos.', trecho: texto.slice(0, 40) });
  }
  return out;
}

export interface ResumoAchados {
  bloqueios: number;
  avisos: number;
  liberado: boolean;
}

export function resumir(achados: Achado[]): ResumoAchados {
  const bloqueios = achados.filter((a) => a.gravidade === 'bloqueio').length;
  const avisos = achados.length - bloqueios;
  return { bloqueios, avisos, liberado: bloqueios === 0 };
}
