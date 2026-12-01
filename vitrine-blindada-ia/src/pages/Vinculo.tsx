import { useEffect, useMemo, useState } from 'react';
import { Card, CopyButton, Empty, Field, PageHead, ProductPicker, fmtDate } from '../components/ui';
import { all, put, uid } from '../db';
import { isReceipt, linkCheck, lookAlikes, receiptNotes } from '../engine/vinculo';
import { useStore } from '../store';
import type { ValidationRecord } from '../types';

const MSG = {
  igual: { cls: 'ok', text: 'Os nomes batem.' },
  parecido: { cls: 'tag warn', text: 'Os nomes são parecidos, mas não iguais. Confira tamanho, quantidade e versão antes de publicar.' },
  diferente: { cls: 'blocked', text: 'O produto vinculado NÃO parece ser o mesmo do vídeo. Não publique assim.' },
  vazio: { cls: 'muted', text: 'Cole o nome do produto que está vinculado no anúncio.' },
} as const;

export default function Vinculo() {
  const { products, toast } = useStore();
  const [pid, setPid] = useState<string>('');
  const [videoName, setVideoName] = useState('');
  const [linked, setLinked] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [confirmSimilar, setConfirmSimilar] = useState(false);
  const [receipts, setReceipts] = useState<ValidationRecord[]>([]);
  const product = products.find((p) => p.id === pid);
  const videoProduct = product ? product.listingTitle?.trim() || product.name : '';
  const check = useMemo(() => linkCheck(videoProduct, linked), [videoProduct, linked]);
  const similar = useMemo(() => (product ? lookAlikes(product, products) : []), [product, products]);

  const load = async () => setReceipts((await all<ValidationRecord>('validations')).filter((v) => isReceipt(v.notes)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  useEffect(() => {
    void load();
  }, []);

  const needsExtra = check.status === 'parecido';
  const canSave = !!product && check.status !== 'vazio' && check.status !== 'diferente' && confirm && (!needsExtra || confirmSimilar);

  async function save() {
    if (!product || !canSave) return;
    const now = new Date().toISOString();
    const rec: ValidationRecord = {
      id: uid('vin'),
      publishedAt: now.slice(0, 10),
      productId: product.id,
      productName: product.name,
      appLevel: product.gate?.level ?? 'sem_analise',
      outcome: 'pendente',
      notes: receiptNotes({ videoProduct, linkedProduct: linked.trim(), status: check.status, lookAlikes: similar.map((s) => s.name), videoName: videoName.trim() || undefined, confirmedAt: now }),
      createdAt: now,
    };
    await put('validations', rec);
    toast('Recibo de conferência salvo.');
    setConfirm(false);
    setConfirmSimilar(false);
    setLinked('');
    setVideoName('');
    await load();
  }

  const lineToLink = product ? `Produto a vincular: ${videoProduct}${product.specs ? ` (${product.specs.split('\n')[0]})` : ''}` : '';

  return (
    <>
      <PageHead title="Conferência de vínculo" sub="Antes de publicar: o produto vinculado tem que ser o mesmo que aparece no vídeo." />
      <div className="grid2">
        <div className="stack">
          <Card title="1. Qual produto aparece no vídeo?">
            <ProductPicker value={pid || undefined} onChange={(id) => { setPid(id); setConfirm(false); setConfirmSimilar(false); }} />
            <Field label="Nome do arquivo do vídeo (opcional)">
              <input value={videoName} onChange={(e) => setVideoName(e.target.value)} placeholder="ex.: constilivre_1.mp4" />
            </Field>
            {product && (
              <>
                <p className="hint">Anote este texto ao lado do vídeo:</p>
                <pre className="rules">{lineToLink}</pre>
                <CopyButton text={lineToLink} />
              </>
            )}
          </Card>
          {product && (
            <Card title="2. Qual produto você vinculou no anúncio?">
              <Field label="Cole o título do produto que está vinculado" hint="Abra o anúncio no TikTok Shop e copie o nome exato.">
                <input value={linked} onChange={(e) => { setLinked(e.target.value); setConfirm(false); setConfirmSimilar(false); }} placeholder="Título do produto vinculado" />
              </Field>
              <p className={MSG[check.status].cls}>{MSG[check.status].text}</p>
              {check.status === 'diferente' && check.onlyLinked.length > 0 && <p className="sm muted">Palavras só do vínculo: {check.onlyLinked.join(', ')}. Palavras só do vídeo: {check.onlyVideo.join(', ')}.</p>}
            </Card>
          )}
        </div>
        <div className="stack">
          {product && similar.length > 0 && (
            <Card title="Atenção: produtos parecidos na sua conta">
              <p className="note">Estes produtos podem ser confundidos com o do vídeo na hora de vincular:</p>
              <ul>{similar.map((s) => <li key={s.id}><b>{s.name}</b></li>)}</ul>
              <p className="hint">Confira o nome inteiro, não só o começo.</p>
            </Card>
          )}
          {product && (
            <Card title="3. Confirmar">
              <label className="check">
                <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> Conferi que o produto vinculado é o mesmo do vídeo.
              </label>
              {needsExtra && (
                <label className="check">
                  <input type="checkbox" checked={confirmSimilar} onChange={(e) => setConfirmSimilar(e.target.checked)} /> Vi que os nomes são parecidos e conferi tamanho, quantidade e versão.
                </label>
              )}
              <button type="button" className="btn primary" disabled={!canSave} onClick={save}>Salvar recibo de conferência</button>
              <p className="hint">
                O recibo registra o que o app mostrou e o que você confirmou. Ele ajuda você a se organizar. Não é prova perante o TikTok, e a ferramenta não garante aprovação nem
                evita punição da plataforma. A publicação e o vínculo são sempre feitos por você.
              </p>
            </Card>
          )}
          <Card title="Últimos recibos">
            {!receipts.length && <Empty>Nenhum recibo ainda.</Empty>}
            {receipts.slice(0, 10).map((r) => (
              <details key={r.id} className="chk-item">
                <summary>
                  {fmtDate(r.createdAt)} · {r.productName}
                </summary>
                <pre className="rules">{r.notes}</pre>
              </details>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}
