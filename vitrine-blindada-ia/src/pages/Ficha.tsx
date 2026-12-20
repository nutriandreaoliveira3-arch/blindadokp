import { useMemo, useState } from 'react';
import { Card, CopyButton, Field, PageHead, ProductPicker } from '../components/ui';
import { FICHAS_MODELO, confiancaDaFicha, fichaVazia, resumoDaFicha, type Evidencia, type FichaProduto, type PecaFicha, type RefFicha } from '../engine/ficha';
import { marcaAutorizada } from '../engine/marcas';
import { montarPromptVideo, personagemOuPadrao, verificarFala, type Enquadramento } from '../engine/personagem';
import { verificarTexto, type TipoTexto } from '../engine/verificador';
import { useStore } from '../store';

const EVIDENCIAS: [Evidencia, string][] = [
  ['anuncio', 'Foto real do anúncio'],
  ['live', 'Print da live'],
  ['ia', 'Imagem melhorada pela IA'],
  ['usuario', 'Foto do usuário'],
];
const TIPOS: [TipoTexto, string][] = [
  ['fala', 'Fala'],
  ['legenda', 'Legenda'],
  ['prompt', 'Prompt de vídeo'],
];
const COR = { verde: 'ok', amarelo: 'tag warn', vermelho: 'blocked' } as const;
const NOME = { verde: 'Confiança verde', amarelo: 'Confiança amarela', vermelho: 'Confiança vermelha' } as const;

const linhas = (s: string) => s.split('\n');
const limpa = (l: string[]) => l.map((x) => x.trim()).filter(Boolean);

export default function Ficha() {
  const { products, saveProduct, toast, settings, go } = useStore();
  const [pid, setPid] = useState('');
  const [f, setF] = useState<FichaProduto>(fichaVazia());
  const [modelo, setModelo] = useState('');
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<TipoTexto>('fala');
  const [fala, setFala] = useState('');
  const [enquad, setEnquad] = useState<Enquadramento>('cintura');
  const [acao, setAcao] = useState('');
  const product = products.find((p) => p.id === pid);
  const pers = personagemOuPadrao(settings.personagem);
  const achadosFala = useMemo(() => verificarFala(fala, f, { marcasAutorizadas: settings.marcasAutorizadas }), [fala, f, settings.marcasAutorizadas]);
  const nomeProduto = [f.tituloOficial, f.variante].map((x) => x?.trim()).filter(Boolean).join(' - ');
  const promptVideo = fala.trim() ? montarPromptVideo(pers, { fala, enquadramento: enquad, produto: nomeProduto, acao }) : '';
  const conf = useMemo(() => confiancaDaFicha(f), [f]);
  const achados = useMemo(() => verificarTexto(texto, tipo, f, { marcasAutorizadas: settings.marcasAutorizadas }), [texto, tipo, f, settings.marcasAutorizadas]);
  const set = (p: Partial<FichaProduto>) => setF({ ...f, ...p });
  const setPeca = (i: number, p: Partial<PecaFicha>) => set({ pecas: f.pecas.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const setRef = (i: number, p: Partial<RefFicha>) => set({ referencias: f.referencias.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  function escolher(id: string) {
    setPid(id);
    setF(products.find((p) => p.id === id)?.ficha ?? fichaVazia());
  }

  function aplicarModelo() {
    const m = FICHAS_MODELO.find((x) => x.id === modelo);
    if (!m) return;
    setF({ ...m.ficha, verificadoEm: undefined });
    toast('Modelo aplicado. Revise, marque como conferido e salve.');
  }

  async function salvar() {
    if (!product) return;
    const ficha: FichaProduto = { ...f, marca: f.marca?.trim() || undefined, naoVemNoKit: limpa(f.naoVemNoKit), alegacoesDoAnuncio: limpa(f.alegacoesDoAnuncio), marcasNaoCitar: limpa(f.marcasNaoCitar) };
    await saveProduct({ ...product, ficha, updatedAt: new Date().toISOString() });
    setF(ficha);
    toast('Ficha do produto salva.');
  }

  return (
    <>
      <PageHead title="Ficha do produto" sub="A fonte da verdade do que o vídeo pode mostrar e dizer. Confira com o anúncio antes de gerar." />
      <div className="grid2">
        <div className="stack">
          <Card title="1. Produto">
            <ProductPicker value={pid || undefined} onChange={escolher} requireGate={false} />
            {product && (
              <Field label="Modelo pronto" hint="Preenche a ficha com o que já foi levantado na produção. Revise, marque como conferido e salve.">
                <div className="row">
                  <select value={modelo} onChange={(e) => setModelo(e.target.value)}>
                    <option value="">Escolha um modelo...</option>
                    {FICHAS_MODELO.map((m) => (
                      <option key={m.id} value={m.id}>{m.rotulo}</option>
                    ))}
                  </select>
                  <button type="button" className="btn" disabled={!modelo} onClick={aplicarModelo}>Preencher com este modelo</button>
                </div>
              </Field>
            )}
          </Card>
          {product && (
            <>
              <Card title="2. Dados do anúncio">
                <Field label="Título oficial do anúncio">
                  <input value={f.tituloOficial} onChange={(e) => set({ tituloOficial: e.target.value })} />
                </Field>
                <Field label="Variante" hint="Cor, tamanho ou versão vendida. Ex.: Creme">
                  <input value={f.variante} onChange={(e) => set({ variante: e.target.value })} />
                </Field>
                <Field label="Peças do kit" hint="Tamanho por comparação, nunca em número. Ex.: do tamanho de um prato raso">
                  {f.pecas.map((p, i) => (
                    <div className="row" key={i}>
                      <input value={p.nome} placeholder="Nome da peça" onChange={(e) => setPeca(i, { nome: e.target.value })} />
                      <input type="number" min={1} value={p.qtd} style={{ width: 70 }} onChange={(e) => setPeca(i, { qtd: +e.target.value })} />
                      <input value={p.tamanho ?? ''} placeholder="Tamanho por comparação" onChange={(e) => setPeca(i, { tamanho: e.target.value })} />
                      <label className="check">
                        <input type="checkbox" checked={!!p.temTampa} onChange={(e) => setPeca(i, { temTampa: e.target.checked })} /> Tem tampa
                      </label>
                      <button type="button" className="btn" onClick={() => set({ pecas: f.pecas.filter((_, j) => j !== i) })}>Remover</button>
                    </div>
                  ))}
                  <button type="button" className="btn" onClick={() => set({ pecas: [...f.pecas, { nome: '', qtd: 1 }] })}>+ Adicionar peça</button>
                </Field>
                <Field label="O que NÃO vem no kit" hint="Um por linha. O que o Flow costuma inventar.">
                  <textarea rows={3} value={f.naoVemNoKit.join('\n')} onChange={(e) => set({ naoVemNoKit: linhas(e.target.value) })} />
                </Field>
                <Field label="Alegações do anúncio que o vídeo não repete" hint="Um por linha.">
                  <textarea rows={3} value={f.alegacoesDoAnuncio.join('\n')} onChange={(e) => set({ alegacoesDoAnuncio: linhas(e.target.value) })} />
                </Field>
                <Field label="Marca do produto" hint="Só pode ser citada na fala e na legenda se tiver contrato cadastrado em Configurações → Marcas autorizadas.">
                  <input value={f.marca ?? ''} onChange={(e) => set({ marca: e.target.value })} placeholder="Ex.: Zencial" />
                </Field>
                {f.marca?.trim() && (
                  marcaAutorizada(f.marca, settings.marcasAutorizadas) ? (
                    <p className="ok sm">Marca autorizada na sua conta. Pode falar e escrever o nome. Não diga "loja oficial" nem "representante".</p>
                  ) : (
                    <p className="blocked sm">
                      Marca sem contrato cadastrado: o nome fica bloqueado na fala e na legenda.{' '}
                      <button type="button" className="btn ghost" onClick={() => go('config')}>Cadastrar em Configurações</button>
                    </p>
                  )
                )}
                <Field label="Marcas que não podem ser citadas" hint="Uma por linha.">
                  <textarea rows={2} value={f.marcasNaoCitar.join('\n')} onChange={(e) => set({ marcasNaoCitar: linhas(e.target.value) })} />
                </Field>
                <label className="check">
                  <input type="checkbox" checked={f.interiorConhecido} onChange={(e) => set({ interiorConhecido: e.target.checked })} /> Interior do produto conhecido
                </label>
                <p className="hint">Se desmarcado, a personagem não abre o produto</p>
              </Card>
              <Card title="3. Referências">
                {f.referencias.map((r, i) => (
                  <div key={i}>
                    <div className="row">
                      <input value={r.arquivo} placeholder="Arquivo ou link" onChange={(e) => setRef(i, { arquivo: e.target.value })} />
                      <select value={r.evidencia} onChange={(e) => setRef(i, { evidencia: e.target.value as Evidencia })}>
                        {EVIDENCIAS.map(([k, l]) => (
                          <option key={k} value={k}>{l}</option>
                        ))}
                      </select>
                      <input value={r.nota} placeholder="Nota" onChange={(e) => setRef(i, { nota: e.target.value })} />
                      <button type="button" className="btn" onClick={() => set({ referencias: f.referencias.filter((_, j) => j !== i) })}>Remover</button>
                    </div>
                    {r.evidencia === 'ia' && <p className="tag warn sm">Imagem melhorada pela IA não vale como foto do anúncio</p>}
                  </div>
                ))}
                <button type="button" className="btn" onClick={() => set({ referencias: [...f.referencias, { arquivo: '', evidencia: 'anuncio', nota: '' }] })}>+ Adicionar referência</button>
              </Card>
            </>
          )}
        </div>
        <div className="stack">
          {product && (
            <>
              <Card title="Confiança da ficha">
                <p className={COR[conf.nivel]}>{NOME[conf.nivel]}</p>
                {conf.motivos.length > 0 && <ul>{conf.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}
                {f.verificadoEm && <p className="hint">Conferido com o anúncio em {new Date(f.verificadoEm).toLocaleString('pt-BR')}.</p>}
                <div className="row">
                  <button type="button" className="btn" onClick={() => set({ verificadoEm: new Date().toISOString() })}>Marcar como conferido com o anúncio</button>
                  {f.verificadoEm && <button type="button" className="btn" onClick={() => set({ verificadoEm: undefined })}>Desmarcar</button>}
                </div>
                <div className="row">
                  <button type="button" className="btn primary" onClick={salvar}>Salvar ficha</button>
                  <CopyButton text={resumoDaFicha(f)} label="Copiar resumo da ficha" />
                </div>
              </Card>
              <Card title="Verificador">
                <Field label="Tipo de texto">
                  <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoTexto)}>
                    {TIPOS.map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                </Field>
                <textarea rows={6} value={texto} placeholder="Cole aqui a fala, a legenda ou o prompt" onChange={(e) => setTexto(e.target.value)} />
                {texto.trim() && !achados.length && <p className="ok">Nenhum problema</p>}
                {achados.map((a, i) => (
                  <p key={`${a.codigo}-${i}`} className={a.gravidade === 'bloqueio' ? 'blocked sm' : 'tag warn sm'}>
                    {a.gravidade === 'bloqueio' ? '⛔' : '⚠️'} {a.mensagem}
                    {a.trecho ? ` (“${a.trecho}”)` : ''}
                  </p>
                ))}
              </Card>
              <Card title={`Prompt de vídeo com a ${pers.nome}`}>
                <p className="muted sm">
                  Junta o bloco fixo da personagem, o produto da ficha, a fala e as regras. Use a foto real do produto como primeiro quadro. Rótulo obrigatório ao postar: “{pers.rotulo}”.
                </p>
                <Field label="Fala">
                  <select value="" onChange={(e) => e.target.value && setFala(e.target.value)}>
                    <option value="">Escolher fala pronta…</option>
                    {[...pers.aberturas, ...pers.fechamentos].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <textarea rows={3} value={fala} placeholder="Escreva ou escolha a fala. Curta, até 8 segundos." onChange={(e) => setFala(e.target.value)} />
                <Field label="Enquadramento">
                  <select value={enquad} onChange={(e) => setEnquad(e.target.value as Enquadramento)}>
                    <option value="cintura">Cintura para cima (rosto grande)</option>
                    <option value="aberto">Plano aberto</option>
                  </select>
                </Field>
                <Field label="O que ela faz com o produto (opcional)">
                  <input value={acao} placeholder="Ex.: apoia a mão ao lado do produto no balcão" onChange={(e) => setAcao(e.target.value)} />
                </Field>
                {fala.trim() && !achadosFala.length && <p className="ok">Fala sem problemas</p>}
                {achadosFala.map((a, i) => (
                  <p key={`${a.codigo}-${i}`} className={a.gravidade === 'bloqueio' ? 'blocked sm' : 'tag warn sm'}>
                    {a.gravidade === 'bloqueio' ? '⛔' : '⚠️'} {a.mensagem}
                    {a.trecho ? ` (“${a.trecho}”)` : ''}
                  </p>
                ))}
                {promptVideo && <textarea rows={8} readOnly value={promptVideo} />}
                <div className="row">
                  <CopyButton text={promptVideo} label="Copiar prompt de vídeo" />
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
