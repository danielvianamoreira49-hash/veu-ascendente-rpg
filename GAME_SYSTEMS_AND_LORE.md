# Véu Ascendente — Sistemas, narrativa e arquitetura

## Objetivo de design

A direção de referência é um RPG mobile de fantasia com progressão de personagem, coleção de companheiros, mundos distintos, chefes, atividades individuais e sistemas de guilda. **Gema do Destino** foi usado como referência de alto nível para a variedade de sistemas e para a organização de atividades; o projeto mantém sua própria história, nomes, interface, regras, arte e implementação.

Véu Ascendente permanece um jogo 2D pixel art, mobile-first e offline-first. Os sistemas sociais são simulados por NPCs identificados: não há chat, jogadores reais, matchmaking ou sincronização em nuvem nesta versão.

## Arquitetura atual

| Módulo | Responsabilidade |
|---|---|
| `src/main.ts` | Inicialização Phaser, arena, combate, HUD, eventos de progresso, menus, recompensas e telas de sistemas. |
| `src/data.ts` | Dados estáticos de mundos, chefes, habilidades, companheiros, equipamentos e guildas. |
| `src/missions.ts` | Catálogo de missões, tipos de progresso, datas locais de renovação, validação e desbloqueio de capítulos. |
| `src/save.ts` | Save v5, migração de v4/v3 e versões antigas, sanitização e importação/exportação. |
| `index.html` | Estrutura base e navegação primária mobile. |
| `src/style.css` | HUD, navegação, painéis, missões, capítulos e layouts responsivos. |

### Caminho do progresso de missão

1. O combate ou uma ação de guilda emite um evento: eliminações, XP, habilidade, onda, chefe, raid ou doação.
2. `recordQuestEvent()` encaminha o evento para `recordMissionProgress()`.
3. O catálogo valida categoria, mundo, chefe e vínculo com guilda; cada objetivo tem um identificador estável.
4. A interface calcula progresso e só apresenta o resgate quando o alvo é atingido.
5. `claimMission()` e `claimStoryChapter()` registram o resgate antes de entregar a recompensa, impedindo resgate duplicado.
6. O estado é gravado no save v5 local.

### Renovação de tarefas

- **Diárias:** renovam à meia-noite, usando a data local do dispositivo.
- **Semanais:** renovam na segunda-feira, usando o calendário local.
- **Guilda:** seguem o ciclo semanal e só recebem progresso enquanto o jogador pertence a uma guilda.
- **Mundo e história:** são permanentes e ficam salvas até o objetivo/resgate.
- Trocas de período removem apenas progresso e resgates dos ciclos correspondentes; capítulos e missões permanentes não são apagados.

## Quadro de expedições

### Diárias
- Derrote 15 criaturas.
- Acumule 300 XP.
- Use habilidades quatro vezes.
- Alcance a onda 5.

### Semanais
- Derrote 120 criaturas.
- Derrote três chefes.
- Conclua duas raids.
- Alcance a onda 20.

### Guilda
- Derrote 60 criaturas enquanto membro.
- Derrote um chefe para a ordem.
- Faça duas doações ao salão.

### Mundo
Cada região possui objetivos permanentes próprios:
- Floresta das Almas: criaturas da floresta e Guardião das Raízes.
- Abismo Cristalino: criaturas cristalinas e Colosso Cristalino.
- Templo das Cinzas: criaturas das cinzas e Rainha das Cinzas.
- Dimensão do Eclipse: criaturas dimensionais e Soberano do Eclipse.

Missões de chefe podem avançar em encontros de onda ou em raids solo, desde que o chefe e o mundo selecionado correspondam ao objetivo.

## História: Crônicas do Éter

Há muito tempo, quatro selos mantinham o mundo unido. Quando o primeiro se partiu, uma luz atravessou a Floresta das Almas e despertou criaturas que dormiam sob as raízes. O protagonista é um viajante marcado por uma centelha do Éter. Lira, uma exploradora, acredita que essa centelha pode seguir os rastros dos antigos Vigias e revelar por que o mundo está se desfazendo.

### Capítulo I — O Chamado sob as Raízes
Lira encontra o viajante junto a um monólito rachado. As raízes sussurram o nome do Primeiro Vigia. A trilha leva ao Guardião das Raízes, que protege um fragmento antigo do Véu. Ao vencer, o jogador encontra um mapa de luz e o símbolo de uma cidade submersa.

### Capítulo II — Memórias sob o Cristal
Nix, mensageira das marés, conduz o jogador ao Abismo Cristalino. Os cristais guardam memórias de quem tocou o Éter. O Colosso Cristalino e a Serpente do Vazio guardam lembranças que revelam a existência de quatro selos.

### Capítulo III — A Coroa das Cinzas
No Templo das Cinzas, Oren explica que a Rainha tentou reconstruir um selo usando o próprio coração. A chama da tentativa fracassada alimenta a fenda. Ao derrotá-la, o jogador descobre que a Rainha tentava impedir a passagem de algo que vinha do outro lado.

### Capítulo IV — Além do Último Limiar
A Dimensão do Eclipse é a cicatriz de um mundo quase destruído. Draven, antigo Vigia, guarda o último selo porque teme que o Éter consuma tudo caso a prisão seja rompida. Derrotá-lo estabiliza o Véu, mas deixa fragmentos para uma nova era.

Os capítulos seguintes são revelados após concluir e resgatar o capítulo anterior. Cada capítulo tem objetivos próprios e uma recompensa final.

## Guildas e ordens

As guildas são ordens locais com membros NPC explicitamente marcados. Os recursos são locais e não simulam chat ou conexão com outros jogadores.

- **Salão:** níveis 1–5; subir de nível consome prestígio e concede experiência à ordem.
- **Doações:** até três por dia; cada doação custa 150 moedas e gera 100 de prestígio e 45 XP da ordem.
- **Biblioteca Astral:** até cinco níveis; cada nível concede +1,5% de XP.
- **Muralha dos Guardiões:** até cinco níveis; cada nível concede +2% de vida e defesa.
- **Oficina do Éter:** até cinco níveis; cada nível concede +1,5% de ataque.
- **Missões da ordem:** objetivos semanais de combate, chefes e doações; concedem recompensas individuais e XP da guilda.

O progresso do salão e das pesquisas fica salvo localmente. Ao sair, o vínculo com a guilda é removido; o perfil de contribuição e pesquisas é preservado neste modelo offline.

## Layout mobile

A barra principal foi reduzida a cinco destinos consistentes:
1. Herói
2. Missões
3. Guilda
4. Mundos
5. Mais

O quadro de missões usa abas para Diárias, Semanais, Guilda, Mundo e História. O painel Mais reúne inventário, habilidades, companheiros, raids, crônicas e ajustes. As informações extensas ficam em painéis com rolagem vertical, mantendo os destinos principais visíveis.

## Limites conhecidos e próximos passos

- A referência inspirou categorias e variedade, mas a implementação não replica sistemas proprietários nem utiliza seus assets.
- A V1/V2 continua offline; guildas não são multiplayer real.
- O mapa ainda utiliza arena e decoração procedural em várias áreas.
- Ainda faltam spritesheets próprios de inimigos/chefes, tilesets de cada bioma, ícones e efeitos finais.
- O calendário usa a hora local do dispositivo; não há validação de relógio por servidor.
- O roteiro completo de testes está em `TEST_PLAN.md`; testes em aparelho Android físico ainda são necessários.

## Como validar

Executar `npm ci` e `npm run build`; abrir no mobile e verificar o fluxo completo em `TEST_PLAN.md`. Testar migração de save v4, renovação de ciclos, resgate único, ações de guilda e capítulos bloqueados/desbloqueados.
