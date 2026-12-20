// Marcas autorizadas: marcas com as quais a pessoa tem contrato ou autorização por escrito.
// Cada conta cadastra as suas em Configurações. Sem cadastro, toda marca é tratada como não autorizada.

export interface MarcaAutorizada {
  nome: string;
  /** Referência do contrato ou autorização. Ex.: "Programa de Criadores, assinado em 19/12/2026". */
  contrato?: string;
}

export interface OpcoesVerificacao {
  marcasAutorizadas?: MarcaAutorizada[];
}

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Texto já normalizado cita a marca como palavra inteira? */
export function citaMarca(textoNorm: string, marca: string): boolean {
  const m = norm(marca);
  return m.length > 1 && new RegExp(`(^|[^a-z0-9])${esc(m)}($|[^a-z0-9])`).test(textoNorm);
}

export function marcaAutorizada(marca: string | undefined, lista: MarcaAutorizada[] | undefined): boolean {
  const m = norm(marca ?? '');
  return !!m && (lista ?? []).some((x) => norm(x.nome) === m);
}

/** Remove vazios e repetidos, preservando a primeira grafia. */
export function limparMarcas(lista: MarcaAutorizada[]): MarcaAutorizada[] {
  const vistos = new Set<string>();
  const out: MarcaAutorizada[] = [];
  for (const x of lista) {
    const nome = x.nome.trim();
    const k = norm(nome);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    out.push({ nome, contrato: x.contrato?.trim() || undefined });
  }
  return out;
}
