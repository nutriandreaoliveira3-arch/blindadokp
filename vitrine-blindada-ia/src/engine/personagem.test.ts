import { describe, expect, it } from 'vitest';
import { LUA_DA_DEDA, blocoFixo, montarPromptVideo, personagemOuPadrao, verificarFala } from './personagem';

describe('personagem', () => {
  it('sem cadastro usa a Lua da Deda', () => {
    expect(personagemOuPadrao(undefined).nome).toBe('Lua da Deda');
  });

  it('o bloco fixo traz rosto, mãos francesinha sem joia, voz e cenário', () => {
    const b = blocoFixo(LUA_DA_DEDA);
    expect(b).toContain('olhos azuis');
    expect(b).toContain('francesinha');
    expect(b).toContain('Sem anéis');
    expect(b).toContain('Voz feminina brasileira');
    expect(b).toContain('Sem texto');
  });

  it('o prompt junta bloco fixo, fala, produto e regra de silêncio final', () => {
    const p = montarPromptVideo(LUA_DA_DEDA, { fala: 'Oi, eu sou a Lua da Deda.', enquadramento: 'cintura', produto: 'Sandália preta com friso dourado' });
    expect(p).toContain('exatamente como está');
    expect(p).toContain('"Oi, eu sou a Lua da Deda."');
    expect(p).toContain('Sandália preta com friso dourado');
    expect(p).toContain('cintura para cima');
    expect(p).toContain('fica em silêncio');
    expect(p).toContain('O cenário não muda');
  });

  it('o prompt sem produto não inventa produto', () => {
    const p = montarPromptVideo(LUA_DA_DEDA, { fala: 'Oi.', enquadramento: 'aberto' });
    expect(p).not.toContain('O produto apresentado');
  });

  it('a fala não pode ter aspas duplas soltas que quebrem o prompt', () => {
    const p = montarPromptVideo(LUA_DA_DEDA, { fala: 'Oi "gente"', enquadramento: 'aberto' });
    expect(p).toContain('"Oi gente"');
  });

  it('bloqueia depoimento de uso', () => {
    for (const t of ['Eu uso esse creme todo dia.', 'Eu testei e amei.', 'Mudou minha pele.']) {
      const r = verificarFala(t);
      expect(r.some((a) => a.codigo === 'depoimento' && a.gravidade === 'bloqueio')).toBe(true);
    }
  });

  it('as falas de abertura e fechamento prontas passam sem bloqueio', () => {
    for (const t of [...LUA_DA_DEDA.aberturas, ...LUA_DA_DEDA.fechamentos]) {
      expect(verificarFala(t).filter((a) => a.gravidade === 'bloqueio')).toEqual([]);
    }
  });

  it('avisa palavra fora do tom da marca', () => {
    const r = verificarFala('Olha esse achadinho imperdível.');
    expect(r.filter((a) => a.codigo === 'tom').length).toBeGreaterThan(0);
  });

  it('continua aplicando as regras de conformidade do verificador (número de quantidade)', () => {
    const r = verificarFala('Vem com 12 peças no kit.');
    expect(r.length).toBeGreaterThan(0);
  });
});
