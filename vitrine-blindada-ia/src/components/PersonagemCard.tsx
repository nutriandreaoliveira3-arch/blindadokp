import { useState } from 'react';
import { LUA_DA_DEDA, personagemOuPadrao, type Personagem } from '../engine/personagem';
import { useStore } from '../store';
import { Card, Field } from './ui';

const linhas = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

type Texto = 'nome' | 'perfil' | 'hashtag' | 'rotulo' | 'rosto' | 'corpo' | 'roupa' | 'cenario' | 'maos' | 'voz';
type Lista = 'aberturas' | 'fechamentos' | 'regras';

const CAMPOS: [Texto, string, number][] = [
  ['nome', 'Nome', 1],
  ['perfil', 'Bio do perfil', 1],
  ['hashtag', 'Hashtag fixa', 1],
  ['rotulo', 'Rótulo obrigatório', 1],
  ['rosto', 'Rosto e cabelo', 2],
  ['corpo', 'Corpo', 2],
  ['roupa', 'Uniforme', 2],
  ['cenario', 'Cenário fixo', 2],
  ['maos', 'Mãos', 3],
  ['voz', 'Voz', 2],
];
const LISTAS: [Lista, string][] = [
  ['aberturas', 'Falas de abertura (uma por linha)'],
  ['fechamentos', 'Falas de fechamento (uma por linha)'],
  ['regras', 'Regras da personagem (uma por linha)'],
];

/** Cadastro da personagem virtual da conta (apresentadora dos vídeos). */
export default function PersonagemCard() {
  const { settings, saveSettings, toast } = useStore();
  const [p, setP] = useState<Personagem>(personagemOuPadrao(settings.personagem));

  async function salvar() {
    const limpa: Personagem = { ...p, aberturas: linhas(p.aberturas.join('\n')), fechamentos: linhas(p.fechamentos.join('\n')), regras: linhas(p.regras.join('\n')) };
    await saveSettings({ ...settings, personagem: limpa });
    setP(limpa);
    toast('Personagem salva.');
  }

  async function restaurar() {
    await saveSettings({ ...settings, personagem: undefined });
    setP(LUA_DA_DEDA);
    toast('Personagem restaurada para a Lua da Deda.');
  }

  return (
    <Card title="Personagem (apresentadora virtual)">
      <p className="muted sm">
        Ela só apresenta os produtos, nunca dá depoimento. O bloco fixo abaixo entra em todo prompt de vídeo, para rosto, mãos, voz e cenário não mudarem de um vídeo para outro. Use a opção de copiar prompt na Ficha do produto.
      </p>
      <div className="form">
        {CAMPOS.map(([k, l, rows]) => (
          <Field key={k} label={l}>
            {rows === 1 ? (
              <input value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
            ) : (
              <textarea rows={rows} value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
            )}
          </Field>
        ))}
        {LISTAS.map(([k, l]) => (
          <Field key={k} label={l}>
            <textarea rows={4} value={p[k].join('\n')} onChange={(e) => setP({ ...p, [k]: e.target.value.split('\n') })} />
          </Field>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn primary" onClick={salvar}>Salvar personagem</button>
        <button type="button" className="btn ghost" onClick={restaurar}>Restaurar Lua da Deda</button>
      </div>
    </Card>
  );
}
