# Sublime Amour by Ana — frontend da loja

Loja responsiva com frontend estático e API Node/Vercel para encomendas em Portugal. A experiência atual foi redesenhada como uma loja portuguesa de produtos personalizados, com foco em catálogo, personalização, carrinho, checkout, validação de dados portugueses e fluxo preparado para MB WAY.

## Executar localmente

```bash
node tests/local-server.js
```

Depois abrir `http://localhost:8080`.

## O que está incluído

- Home comercial com campanha Regresso às Aulas, categorias, produtos, oferta do conjunto, coleções, personalização, história, confiança, inspirações, FAQ e footer completo.
- Página de produto com galeria, opções de cor, nome, tema, observações, quantidade, upload com preview e carrinho.
- Upload preparado no frontend para JPEG, PNG e WebP até 10 MB, com nome do ficheiro, preview, remoção e substituição.
- Carrinho com imagem, produto, personalização, cor, tamanho, quantidade, preço, subtotal e checkout.
- Checkout com backend `/api`: valida cliente, telemóvel português, código postal, distrito, NIF opcional, envio CTT/levantamento, consentimentos, preços do catálogo e campanha escolar.
- Fluxo MB WAY/transferência preparado no servidor, com confirmação manual quando as credenciais reais do prestador ainda não estão configuradas.
- Metadados, sitemap, robots, documentos legais, cabeçalhos de segurança e marcação semântica básica.

## Integração backend

1. O frontend aponta para `/api` em `assets/js/config.js`.
2. Os endpoints estão em `api/`: encomendas, consulta por token, MB WAY, uploads e webhook de pagamento.
3. Configure `MBWAY_PROVIDER_URL`, `MBWAY_API_KEY`, `PAYMENT_WEBHOOK_SECRET` e o armazenamento real quando o prestador for escolhido.
4. Complete as pendências comerciais em `docs/PENDENCIAS_REAIS.md` antes de publicar.

## Painel administrativo

O painel fica em `/admin.html` e permite adicionar, editar, ocultar, remover produtos e anexar imagens. Antes de publicar, configure:

- `ADMIN_PASSWORD`: senha forte com pelo menos 12 caracteres.
- `ADMIN_SESSION_SECRET`: segredo longo e aleatório com pelo menos 32 caracteres para assinar a sessão.

Sem essas variáveis fortes o painel fica bloqueado por segurança.

## Segurança

O frontend não guarda o ficheiro enviado no `localStorage`, não contém chaves/tokens e mantém a confirmação de pagamento fora do navegador. A validação do cliente é apenas uma ajuda visual; a validação real deve acontecer no backend.
