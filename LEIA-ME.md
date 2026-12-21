# Catálogo digital da Loja Mimimô

Este projeto é a base funcional do catálogo público e do painel administrativo. Ele usa React + Supabase.

## O que já está preparado
- Catálogo público com busca e categorias.
- Painel administrativo em `/admin`.
- Login por e-mail e senha.
- Cadastro, edição, exclusão e publicação/ocultação de produtos.
- Foto, nome, descrição, preço de varejo e categoria.
- Botão de pedido pelo WhatsApp.
- Layout responsivo para celular e computador.

## Importante: ainda falta conectar e publicar
O projeto não possui um link público ativo até ser conectado a uma conta Supabase e publicado na Vercel. Não compartilhe a chave `service_role` do Supabase. O site usa apenas a chave pública `anon`.

## 1. Criar o banco e armazenamento no Supabase
1. Acesse https://supabase.com e crie uma conta/projeto gratuito.
2. No projeto, abra **SQL Editor**.
3. Copie todo o conteúdo de `supabase.sql`, cole e execute.
4. Em **Authentication > Users**, crie o usuário `mimimovariedades@gmail.com` com uma senha forte.
5. Em **Authentication > URL Configuration**, depois de publicar, configure a URL do site em Site URL e Redirect URLs.

O SQL restringe operações de cadastro/edição/exclusão ao e-mail administrativo configurado. Visitantes podem apenas consultar produtos ativos e fotos públicas.

## 2. Configurar o projeto
1. Instale Node.js LTS: https://nodejs.org
2. Extraia o ZIP em uma pasta.
3. Abra o terminal nessa pasta e execute `npm install`.
4. No Supabase, abra **Project Settings > API** e copie Project URL e `anon` public key.
5. Crie um arquivo chamado `.env` na raiz, copiando `.env.example`.
6. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Mantenha:
   - `VITE_WHATSAPP=558591145329`
   - `VITE_ADMIN_EMAIL=mimimovariedades@gmail.com`
7. Execute `npm run dev` e abra o endereço local mostrado no terminal.

## 3. Publicar gratuitamente na Vercel
1. Crie uma conta em https://vercel.com e conecte seu GitHub.
2. Envie esta pasta para um repositório GitHub.
3. Na Vercel, importe o repositório. Framework: Vite; Build command: `npm run build`; Output directory: `dist`.
4. Em Environment Variables, cadastre as quatro variáveis do arquivo `.env`.
5. Clique em Deploy.
6. No Supabase, inclua o endereço final da Vercel em Authentication > URL Configuration > Redirect URLs.

O endereço `https://seu-projeto.vercel.app` será o link público do catálogo. O painel fica em `https://seu-projeto.vercel.app/admin`.

## 4. Como cadastrar produtos
1. Entre em `/admin` com o e-mail e a senha criados no Supabase.
2. Clique em **Novo produto**.
3. Preencha nome, descrição, preço de varejo, categoria e foto.
4. Marque **Exibir este produto no catálogo público**.
5. Salve. O produto aparecerá na vitrine pública.

## Observações
- Fotos aceitas: JPG, PNG e WEBP, até 5 MB.
- Não coloque senhas ou a chave `service_role` no arquivo `.env` do frontend.
- O telefone configurado é +55 85 9114-5329. O link do WhatsApp usa o formato internacional sem sinais: `558591145329`.
- O projeto não cria automaticamente uma conta ou publica o site. Essas etapas exigem acesso da proprietária às contas Supabase e Vercel.
