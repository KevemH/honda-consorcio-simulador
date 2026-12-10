# Plataforma de vendedores | Consórcio Honda

Aplicação React + Vite com páginas individuais de consultores, cadastro sujeito à aprovação, personalização de identidade visual e simulador que encaminha o resumo ao WhatsApp do próprio vendedor.

## Arquitetura
- **Frontend:** React 18 + Vite 6.
- **Testes automatizados:** Node.js Test Runner (`npm test`).
- **Autenticação e banco:** Supabase Auth + Postgres.
- **Multiusuário:** cada vendedor tem um perfil e um slug público exclusivo.
- **Aprovação:** novos cadastros entram como `pending`; somente administradores aprovam.
- **Páginas:** endereço no formato `/#/v/seu-nome`, adequado ao GitHub Pages.
- **Segurança:** Row Level Security (RLS) no Supabase. Não colocar a chave `service_role` no frontend.

## Configuração do Supabase
1. Crie um projeto em https://supabase.com.
2. Abra o SQL Editor e execute o conteúdo de `supabase/schema.sql`.
3. Em Project Settings > API, copie a Project URL e a chave pública anon.
4. Crie um arquivo `.env` local usando `.env.example` como modelo:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Em Authentication > URL Configuration, adicione o domínio publicado e o endereço local de desenvolvimento.
6. No GitHub, abra Settings > Secrets and variables > Actions > Variables e crie as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os valores do Supabase. O workflow usa essas variáveis durante o build do GitHub Pages.
7. Crie sua conta pelo formulário do site.
8. No SQL Editor, promova sua conta a administradora, substituindo o e-mail:
```sql
update public.profiles
set role = 'admin', status = 'approved'
where id = (select id from auth.users where email = 'SEU-EMAIL-AQUI');
```
9. Entre novamente. A área administrativa ficará disponível no painel.

## Testes
Execute `npm test` para validar as funções utilitárias de slug, telefone, e-mail, prazo solicitado e valor de lance.

## Executar localmente
```bash
npm install
cp .env.example .env
# Preencha as duas variáveis do Supabase
npm run dev
``

## Fluxo do vendedor
1. Cria conta com nome, slug, WhatsApp e cidade.
2. O perfil é criado automaticamente com status pendente.
3. O administrador aprova no painel.
4. O vendedor personaliza nome, texto, foto, capa, cores e botão.
5. Compartilha seu link exclusivo.
6. O cliente monta a proposta e abre o WhatsApp do vendedor com o resumo.

## Personalização
O editor permite alterar nome, slug, WhatsApp, cidade, apresentação, cores, texto do botão e imagens de perfil/capa. Os uploads são enviados ao bucket público `vendor-assets`, com limite de 5 MB e formatos JPG, PNG, WEBP, GIF e AVIF. Execute `supabase/storage.sql` para criar o bucket e as políticas de acesso.

## Catálogo
Edite `src/catalog.js`. Cadastre apenas modelos comercializados e prazos confirmados na tabela vigente da administradora. Não inserir parcelas, créditos ou condições estimadas sem fonte oficial atualizada.

## Publicação
A pasta de build é `dist`. GitHub Pages pode hospedar a interface estática, enquanto o Supabase fornece autenticação e dados. As rotas públicas usam hash routing para funcionar no Pages.

## Limites e privacidade
- O formulário de proposta não solicita CPF, documentos, dados bancários ou senhas.
- O resumo é preparado no navegador e aberto no WhatsApp para o cliente revisar e enviar.
- O checkbox de consentimento e a ciência das condições não vêm pré-marcados.
- A página não representa contratação, aprovação de crédito ou contemplação.
- Configure políticas de privacidade, termos e canais de atendimento antes de disponibilizar amplamente.
