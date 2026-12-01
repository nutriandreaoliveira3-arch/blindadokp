# Plano: Ficha de Produto Verificada (para a Vitrine Blindada)

Origem: linha Casa (30/11 a 01/12/2026). Um único kit de panelas gerou conflitos de contagem, de modelo, de variante, de itens inventados e de promessas. O problema não é o vídeo. É não haver uma fonte da verdade do produto.

## Conflitos vistos
| Conflito | Exemplo real |
|---|---|
| Fontes que se contradizem | Banner (puxador em Y), live (botão cilíndrico), imagem melhorada pelo Flow, descrição do anúncio |
| Contagem | Potes: 15 vistos, 16 no anúncio. Panelas: 5 na lista, 6 no anúncio. 4 tampas, não 5 |
| Variante | Anúncio vende Dourado, Marrom e Creme |
| Itens inventados ou lidos errado pelo Flow | Suporte de madeira (enfeite), "copo" (era a leiteira), apoios pretos (de outro anúncio) |
| Interior desconhecido | Flow desenha comida ou cor errada ao abrir |
| Promessas do anúncio | Hermético, antiaderente, menos óleo, não libera resíduos |
| Medida vazando na tela | "9cm", "10x14" escritos no vídeo |
| Retrabalho e crédito | Flow apaga os vídeos, mescla errada gera vídeo errado |

## Solução em 4 peças
1. **Ficha de Produto Verificada (a fonte da verdade).** Uma ficha por produto, preenchida colando a descrição do anúncio e anexando as fotos. O que não está na ficha não entra no vídeo.
2. **Gerador a partir da ficha.** Os prompts de mescla e de vídeo, a fala, o fechamento e a legenda saem da ficha. Ninguém digita peça nem medida.
3. **Verificador determinístico (sem IA).** Antes de copiar um prompt, fala ou legenda, o app confere contra a ficha e contra a lista de proibidos. Bloqueia e explica.
4. **Conferência de vínculo ampliada (já existe).** Passa a checar variante (cor, tamanho), quantidade e se a foto do fechamento é do anúncio. Salva o recibo.

## Modelo da ficha
```ts
type Evidencia = 'anuncio' | 'live' | 'ia' | 'usuario';
interface FichaProduto {
  produtoId: string;
  tituloOficial: string;
  variante: string;                       // ex.: Creme (existem Dourado, Marrom, Creme)
  pecas: { nome: string; qtd: number; tamanhoPorComparacao?: string; temTampa?: boolean }[];
  naoVemNoKit: string[];                  // o que o Flow inventa: suporte de madeira, apoios...
  alegacoesDoAnuncio: string[];           // não repetir no vídeo
  interiorConhecido: boolean;             // false = a personagem não abre o produto
  marca: 'nao_citar';
  referencias: { arquivo: string; evidencia: Evidencia; nota: string }[];
  confianca: 'verde' | 'amarelo' | 'vermelho';
  verificadoEm: string;
}
```
Regra da confiança: verde só com lista de peças tirada do anúncio e pelo menos uma foto real do anúncio. A imagem melhorada pelo Flow ('ia') nunca vale como foto do fechamento.

## O verificador (deterministico e testável com vitest)
- Lista de proibidos: hermético, à prova de vazamento, antiaderente, sem óleo, economia de energia, não descasca, sem resíduos, trata, cura, previne, emagrece, e as alegações cadastradas na ficha.
- Número na fala ou legenda tem que bater com a ficha. Sem número é sempre aceito.
- Medida em algarismo no prompt do vídeo: bloqueia (vira texto na tela). Converte para comparação.
- Prompt com "abrir" ou "levantar a tampa" quando `interiorConhecido` for false: bloqueia.
- Marca no texto: bloqueia.

## Checklist pós-geração (por vídeo)
Fala certa, peças contadas, nada a mais, nada a menos, sem texto na tela, produto fechado, tamanho plausível, rótulo de IA. Cada vídeo ganha um status (aprovado ou descartado) com o motivo, e isso vira histórico.

## Fases
1. **Fase 1, o mais barato e o que mais evita erro:** ficha + verificador de fala, legenda e prompt.
2. **Fase 2:** gerador de prompts a partir da ficha + checklist pós-geração + vínculo ampliado.
3. **Fase 3 (opcional):** conferência por visão de IA, comparando um quadro do vídeo com a ficha e apontando itens a mais ou a menos. Mostra só um alerta, quem decide é a pessoa.

## Limites
O app não prova que o produto é igual. Ele registra a evidência e bloqueia os erros conhecidos. A ficha precisa de uma pessoa que confira com o anúncio. Regras oficiais do TikTok ainda precisam ser coladas (texto) na base de regras.
