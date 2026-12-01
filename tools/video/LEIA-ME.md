# Montagem de vídeos (ffmpeg + Pillow)

Scripts usados para montar os vídeos da Vitrine. Dependências: ffmpeg, Python 3, Pillow, fonte DejaVu Sans Bold.

- `mont.py`: montagem simples (clip de 8 s + gancho na capa + marca d'água + fechamento claro com a foto real).
- `mont2.py`: montagem com fechamento persuasivo (foto grande, fundo escuro quente, botão laranja pulsante com ícone de carrinho, setas, 4,5 s). Função `build2(key, clip, foto, crop, hook, headline, sub, out)`.

Regras de uso: ver `docs/PROMPT-VIDEO-NATURAL.md`. Os arquivos intermediários ficam na pasta de trabalho, não no repositório.
