# Configuração online do Véu Ascendente

## O que a integração habilita
- Cadastro e login por e-mail e senha via Supabase Auth.
- Confirmação de e-mail controlada pelo Supabase.
- Save na nuvem por conta, com escolha explícita entre restaurar a nuvem ou enviar o progresso deste aparelho quando já existir um save remoto.
- Ranking global com participação desativada por padrão.
- E-mails não aparecem no ranking nem são gravados nas tabelas públicas.

## Configurar o app
1. Crie um projeto Supabase dedicado ao Véu Ascendente.
2. Execute `schema.sql` no SQL Editor do projeto (ou aplique como migration).
3. Em Authentication → URL Configuration, adicione o domínio web oficial, as origens de desenvolvimento e o callback Android `com.veuascendente.game://auth/callback`. O AndroidManifest e o plugin Capacitor App encaminham esse código ao Supabase Auth.
4. Copie Project URL e a publishable key (prefixo `sb_publishable_`) para um arquivo `.env`, usando `.env.example` como modelo.
5. Nunca coloque service_role ou secret key no app. RLS protege os dados enviados por clientes.

## Privacidade e limites
- O jogador fornece apenas e-mail, senha e nome de exibição.
- O nome de exibição é dado de apresentação e não é usado para autorização.
- O ranking é opt-in; novos perfis começam privados.
- A sincronização permanece desativada até o jogador escolher o save inicial quando já houver progresso na nuvem.
- O jogo continua jogável offline.

## Limite competitivo
A luta e a progressão ainda são calculadas localmente. Um save do cliente pode ser modificado; portanto, o ranking inicial é casual, não uma classificação competitiva com anti-cheat. Eventos globais competitivos, guildas globais e progressão autoritativa exigirão validação no servidor.
