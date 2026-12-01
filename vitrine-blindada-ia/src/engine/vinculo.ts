// Conferência de vínculo: o produto vinculado no TikTok Shop tem que ser o mesmo do vídeo.
// A ferramenta não vê o que acontece dentro do TikTok. Esta conferência pede que a pessoa
// confirme o vínculo e guarda um recibo do que foi mostrado e confirmado.

export type LinkStatus = 'igual' | 'parecido' | 'diferente' | 'vazio';

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para', 'por', 'a', 'o', 'as', 'os', 'kit', 'un', 'mg', 'ml', 'g', 'kg']);

const SHORT_KEEP = new Set(['c', 'b', 'd', 'k']); // vitamina C, B, D, K

export function tokens(s: string): string[] {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/(\d)\s*(mg|ml|kg|g)\b/g, '$1') // 150mg, 150 mg e 150 viram 150
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => !STOP.has(t) && (t.length >= 3 || /\d/.test(t) || SHORT_KEEP.has(t)));
}

export interface LinkCheck {
  status: LinkStatus;
  shared: string[];
  onlyVideo: string[];
  onlyLinked: string[];
}

/** Compara o nome do produto do vídeo com o nome do produto vinculado no anúncio. */
export function linkCheck(video: string, linked: string): LinkCheck {
  const a = new Set(tokens(video));
  const b = new Set(tokens(linked));
  if (!a.size || !b.size) return { status: 'vazio', shared: [], onlyVideo: [...a], onlyLinked: [...b] };
  // "AlwaysFit" e "Always Fit" são a mesma marca: uma palavra também vale se aparecer colada no outro nome
  const joinedA = [...a].join('');
  const joinedB = [...b].join('');
  const inB = (t: string) => b.has(t) || (t.length >= 4 && joinedB.includes(t));
  const inA = (t: string) => a.has(t) || (t.length >= 4 && joinedA.includes(t));
  const shared = [...a].filter(inB);
  const onlyVideo = [...a].filter((t) => !inB(t));
  const onlyLinked = [...b].filter((t) => !inA(t));
  const small = Math.min(a.size, b.size);
  const union = shared.length + onlyVideo.length + onlyLinked.length;
  let status: LinkStatus;
  // igual: todas as palavras do nome mais curto aparecem no outro
  if (shared.length === small) status = 'igual';
  else if (shared.length / union >= 0.5) status = 'parecido';
  else status = 'diferente';
  return { status, shared, onlyVideo, onlyLinked };
}

export interface LookAlikeInput {
  id: string;
  name: string;
  category?: string;
  brand?: string;
}

/** Outros produtos da conta que podem ser confundidos com este (mesma categoria, mesma marca ou nome parecido). */
export function lookAlikes(product: LookAlikeInput, all: LookAlikeInput[], max = 4): LookAlikeInput[] {
  const t = new Set(tokens(product.name));
  const cat = (product.category ?? '').trim().toLowerCase();
  const brand = (product.brand ?? '').trim().toLowerCase();
  const scored = all
    .filter((p) => p.id !== product.id)
    .map((p) => {
      let score = 0;
      if (cat && (p.category ?? '').trim().toLowerCase() === cat) score += 2;
      if (brand && (p.brand ?? '').trim().toLowerCase() === brand) score += 1;
      score += tokens(p.name).filter((x) => t.has(x)).length * 2;
      return { p, score };
    })
    .filter((x) => x.score >= 2)
    .sort((x, y) => y.score - x.score)
    .slice(0, max);
  return scored.map((x) => x.p);
}

export interface ReceiptInput {
  videoProduct: string;
  linkedProduct: string;
  status: LinkStatus;
  lookAlikes: string[];
  videoName?: string;
  confirmedAt: string; // ISO
}

export const RECEIPT_TAG = '[CONFERÊNCIA DE VÍNCULO]';

/** Texto do recibo, guardado nas notas do registro de validação. */
export function receiptNotes(r: ReceiptInput): string {
  const st = { igual: 'iguais', parecido: 'parecidos (confirmado pela usuária)', diferente: 'diferentes', vazio: 'não informado' }[r.status];
  return [
    RECEIPT_TAG,
    r.videoName ? `Vídeo: ${r.videoName}` : '',
    `Produto do vídeo: ${r.videoProduct}`,
    `Produto vinculado no anúncio (informado pela usuária): ${r.linkedProduct}`,
    `Resultado da comparação: ${st}`,
    r.lookAlikes.length ? `Produtos parecidos na conta, mostrados no alerta: ${r.lookAlikes.join('; ')}` : 'Sem produtos parecidos na conta.',
    `Confirmação ativa da usuária em ${r.confirmedAt}: "Conferi que o produto vinculado é o mesmo do vídeo".`,
    'Este recibo registra o que o app mostrou e o que a usuária confirmou. Não é prova perante a plataforma.',
  ]
    .filter(Boolean)
    .join('\n');
}

export const isReceipt = (notes?: string) => !!notes && notes.startsWith(RECEIPT_TAG);
