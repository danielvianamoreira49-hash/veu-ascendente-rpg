# Configuração online do Véu Ascendente

## Backend criado
O projeto Supabase dedicado já está criado e ativo na região de São Paulo:

- Project ref: `cwqdbvicxiatgmeogrbf`
- Project URL: `https://cwqdbvicxiatgmeogrbf.supabase.co`
- Região: `sa-east-1`
- Migrations aplicadas: `initial_global_accounts` e `revoke_anonymous_cloud_save_access`

O cliente do jogo usa a URL e a publishable key pública em `src/online-config.ts`. A publishable key foi feita para clientes e não substitui RLS. Nunca coloque uma secret key ou `service_role` no app.

## Recursos implementados
- Cadastro e login por e-mail e senha via Supabase Auth.
- Confirmação de e-mail obrigatória no projeto hospedado.
- Perfil por jogador, sem e-mail nas tabelas públicas.
- Save privado na nuvem por conta.
- Ranking global com adesão voluntária e desativada por padrão.
- Save local preservado; conflito de progresso exige escolha do jogador.

## Etapas obrigatórias antes de abrir para jogadores do mundo todo

### 1. Configurar URLs permitidas
Abra Authentication → URL Configuration no dashboard:
https://supabase.com/dashboard/project/cwqdbvicxiatgmeogrbf/auth/url-configuration

Adicione como Redirect URL:
`com.veuascendente.game://auth/callback`

Quando houver domínio web de produção, configure também o Site URL e adicione exatamente a origem de produção à lista. Para testes locais, adicione a origem local que estiver usando. O callback Android já está implementado no app; o Supabase precisa autorizá-lo nessa lista.

### 2. Configurar envio de e-mails (SMTP)
Abra Authentication → SMTP Settings:
https://supabase.com/dashboard/project/cwqdbvicxiatgmeogrbf/auth/smtp

O serviço de e-mail padrão hospedado é apenas para testes: ele envia somente para endereços pertencentes à equipe da organização e limita a taxa a 2 mensagens por hora. Para confirmar cadastros de jogadores externos, configure um SMTP próprio e teste confirmação, reenvio e recuperação de senha. Não desligue a confirmação de e-mail para contornar essa limitação.

A configuração exige credenciais fornecidas por um provedor SMTP e um endereço remetente verificado; essas credenciais não estão disponíveis neste projeto e não devem ser inventadas nem armazenadas no código.

### 3. Variáveis locais opcionais
`.env.example` contém os nomes das variáveis. A configuração pública embarcada já permite conectar o APK e o build web; variáveis de ambiente podem substituir os valores locais quando necessário.

## Privacidade e segurança
- As tabelas `player_profiles` e `player_saves` usam RLS.
- O papel anônimo só pode consultar as colunas necessárias do ranking e apenas perfis com adesão ativa.
- IDs de conta e saves não são acessíveis anonimamente.
- Cada jogador pode ler e alterar apenas seu próprio save e perfil.
- E-mails permanecem no Auth privado e não são copiados para tabelas públicas.
- Nome de exibição é dado de apresentação, nunca usado para autorização.

## Limite competitivo
A luta e a progressão ainda são calculadas localmente. Um save do cliente pode ser modificado; portanto, o ranking inicial é casual, não uma classificação competitiva com anti-cheat. Eventos globais competitivos, guildas globais e progressão autoritativa exigirão validação no servidor.

## Testes feitos
O projeto possui smoke tests Playwright para verificar:
- Auth com cadastro permitido e confirmação de e-mail ligada.
- API pública do ranking.
- Bloqueio de leitura anônima de IDs privados e saves.
- Teste transacional no Postgres: duas contas sintéticas, isolamento de saves, leitura pública por adesão e bloqueio de gravação cruzada; a transação foi revertida sem deixar dados de teste.
- Interfaces mobile e desktop.
