# Simulador de proposta | Consórcio Honda - Alagoas Motos

Aplicação React + Vite para organizar a intenção de contratação e encaminhar o resumo ao WhatsApp comercial.

## Executar localmente
```bash
npm install
npm run dev
```

## Publicar no GitHub Pages / Vercel / Netlify
```bash
npm run build
```
A pasta de publicação é `dist`.

## Configurar catálogo e prazos
Edite `src/catalog.js`. Cadastre apenas os modelos comercializados e os prazos confirmados na tabela vigente da administradora. Se os prazos de um modelo não estiverem cadastrados, o cliente informa o prazo que deseja e o consultor confirma disponibilidade. Não inserir parcelas ou créditos estimados sem fonte oficial atualizada.

## WhatsApp
O destino está definido em `src/main.jsx`, constante `WHATSAPP`. Formato internacional, somente números.

## Privacidade e limites desta versão
- Esta versão é um front-end estático. Ela não possui banco de dados, autenticação, criptografia de armazenamento ou backend.
- O formulário não solicita CPF, documentos, dados bancários ou senhas.
- O resumo de contato e da proposta é preparado no navegador e aberto no WhatsApp para revisão e envio pelo próprio cliente.
- Não inserir documentos nem dados financeiros sensíveis na mensagem. Se a operação exigir coleta documental, implemente backend seguro e fluxo de consentimento/privacidade antes de coletar.
- O checkbox de consentimento e a ciência das condições são obrigatórios e não vêm pré-marcados.
- O formulário não representa contratação, aprovação de crédito ou contemplação. Condições finais dependem da proposta oficial e da administradora.
