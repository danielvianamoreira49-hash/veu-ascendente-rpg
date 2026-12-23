# Plano de verificação manual — Véu Ascendente V2 Alpha

Este roteiro complementa os testes automáticos. Execute depois de instalar dependências e iniciar o jogo.

## Navegador

- [ ] `npm ci` termina sem erros.
- [ ] `npm run build` termina sem erros com Phaser real.
- [ ] `npm run dev` abre a tela inicial.
- [ ] Joystick virtual move o personagem no celular.
- [ ] Teclas WASD/setas movem no desktop.
- [ ] Inimigos perseguem e atacam; dano, HP e ondas atualizam.
- [ ] Elite aparece nas ondas múltiplas de cinco.
- [ ] Chefe aparece nas ondas múltiplas de dez; telegráficos e fases são visíveis.
- [ ] Cada um dos cinco padrões de chefe pode ser enfrentado.
- [ ] Armas diferentes exibem cadência e efeito correspondente.
- [ ] Habilidades desbloqueiam pelo nível, consomem recarga e aplicam efeito.
- [ ] XP avança; os cinco marcos de transformação acionam a sequência visual.
- [ ] Equipamentos equipam apenas no slot correto; melhoria e venda atualizam atributos/moedas.
- [ ] Banner mostra taxas e garantia, gasta apenas moedas do jogo.
- [ ] Amigos NPC aplicam +5% XP cada, até +50%.
- [ ] Guilda local recebe contribuição e experiência.
- [ ] Missões diárias progridem com eliminações, XP, habilidades e ondas.
- [ ] Missões semanais progridem com eliminações, chefes, raids e ondas.
- [ ] Missões de guilda só progridem quando o jogador pertence a uma guilda.
- [ ] Doações da guilda respeitam o limite de três por dia e renovam no dia local seguinte.
- [ ] Pesquisa da guilda aplica bônus de XP, ataque e defesa/vida.
- [ ] Salão da guilda evolui até o nível 5 e consome prestígio corretamente.
- [ ] Missões de mundo progridem somente no mundo correspondente.
- [ ] Capítulo I inicia disponível; capítulos seguintes desbloqueiam após resgatar o anterior.
- [ ] Resgatar a mesma missão ou capítulo duas vezes não concede recompensas duplicadas.
- [ ] Trocar de dia reinicia apenas missões diárias; trocar de semana reinicia diárias/semanais conforme o calendário local.
- [ ] Saves v4 são carregados como v5 sem perder nível, moedas, itens, equipamentos, amigos ou raids.
- [ ] Arquivo de companheiros mostra coleção e bônus sem abrir telas de recrutamento aleatório.
- [ ] Raid solo entrega arma, relíquia e recompensa escolhida.
- [ ] Recarregar a página preserva progresso e escolha pendente de raid.
- [ ] Exportar/importar save mantém acentos e progresso.

## Testes automatizados (Playwright)

Os testes visuais e de navegação são executados com Chromium pelo GitHub Actions:

```bash
npm ci
npx playwright install --with-deps chromium
npm run test:e2e
npm run test:e2e:report
```

Os seis cenários automáticos cobrem:
- Tela inicial/HUD em 390×844, cinco destinos principais e ausência de overflow horizontal.
- Quadro de missões a 360×800: diárias, semanais e quatro capítulos narrativos.
- Painel de guilda a 390×844.
- Conta global sem credenciais: fallback offline, sem simular cadastro.
- Ranking sem backend: participação opcional, sem dados fabricados.
- Tela inicial desktop a 1280×800.

A suíte não substitui validação real do cadastro Supabase, da confirmação por e-mail ou do WebView Android, que dependem de projeto/credenciais e aparelho físico.

## Android

- [ ] `npm run android:debug` compila o APK.
- [ ] APK instala em um dispositivo Android compatível.
- [ ] App inicia sem abrir navegador externo.
- [ ] Batalha, menus, joystick e barras não ficam cortados.
- [ ] Modo avião permite iniciar e jogar.
- [ ] Fechar e reabrir o app mantém o save.
- [ ] O app funciona após alternar entre retrato/paisagem conforme configuração final.
- [ ] Deep link `com.veuascendente.game://auth/callback` retorna ao app após confirmação de e-mail.
- [ ] Cadastro com e-mail, confirmação, login, logout e restauração de save foram testados em projeto Supabase de staging.
- [ ] Barra principal apresenta cinco destinos legíveis em tela de 390 px: Herói, Missões, Guilda, Mundos e Mais.
- [ ] Quadro de missões e Arquivo de Companheiros não apresentam rolagem horizontal nem botões cortados.

## Publicação

- [ ] Código enviado para um repositório GitHub próprio.
- [ ] GitHub Actions conclui build Android com sucesso.
- [ ] APK debug aparece nos artefatos da execução.
- [ ] Tag `v1.0.0` gera GitHub Release com APK anexado.
