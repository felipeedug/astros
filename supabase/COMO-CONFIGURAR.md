# Como ligar a área de clientes (Supabase)

São cerca de 15 minutos, uma vez só.

## 1. Criar o projeto

1. Acesse <https://supabase.com> e crie uma conta (pode entrar com o GitHub).
2. **New project** → nome `entre-estrelas` → região **South America (São Paulo)**.
3. Crie uma senha forte para o banco e guarde-a no seu gerenciador de senhas. Ela não vai no site.

## 2. Criar as tabelas

1. No menu lateral, abra **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de [`schema.sql`](schema.sql) e clique em **Run**.
3. Deve aparecer "Success". Se aparecer erro, copie a mensagem e mande para o Claude.
4. Repita com [`permissoes.sql`](permissoes.sql) e depois com [`002_niveis_e_novidades.sql`](002_niveis_e_novidades.sql),
   nesta ordem (níveis de acesso, ferramentas gratuitas e consentimento para novidades).

## 3. Ligar o site ao projeto

1. Abra **Project Settings → API**.
2. Copie a **Project URL** e a chave **anon public**.
3. Cole as duas em [`js/supabase-config.js`](../js/supabase-config.js).

A chave `anon` é pública e pode ficar no site. **Nunca** coloque a chave `service_role` no site.

## 4. Configurar o login

Em **Authentication → URL Configuration**:

- **Site URL:** o endereço do site, por exemplo `https://entreestrelas.com`.
- **Redirect URLs:** adicione `https://SEU-DOMINIO/**` e, para testes no computador, `http://localhost:8000/**`.

Em **Authentication → Sign In / Providers → Email**, deixe **Email** ligado.

Em **Authentication → Email Templates → Magic Link**, traduza o e-mail. Sugestão:

```html
<h2>Seu acesso ao Entre Estrelas ★</h2>
<p>Clique no botão abaixo para entrar. O link vale por 1 hora.</p>
<p><a href="{{ .ConfirmationURL }}">Entrar no Entre Estrelas</a></p>
<p>Está em outro aparelho? Digite este código na tela de entrar:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Se você não pediu este acesso, ignore este e-mail.</p>
```

Use o mesmo texto no modelo **Confirm signup** (primeiro acesso de quem ainda não tem conta).

### Entrar com Google (opcional)

O botão "Entrar com Google" aparece sozinho na tela de entrar assim que o Google estiver ligado:

1. Em <https://console.cloud.google.com>, crie um projeto "Entre Estrelas".
2. **APIs e serviços → Tela de consentimento OAuth**: tipo **Externo**, nome "Entre Estrelas",
   seu e-mail de suporte, e publique.
3. **Credenciais → Criar credenciais → ID do cliente OAuth → Aplicativo da Web**.
   Em **URIs de redirecionamento autorizados**, coloque:
   `https://tnvzvexolyrrzhoftknp.supabase.co/auth/v1/callback`
4. Copie o **ID do cliente** e a **Chave secreta**.
5. No Supabase: **Authentication → Sign In / Providers → Google** → ative e cole os dois.

## 5. Envio de e-mails de verdade (antes de divulgar)

O e-mail padrão do Supabase envia **poucos e-mails por hora** e serve só para testes.
Antes de divulgar o login para os clientes:

1. Crie uma conta no <https://resend.com> (o plano gratuito envia 3.000 e-mails por mês).
2. Confirme o seu domínio no Resend (ele mostra os registros DNS para copiar).
3. No Supabase: **Authentication → Emails → SMTP Settings** → ative **Custom SMTP** com os dados do Resend
   (host `smtp.resend.com`, porta `465`, usuário `resend`, senha = API key do Resend,
   remetente `contato@seudominio.com`).

## 6. Tornar-se administrador

1. Abra o site, vá em **Minha área** e entre com o seu e-mail (clique no link que chegar).
2. No **SQL Editor** do Supabase, rode (com o seu e-mail):

```sql
update public.clientes set papel = 'admin' where email = 'seu@email.com';
```

3. Recarregue a página: o link **Painel** aparece na sua área.

## Como funciona no dia a dia

- **Alguém comprou o Membro Fundador:** no Painel, cadastre o e-mail da pessoa com "Liberar: Membro Fundador".
  Se ela já tiver cadastro, clique em **Tornar Fundador**.
- **Alguém comprou um produto avulso:** clique em **Registrar compra**.
- **Dados de nascimento:** a pessoa preenche uma única vez ao abrir o Mapa da Vida pela primeira vez.
  Depois disso ela não consegue alterar (para que uma compra não sirva para gerar mapas de várias pessoas).
  Correções são feitas por você, no botão **Ver mapa** do Painel.
- **Produto novo:** no Supabase, **Table Editor → produtos → Insert row**. Fundadores ganham acesso automaticamente.
- **Página do produto:** cada produto tem a página `produto.html?p=SLUG` (ex.: `produto.html?p=natal-2026`).
  Preencha as colunas **slogan** (frase de chamada) e **pagina** (texto longo) no Table Editor. No texto:
  `## Título`, `- item`, `> frase em destaque`, `**negrito**` e uma linha em branco entre parágrafos.
  Quando a coluna **pagina** está preenchida, aparece o link "Saiba mais" no cartão da Minha área.

## Pagamentos pela InfinitePay (Checkout Integrado)

O site cria um pagamento só com o que a pessoa escolheu (sem o catálogo da loja). Quando o
pagamento é aprovado, a InfinitePay avisa o sistema, que **confere** com a InfinitePay e libera
sozinho: a compra aparece na Minha jornada; o presente gera um link para enviar.

1. **Banco:** rode [`008_pedidos_e_presentes.sql`](008_pedidos_e_presentes.sql) no SQL Editor.
2. **InfinitePay:** em Configurações do Checkout, ative **"Habilitar checkout integrado"**.
3. **Funções do servidor** (Supabase → Edge Functions → *Deploy a new function* → *Via Editor*):
   - nome **`criar-pagamento`**: cole o conteúdo de `functions/criar-pagamento/index.ts`.
   - nome **`aviso-infinitepay`**: cole `functions/aviso-infinitepay/index.ts` e, nas configurações
     dela, **desligue "Verify JWT"** (a InfinitePay não envia login).
4. **Segredos** (Edge Functions → Secrets):
   - `INFINITEPAY_HANDLE` = sua InfiniteTag, sem o $ (ex.: `entreestrelas`)
   - `SITE_URL` = endereço do site sem barra no fim (ex.: `https://felipeedug.github.io/astros`;
     para testar no computador, `http://localhost:8000`)
5. **Teste real** (não existe ambiente de teste na InfinitePay): mude por alguns minutos o preço de
   presente para R$ 1,00 (`update public.produtos set preco_presente_membro_centavos = 100 where slug = 'mapa-da-vida';`),
   compre, confira se o presente aparece em "Meus presentes", estorne pelo app e volte o preço (`2690`).

### E-mail automático da compra e presente registrado pela equipe
Faça nesta ordem. A função dos pagamentos só muda no fim, depois que o teste do e-mail der certo.

1. **Banco:** rode [`059_email_da_compra_e_presente_da_equipe.sql`](059_email_da_compra_e_presente_da_equipe.sql).
   As duas últimas colunas do resultado precisam dar `false`.
2. **Função nova:** em Edge Functions, crie **`email-compra`** com o conteúdo de
   `functions/email-compra/index.ts` e **desligue "Verify JWT"** (a própria função confere quem pode usar cada opção).
   Ela usa os mesmos segredos da `avisar-aprovacao`: `RESEND_API_KEY`, `RESEND_FROM` e `SITE_URL`.
3. **Teste sem pagar:** Painel → Clientes → **Pedidos e presentes** → **Registrar presente** (motivo: teste)
   → **E-mail para quem vai dar**. Para receber o presente, abra o link com **outra** conta.
4. **Só depois que o teste der certo:** guarde uma cópia do código atual de **`aviso-infinitepay`** e troque
   pelo conteúdo de `functions/aviso-infinitepay/index.ts`. Confira se o "Verify JWT" continua desligado.
   Se o e-mail falhar, a compra é liberada do mesmo jeito, e dá para enviar de novo pelo Painel.

### Livro digital da Mara
- Envie o PDF em **Storage → arquivos → pasta `livros`** com o nome
  `astrologia-e-o-poder-de-comer-sem-culpa.pdf`.
- Defina o preço e ative: `update public.produtos set preco_centavos = 0000, ativo = true where slug = 'livro-mara-digital';`
- Ele aparece como "Leve também" no pagamento do Mapa da Vida e **não** vem incluído no plano Fundador.
### E-mail semanal da parceria
1. **Segredo novo:** em Edge Functions → Secrets, crie `PARCERIA_SEGREDO` com um texto longo qualquer (só letras e números).
   Os outros (`RESEND_API_KEY`, `RESEND_FROM`, `SITE_URL`) já existem.
2. **Função nova:** crie **`email-parceria`** com o conteúdo de `functions/email-parceria/index.ts`
   e **desligue "Verify JWT"** (a própria função confere quem pode usar).
3. **Prévia:** Painel → Indicações e repasses → **✉️ Prévia do e-mail semanal**. Chega no seu e-mail um resumo de cada pessoa da parceria.
4. **Agendar:** rode [`065_email_semanal_da_parceria.sql`](065_email_semanal_da_parceria.sql), trocando `COLE_AQUI_O_SEGREDO`
   pelo mesmo texto do passo 1. Os envios saem toda segunda, 9h de Brasília.

### Novidades e newsletter do mês
1. **Banco:** rode [`106_novidades.sql`](106_novidades.sql). No resultado, as três tabelas precisam dar `true`.
   Depois rode [`107_novidades_fundadores.sql`](107_novidades_fundadores.sql): Membros Fundadores recebem sempre.
2. **Chave do Resend:** no Resend, em API Keys, crie uma chave com acesso completo (Full access). No Supabase, em
   Edge Functions → Secrets, guarde com o nome `RESEND_LISTA_KEY`. Não troque a `RESEND_API_KEY`, que as outras funções usam.
   (Se a `RESEND_API_KEY` já tiver acesso completo, este passo não é necessário.)
3. **Função nova:** em Edge Functions, crie **`email-novidades`** com o conteúdo de `functions/email-novidades/index.ts`
   e **desligue "Verify JWT"** (a própria função confere quem pode usar).
4. **Teste:** publique uma novidade para os membros em Vídeos e textos → ✨ Novidades. Depois, Painel → Novidades do mês por e-mail
   → **Enviar as novidades do mês por e-mail** (abre a prévia) → **Mandar um teste só para mim**.
5. **Como sai:** é um Broadcast do Resend, para o grupo (Segment) **Novidades do mês (site)**, que a função cria e mantém
   sozinha. Não mude esse grupo à mão. O plano gratuito aceita 3 grupos e 1.000 contatos.
