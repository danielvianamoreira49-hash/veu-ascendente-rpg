# Publicação no GitHub

Repositório planejado: `danielvianamoreira49-hash/veu-ascendente-rpg`

Visibilidade pretendida: público.

## Situação

O código foi organizado em um repositório Git local e preparado para envio. A conexão GitHub disponível nesta sessão permite consultar repositórios e gravar arquivos em repositórios existentes, mas não expõe a operação de criação de um repositório novo. Portanto, o repositório remoto ainda precisa ser criado na conta do proprietário antes do primeiro envio.

## Criar o repositório remoto

1. Abra https://github.com/new
2. Nome: `veu-ascendente-rpg`
3. Descrição: `RPG 2D offline para Android — Véu Ascendente: Crônicas do Éter`
4. Selecione `Public`.
5. Não marque a opção para inicializar com README, licença ou `.gitignore` (o projeto já contém esses arquivos).
6. Crie o repositório.

Depois, na cópia local do projeto:

```bash
git remote add origin https://github.com/danielvianamoreira49-hash/veu-ascendente-rpg.git
git push -u origin main
```

## APK via GitHub Actions

Depois do primeiro push, a automação em `.github/workflows/android-build.yml` executa build web, sincronização Capacitor e compilação do APK debug. O APK fica disponível nos artefatos da execução. Para gerar uma GitHub Release com o APK anexado, publique uma tag `v1.0.0`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

O APK produzido pelo workflow é um APK debug assinado para testes, não um pacote de distribuição assinado com uma chave de release própria.
