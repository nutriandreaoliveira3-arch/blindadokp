import { useMemo } from 'react';
import type { FichaProduto } from '../engine/ficha';
import { verificarTexto, type TipoTexto } from '../engine/verificador';
import { useStore } from '../store';

/** Mostra os achados do verificador. Só avisa: nunca bloqueia a cópia. */
export function AvisosDoTexto({ texto, tipo, ficha }: { texto: string; tipo: TipoTexto; ficha?: FichaProduto }) {
  const { settings } = useStore();
  const achados = useMemo(() => verificarTexto(texto, tipo, ficha, { marcasAutorizadas: settings.marcasAutorizadas }), [texto, tipo, ficha, settings.marcasAutorizadas]);
  if (!achados.length) return null;
  return (
    <div className="stack">
      {achados.map((a, i) => (
        <p key={`${a.codigo}-${i}`} className={`${a.gravidade === 'bloqueio' ? 'blocked' : 'tag warn'} sm`}>
          {a.gravidade === 'bloqueio' ? '⛔' : '⚠️'} {a.mensagem}
          {a.trecho ? ` (“${a.trecho}”)` : ''}
        </p>
      ))}
    </div>
  );
}
