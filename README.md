# Véu Ascendente — Crônicas do Éter (V1 offline)

RPG de ação 2D com estética pixel-art procedural, desenvolvido com Phaser 3, TypeScript, Vite e Capacitor 7. Esta versão foi ampliada para oferecer um ciclo de jogo offline com progressão, combate, equipamentos, chefes, recrutamento e sistemas sociais simulados por NPCs.

## O que está implementado no código-fonte

### Jogabilidade e progressão
- Arena top-down com movimento por joystick virtual (toque) e WASD/setas (desktop).
- Ataque automático por alcance, números de dano, crítico e recargas; cada família de arma tem cadência e animação de ataque próprias (lanças, armas pesadas, cajados, lâminas duplas, espadas e adagas).
- Progressão por ondas: elites em ondas múltiplas de cinco e chefes especiais em ondas múltiplas de dez.
- Cinco chefes com aparências geométricas próprias, vida, telegráficos de ataque e três fases de combate.
- Progressão do nível 1 ao 300, pontos de habilidade e XP crescente.
- Seis formas do personagem: Inicial, Despertar do Éter (60), Ascensão Celestial (120), Soberano Astral (180), Avatar do Eclipse (240) e Forma Transcendente (300), com sequência de ascensão, pulsos de energia e efeitos de câmera nos cinco marcos.
- Quatro biomas com paletas, ambientação e famílias visuais de criaturas próprias.

### Habilidades e itens
- 15 habilidades em três caminhos: Chama, Tempestade e Astral; desbloqueio por nível, cinco ranks e quatro espaços na barra.
- Oito espaços de equipamento: arma, cabeça, corpo, mãos, pés, anel, amuleto e selo/relíquia.
- Equipamentos dos tiers C, B, A e S, com atributos e melhoria até R10.
- Armas especiais e relíquias vinculadas aos chefes e raids.
- Recrutamento com moedas obtidas jogando, probabilidades exibidas (C 55%, B 30%, A 12%, S 3%) e garantia S após até 30 tentativas por banner. Não há compra com dinheiro real.
- Coleção de companheiros e armas.

### Sistemas sociais locais
- Até dez amizades NPC locais; cada amizade ativa concede +5% XP, limitado a +50%.
- Guildas locais com entrada, saída, contribuição e XP de guilda. NPCs são identificados como simulados; não há jogadores reais, chat ou multiplayer nesta V1.
- Raids solo offline contra os cinco chefes, com arma e relíquia garantidas e escolha de recompensa adicional.

### Persistência e acessibilidade
- Salvamento automático local, migração de saves anteriores e exportação/importação de progresso.
- Opções de efeitos, som e números de dano.
- Interface responsiva para telas móveis e desktops.
- Assets visuais desenhados por código na própria cena; o estilo é pixel-inspired procedural, não um pacote de spritesheets artesanais quadro a quadro.

## Requisitos
- Node.js 22+
- npm 10+
- JDK 21 para compilar Android
- Android SDK (API/build tools compatíveis com o Gradle do projeto)

## Executar no navegador
```bash
npm ci
npm run dev
```

## Verificar e compilar a versão web
```bash
npm ci
npm run build
npm run preview
```

## Preparar Android e gerar APK debug
```bash
npm ci
npm run android:debug
```

O script é compatível com Windows, macOS e Linux. Ele executa o build web, sincroniza o Capacitor, compila o APK de debug e copia o resultado para `artifacts/Veu-Ascendente-v1.0.0-debug.apk`. O APK original também permanece em `android/app/build/outputs/apk/debug/app-debug.apk`.

O APK debug é destinado a testes e instalação manual. Para distribuição assinada, crie uma chave de release e guarde os dados apenas nos Secrets do GitHub; nunca publique a chave privada no repositório.

## GitHub Actions
O workflow `.github/workflows/android-build.yml` está configurado para:
- instalar dependências;
- executar `tsc` e Vite;
- sincronizar Capacitor;
- compilar APK debug;
- disponibilizar o APK como artefato da execução;
- criar uma Release e anexar o APK quando uma tag `v*` for enviada.

Exemplo:
```bash
git tag v1.0.0
git push origin v1.0.0
```

## Limitações conhecidas e validação
- Amizades e guildas são inteiramente locais e usam NPCs; não há multiplayer, autenticação, chat, servidor ou sincronização entre dispositivos.
- Raids são desafios individuais; não há grupo online.
- O visual utiliza formas pixel-inspired desenhadas em Phaser Graphics. Para atingir arte 16-bit artesanal de alto nível, ainda é recomendável substituir/ampliar esses elementos por spritesheets originais e animações quadro a quadro.
- O código-fonte foi submetido a verificações estáticas locais. A compilação completa do Vite/Phaser e o APK Android precisam ser confirmados em ambiente com dependências npm e Android SDK instalados. Neste ambiente de trabalho, a rede do npm não respondeu e o Android SDK não estava disponível; portanto, não declare o APK como compilado/testado até o GitHub Actions concluir com sucesso.

## Licenças
Consulte `ASSET_LICENSES.md`.
