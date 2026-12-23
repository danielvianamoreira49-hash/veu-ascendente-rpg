# Relatório de desenvolvimento — Véu Ascendente V1 offline

## Escopo desta versão

O código-fonte foi ampliado para transformar o protótipo original em um ciclo de RPG local/offline. As telas sociais são simulações locais e são identificadas como tal; nenhum jogador real ou backend online é simulado como conexão verdadeira.

## Funcionalidades presentes no código

| Área | Implementação na V1 offline |
|---|---|
| Combate | Arena top-down, joystick de toque, WASD, ataque automático, crítico, números de dano e efeitos |
| Estilos de arma | Lança perfurante de alcance longo, arma pesada de impacto em área, cajado de projétil, lâminas duplas rápidas e corte frontal para espadas/adagas |
| Ondas | Elite em múltiplos de cinco; chefe em múltiplos de dez |
| Chefes | Cinco chefes com aparência procedural, telegráficos de ataque, padrões específicos e três fases |
| Progressão | Níveis 1–300, XP crescente, moedas e um ponto de habilidade por nível |
| Evoluções | Formas nos níveis 1, 60, 120, 180, 240 e 300; silhueta, aura, ornamentos e arma mudam. Os cinco marcos disparam efeitos de ascensão e câmera |
| Mundos e monstros | Quatro biomas com paletas e famílias visuais de criaturas próprias |
| Habilidades | 15 habilidades em três caminhos, desbloqueio por nível, ranks e quatro espaços de combate |
| Equipamentos | Oito slots, tiers C/B/A/S, atributos e melhoria até R10 |
| Armas especiais | Itens associados a chefes e raids, garantidos na conclusão dos encontros correspondentes |
| Relíquias | Coleção de relíquias associadas aos chefes |
| Recrutamento | Moedas locais, probabilidades expostas e garantia S em até 30 tentativas por banner; sem compra com dinheiro real |
| Companheiros | Coleção local; companheiros únicos dão bônus passivo de atributos limitado a 20% |
| Amizades | Até dez NPCs locais; cada amizade ativa concede +5% XP, limitado a +50% |
| Guildas | Entrada, saída, contribuição e XP de guilda, com membros NPC claramente simulados |
| Raids | Cinco chefes em modo solo offline, arma e relíquia garantidas e escolha de recompensa adicional |
| Persistência | localStorage, migração, validação, salvamento de recompensa pendente, exportação e importação |
| Android | Capacitor Android e workflow de build em GitHub Actions presentes |

## Limitações importantes

1. O sistema social não é online. Não há contas, chat, jogadores reais, grupos multiplayer ou sincronização entre dispositivos.
2. As raids são desafios individuais; não há cooperação online.
3. O visual utiliza formas procedurais e primitivas desenhadas em Phaser Graphics. É uma estética pixel-inspired; ainda não equivale a spritesheets originais artesanais e animação quadro a quadro de um estúdio.
4. O APK não foi compilado nem instalado nesta sessão. O Android SDK não está instalado no ambiente de trabalho.
5. O build Vite/Phaser não foi executado com as dependências reais: a instalação via npm falhou por indisponibilidade de DNS/rede. O check de TypeScript foi feito com um shim temporário de Phaser `any`, então valida a sintaxe e a consistência interna, mas não substitui o type-check usando os tipos reais do Phaser.
6. O GitHub conectado não apresentou um repositório `veu-ascendente-rpg`, e as ferramentas disponíveis não expõem criação de repositório nem upload direto de Release binária. Nenhum repositório existente não relacionado foi alterado.

## Testes e validação realizados

- 14/14 testes automatizados de dados e persistência passaram: save inicial, limite 300, inventário vazio, validação de slot, IDs de amizades, IDs de companheiros, raid pendente, descarte de raid inválida, exportação/importação UTF-8, rejeição de importação inválida sem perda de save, migração V3→V4, contagem de habilidades/formas/chefes/mundos/tiers, referências de recompensas e taxas do recrutamento totalizando 100%.
- `tsc --noEmit -p tsconfig.json` passou com declaração temporária de Phaser como shim; o shim foi removido após o teste.
- `node --check scripts/build-android.mjs` passou.
- JSON, XML Android e assinaturas PNG passaram pela verificação estática.
- Foi revisada a existência dos identificadores DOM usados pela interface.
- Build completo Vite/Phaser e APK: pendentes de execução em ambiente com dependências npm e Android SDK.

## Próximas validações antes de chamar de release pronta

1. `npm ci` sem erros.
2. `npm run build` sem erros usando os tipos reais do Phaser.
3. `npx cap sync android` bem-sucedido.
4. `./gradlew assembleDebug` concluído.
5. Instalação e teste em emulador/dispositivo Android, inclusive modo avião e persistência após reiniciar.
6. Publicação do código em um repositório GitHub próprio, execução verde do GitHub Actions e APK disponível como artefato/Release.
