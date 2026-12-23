# V2 Art Integration — Véu Ascendente

## Objetivo desta entrega

Integrar a arte original já existente ao jogo sem substituir nem quebrar a V1. Esta etapa foi isolada na branch `v2/artwork-integration`.

## Asset integrado

- **Arquivo:** `public/assets/sprites/player/hero-base.png`
- **Formato:** PNG RGBA com transparência.
- **Grade:** 4 colunas × 4 linhas.
- **Frame:** 32 × 32 pixels.
- **Total:** 16 frames.
- **Origem:** arte original gerada para o projeto e adaptada para spritesheet.

## Mapeamento dos frames

| Linha | Frames | Uso na V2 |
|---|---:|---|
| 1 | 0–3 | Movimento frontal |
| 2 | 4–7 | Movimento lateral |
| 3 | 8–11 | Impulso / dash |
| 4 | 12–15 | Movimento de costas |

O jogo usa `Phaser.Loader.spritesheet` e registra as animações `hero-front`, `hero-side`, `hero-dash` e `hero-back`. A direção lateral é espelhada para cobrir esquerda e direita.

## Integração técnica

- O asset é carregado em `VeilScene.preload()` com frames 32×32 e ampliado por escala de pixel art no Phaser.
- As animações são registradas em `VeilScene.create()`.
- O estado de movimento escolhe a animação.
- O dash ativa a sequência dedicada de impulso.
- A arma equipada é renderizada numa camada superior ao sprite.
- O fallback geométrico da V1 permanece disponível se o spritesheet não carregar.
- O workflow Android também roda na branch `v2/**`, gerando um artefato de teste sem publicar automaticamente uma Release estável.

## Direção de arte a partir do material já produzido

As artes promocionais criadas anteriormente servem como referências de paleta, atmosfera, identidade do protagonista, enquadramento de chefes e hierarquia de interface. Elas não devem ser tratadas como screenshots reais nem usadas como assets de gameplay.

## Ainda necessário para uma V2 visualmente completa

1. Cinco spritesheets de evolução do protagonista (níveis 60, 120, 180, 240 e 300), mantendo tamanho de frame e âncoras consistentes.
2. Spritesheets próprios para os cinco chefes, incluindo idle, movimento, telegráfico, ataque e derrota.
3. Famílias de inimigos por bioma, com direções e ciclos de movimento.
4. Animações de ataque específicas por família de arma.
5. Efeitos dedicados para Chama, Tempestade e Astral, além de impacto, crítico, escudo e cura.
6. Ícones consistentes para habilidades, equipamentos, relíquias e menus.
7. Tilesets e elementos de cenário finalizados para os quatro biomas.
8. Revisão manual de alinhamento, transparência, frames duplicados e fluidez de cada sheet.

## Critério de aceitação desta etapa

- [x] Asset original adaptado para grade consistente 4×4.
- [x] Asset copiado para a pasta pública do Vite.
- [x] Phaser carrega o spritesheet durante o preload.
- [x] Quatro animações são registradas.
- [x] Movimento escolhe a animação apropriada.
- [x] Dash aciona a sequência dedicada.
- [x] Arma desenhada acima do personagem.
- [x] Fallback da V1 preservado.
- [x] Build CI da branch V2 concluído (GitHub Actions run `51413771349`).
- [ ] Teste visual em aparelho Android físico.

Esta integração é um **marco alpha da V2**, não uma declaração de conclusão do pacote artístico.
