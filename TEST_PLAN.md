# Plano de verificação manual — Véu Ascendente V1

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
- [ ] Raid solo entrega arma, relíquia e recompensa escolhida.
- [ ] Recarregar a página preserva progresso e escolha pendente de raid.
- [ ] Exportar/importar save mantém acentos e progresso.

## Android

- [ ] `npm run android:debug` compila o APK.
- [ ] APK instala em um dispositivo Android compatível.
- [ ] App inicia sem abrir navegador externo.
- [ ] Batalha, menus, joystick e barras não ficam cortados.
- [ ] Modo avião permite iniciar e jogar.
- [ ] Fechar e reabrir o app mantém o save.
- [ ] O app funciona após alternar entre retrato/paisagem conforme configuração final.

## Publicação

- [ ] Código enviado para um repositório GitHub próprio.
- [ ] GitHub Actions conclui build Android com sucesso.
- [ ] APK debug aparece nos artefatos da execução.
- [ ] Tag `v1.0.0` gera GitHub Release com APK anexado.
