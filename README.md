# Véu Ascendente — Crônicas do Éter

**RPG mobile 2D offline · V2 alpha · Phaser 3 + TypeScript + Vite + Capacitor 7**

[![Android APK](https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg/actions/workflows/android-build.yml/badge.svg)](https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg/actions/workflows/android-build.yml)

## Download Android

A versão beta Android foi compilada pelo GitHub Actions como APK de debug.

- **[Baixar APK — V2.0.0-alpha.1](https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg/releases/tag/v2.0.0-alpha.1)** (será publicado após a compilação deste commit)
- [Histórico de compilações Android](https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg/actions)
- [Release anterior da V1](https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg/releases/tag/v1.0.0-beta.1)

O APK de debug destina-se a testes e instalação manual. Não é uma versão assinada para distribuição comercial na Play Store. Em alguns Androids, será necessário permitir a instalação pelo navegador/gerenciador de arquivos.

## Funcionalidades presentes no código

### Jogabilidade e progressão
- Arena top-down com joystick virtual para toque e WASD/setas no desktop.
- Ataque automático por alcance, dano, crítico, recargas e estilos de ataque próprios para famílias de armas.
- Progressão por ondas, elites em ondas múltiplas de cinco e chefes especiais em ondas múltiplas de dez.
- Cinco chefes com padrões e telegráficos de ataque e fases.
- Progressão de nível 1 a 300.
- Seis formas: Inicial; Despertar do Éter (60); Ascensão Celestial (120); Soberano Astral (180); Avatar do Eclipse (240); Forma Transcendente (300).
- Quatro biomas com ambientação, paletas e famílias visuais de criaturas diferentes.

### Habilidades, equipamentos e coleção
- 15 habilidades em três caminhos: Chama, Tempestade e Astral.
- Oito slots de equipamento.
- Tiers C, B, A e S e aprimoramento de itens.
- Armas especiais e relíquias associadas a chefes e raids.
- Coleção de companheiros do Éter, raridades, especialidades e bônus passivos.
- Quadro de expedições com missões diárias, semanais, de guilda e de cada mundo.
- Quatro capítulos narrativos com objetivos encadeados e recompensas próprias.

### Contas globais e serviços online (fundação)
- Cadastro e login por e-mail/senha via Supabase Auth, com confirmação de e-mail.
- Perfil de jogador com nome de exibição; e-mail permanece privado.
- Save privado na nuvem por conta, com escolha explícita entre restaurar ou enviar quando existem progressos diferentes.
- Ranking global opt-in; o jogador começa fora da lista pública.
- A configuração requer projeto Supabase próprio e variáveis VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY. O jogo permanece offline enquanto não forem configuradas.
- O ranking inicial é casual: o combate ainda é calculado no cliente e não possui anti-cheat competitivo.

### Sistemas sociais e progressão de guilda offline
- Amizades NPC locais: +5% XP por amizade, limitado a dez (+50%).
- Guildas com salão evolutivo (níveis 1–5), prestígio, contribuição diária limitada e três pesquisas permanentes.
- Pesquisas da guilda: Biblioteca Astral (XP), Muralha dos Guardiões (vida/defesa) e Oficina do Éter (ataque).
- Quadro de missões semanais de guilda, com tarefas de combate e contribuição.
- Raids individuais offline, com progresso de missão.
- NPCs são simulados e identificados. Não há jogadores reais, chat, multiplayer online ou sincronização entre dispositivos nesta versão.

### Persistência e mobile
- Salvamento automático local, migração de saves v4 para v5 e importação/exportação de progresso.
- Missões diárias renovadas à meia-noite local; semanais e de guilda renovadas na segunda-feira.
- Missões de mundo e capítulos da história são permanentes e ficam salvos até o resgate.
- Interface responsiva, opções de som e efeitos.
- Assets visuais desenhados proceduralmente em Phaser Graphics. A direção é pixel-inspired; ainda não é um conjunto de spritesheets artesanais quadro a quadro.

## Executar no navegador

Requisitos: Node.js 22+, npm 10+.

```bash
npm ci
npm run dev
```

Build web:

```bash
npm run build
npm run preview
```

## Compilar APK Android localmente

Requisitos adicionais: JDK 21 e Android SDK.

```bash
npm ci
npm run android:debug
```

O comando compila a versão web, sincroniza o Capacitor e gera um APK debug em `android/app/build/outputs/apk/debug/app-debug.apk`. O script também copia o arquivo para `artifacts/`.

## GitHub Actions

O workflow `.github/workflows/android-build.yml`:
1. importa a árvore de código completa no primeiro build, se necessário;
2. instala dependências;
3. executa TypeScript e Vite;
4. sincroniza Capacitor;
5. compila o APK debug;
6. publica o APK como artefato da execução;
7. publica/atualiza a Release beta ao executar na branch `main`.

Para versões posteriores, envie uma tag `v*`; o workflow cria a Release e anexa o APK.

## Estado de validação

- [x] Código-fonte importado para a branch `main`.
- [x] Instalação de dependências no GitHub Actions.
- [x] TypeScript e Vite build.
- [x] Sincronização do Capacitor.
- [x] Compilação Android debug.
- [x] APK anexado à Release beta.
- [ ] Teste de instalação e execução em aparelho Android físico.
- [ ] Teste de desempenho em diferentes aparelhos.

A compilação concluída confirma que o projeto gera um APK; ela não substitui o teste em dispositivo físico.

## Testes visuais e segurança de dependências

- Playwright executa cenários mobile (390×844 e 360×800) e desktop; guarda screenshots, trace e relatório HTML.
- GitHub Actions instala Chromium, executa testes visuais, `npm audit --audit-level=high`, build web e APK Android.
- A geração de evidências fica disponível como artefato da execução do workflow.

Consulte `supabase/README.md` para configurar autenticação e sincronização, e `supabase/schema.sql` para as tabelas com RLS.

## Licenças

Consulte `ASSET_LICENSES.md`.


## V2 — integração artística inicial

A versão oficial em `main` incorpora a integração iniciada na branch `v2/artwork-integration`, incluindo o primeiro spritesheet original do protagonista em `public/assets/sprites/player/hero-base.png`. O sheet usa grade 4×4, com frames de 32×32 pixels, carregado pelo Phaser; o movimento alterna entre animações frontal, lateral, impulso e costas. A arma equipada é desenhada numa camada visual acima do personagem. O desenho procedural da V1 continua como fallback.

Esta é uma primeira etapa artística, não a conclusão visual da V2: as formas evoluídas, inimigos e chefes ainda precisam de spritesheets dedicados; efeitos e cenários também aguardam arte final. Consulte `V2_ART_INTEGRATION.md` para o mapa dos frames e a lista de próximos assets.

## Missões, história e guildas — expansão V2 Alpha

O catálogo e as regras estão em `src/missions.ts`; integração de eventos, telas e recompensas está em `src/main.ts`; persistência/migração do progresso fica em `src/save.ts`. Consulte `GAME_SYSTEMS_AND_LORE.md` para arquitetura, capítulos narrativos, ciclos de renovação e regras de guilda.
