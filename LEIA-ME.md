# Oráculo do Parque: como publicar no Vercel

O pacote tem dois arquivos que importam:

- `index.html` é o site inteiro, com as 4 páginas, os títulos, o selo e o Templo.
- `api/oraculo.js` é o "servidor" do oráculo. Ele guarda a chave da API em segredo, usa o modelo **Claude Haiku 5.5** e limita cada visitante a 6 consultas a cada 10 minutos.

A chave da API **nunca** vai dentro dos arquivos. Ela fica só nas configurações secretas do Vercel (passo 3).

---

## 1. Colocar os arquivos no GitHub

1. Entre em **github.com** e faça login, ou crie a conta (pode usar o Google).
2. Clique em **+** (canto superior direito) → **New repository**.
3. Nome: `oraculo-do-parque`. Deixe **Private** marcado. Clique em **Create repository**.
4. Na página que abrir, clique no link **uploading an existing file**.
5. Descompacte o arquivo `oraculo-do-parque-vercel.zip` no seu computador e **arraste para a página o conteúdo da pasta**: o arquivo `index.html`, a pasta `api` e este `LEIA-ME.md`.
   A pasta `api` precisa ir junto, com o arquivo `oraculo.js` dentro.
6. Clique em **Commit changes**.

## 2. Criar o projeto no Vercel

1. Entre em **vercel.com** → **Sign up / Log in** → **Continue with GitHub**.
2. Clique em **Add New… → Project**.
3. Na lista, encontre `oraculo-do-parque` e clique em **Import**. Se ele não aparecer, clique em "Adjust GitHub App Permissions" e libere o repositório.
4. **Não clique em Deploy ainda.** Primeiro faça o passo 3.

## 3. Guardar a chave da API (em segredo)

Na mesma tela de importação, abra **Environment Variables** e preencha:

- **Key (nome):** `ANTHROPIC_API_KEY`
- **Value (valor):** cole a sua chave que começa com `sk-ant-`

Clique em **Add** e depois em **Deploy**.

> Se você já tiver clicado em Deploy, tudo bem: vá em **Settings → Environment Variables**, adicione a chave, depois **Deployments → ⋯ → Redeploy**.

## 4. Testar

Ao terminar, o Vercel mostra o endereço, algo como `oraculo-do-parque.vercel.app`. Abra, faça uma consulta com texto e outra com foto.

Se aparecer "O oráculo ainda não foi configurado (falta a chave da API)", a chave não foi salva. Refaça o passo 3 e use o **Redeploy**.

## 5. Proteger o seu bolso (importante)

No **Console do Claude** (platform.claude.com):

1. **Billing:** confira se há créditos. Com o Haiku 5.5, a estimativa é de cerca de US$ 1 a cada mil consultas.
2. **Limits / Spend limit:** defina um **limite de gasto mensal**, por exemplo US$ 20. Se o limite for atingido, o oráculo para de responder até o mês seguinte, em vez de gerar uma conta inesperada.
3. Se um dia a chave vazar, apague a chave antiga em **Settings → API keys**, crie outra e troque no Vercel (passo 3).

## 6. Domínio próprio (opcional, depois)

No Vercel: **Settings → Domains** → digite, por exemplo, `oraculo.nadamguerra.com` → o Vercel mostra um registro (CNAME) para criar no painel onde o domínio nadamguerra.com está registrado. Depois de alguns minutos, o endereço passa a funcionar.

O **QR Code do parque** deve apontar para o endereço final. Se for usar domínio próprio, gere o QR Code só depois de configurá-lo.

## Para mudar algo depois

- **Textos do site:** edite o `index.html` no GitHub (ícone de lápis) e salve. O Vercel publica sozinho em cerca de 1 minuto.
- **Instruções do oráculo** (tom, tamanho, estrutura): ficam no `api/oraculo.js`, na função `instrucoes`.
- **Modelo:** está no topo do `api/oraculo.js`: `const MODELO = "claude-haiku-5-5";`
