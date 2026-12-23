# Comece aqui — Véu Ascendente V1 offline

## O que você está recebendo

Este pacote contém o código-fonte atualizado do jogo, os arquivos Android do Capacitor, ícones e splash screen, documentação e workflow do GitHub Actions. **Ele ainda não contém um APK compilado**: nesta sessão, a instalação das dependências npm expirou e não havia Android SDK instalado para concluir o build.

## Abrir o jogo no computador

Instale Node.js 22 ou superior. No Windows, abra o PowerShell dentro da pasta extraída e execute:

```powershell
npm ci
npm run dev
```

O Vite mostrará o endereço local para abrir no navegador. O jogo usa Phaser 3 e roda localmente; depois que as dependências estiverem instaladas, não precisa de servidor externo para os sistemas offline.

## Gerar o APK Android de teste

Instale:

- JDK 21;
- Android Studio;
- Android SDK Platform 35 e Build Tools compatíveis;
- Node.js 22+ e npm 10+.

Depois, no PowerShell, dentro da pasta do projeto:

```powershell
npm ci
npm run android:debug
```

O script deve gerar:

```text
artifacts/Veu-Ascendente-v1.0.0-debug.apk
```

Esse é um APK **debug**, adequado para teste e instalação manual. Não é um APK de produção assinado para publicação em loja. O primeiro build pode precisar baixar componentes do Android/Gradle.

## Publicar no GitHub e gerar APK pelo Actions

1. Crie um repositório vazio no GitHub com o nome `veu-ascendente-rpg`.
2. Extraia este ZIP, abra o terminal dentro da pasta e configure o remoto do repositório recém-criado.
3. Envie a branch `main`.
4. Confirme que o workflow **Android APK** executou com sucesso na aba Actions.
5. Para criar a Release, envie a tag `v1.0.0` depois que a branch estiver publicada:

```bash
git tag v1.0.0
git push origin v1.0.0
```

O workflow compila um APK debug, publica o APK como artefato do Actions e anexa o arquivo à GitHub Release quando a compilação da tag termina com sucesso.

## Estado e limites da V1

- Amizades e guildas são simuladas localmente por NPCs; não há contas, chat ou multiplayer real.
- Raids são individuais.
- O recrutamento usa somente moedas conquistadas dentro do jogo; não há compras com dinheiro real.
- Os gráficos de personagens, criaturas e efeitos são procedurais/pixel-inspired. A versão ainda não tem um pacote artesanal de spritesheets com animação quadro a quadro.
- Antes de chamar esta versão de release final, execute a lista de `TEST_PLAN.md` num navegador e em um Android.
