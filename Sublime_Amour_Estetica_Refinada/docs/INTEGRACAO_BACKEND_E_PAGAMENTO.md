# Integração do backend e MB WAY

O frontend chama `POST /api/orders` pelo adaptador `assets/js/checkout-api.js`. O projeto inclui endpoints Node/Vercel em `api/` para encomendas em Portugal.

## Endpoints incluídos
- `POST /api/orders`: valida dados portugueses, recalcula catálogo/preços, estima envio CTT/levantamento, aplica campanha escolar e devolve link de WhatsApp.
- `GET /api/orders/:publicToken`: devolve estado público resumido da encomenda.
- `POST /api/payments/mbway`: cria pedido MB WAY quando houver prestador configurado; sem credenciais, regista confirmação manual.
- `POST /api/uploads/presign`: valida metadados de imagem e prepara token/fluxo para envio de referência.
- `POST /api/webhooks/payment-provider`: recebe atualização assinada do prestador de pagamento.

## Requisitos obrigatórios no servidor
- Validar novamente todos os campos; nunca confiar no frontend.
- Usar IDs de produto e preços do banco de dados, ignorando valores enviados pelo browser.
- Criar a encomenda no servidor antes de iniciar o pagamento.
- Gerar idempotency key por tentativa e rejeitar duplicações.
- Integrar MB WAY exclusivamente no servidor; chaves e segredos nunca vão para o frontend.
- Confirmar pagamento apenas por webhook autenticado do prestador.
- Validar assinatura, timestamp e replay dos webhooks.
- Aplicar rate limiting por IP, conta e telefone.
- Registar auditoria sem guardar imagens, nomes de crianças ou dados completos nos logs.
- Usar HTTPS, cookies Secure/HttpOnly/SameSite quando houver sessão.

## Uploads
- Usar upload direto para armazenamento privado através de URL pré-assinada curta.
- Validar MIME real por magic bytes, tamanho, dimensões e reprocessar a imagem.
- Remover EXIF/metadados.
- Gerar novo nome aleatório; nunca usar o nome original como caminho.
- Bloquear SVG, HTML, executáveis e ficheiros poliglotas.
- Antivírus e quarentena antes do acesso da produção.
- Expiração e eliminação automática após a finalidade da encomenda.

## Variáveis de ambiente para produção
- `MBWAY_PROVIDER_URL`
- `MBWAY_API_KEY`
- `PAYMENT_WEBHOOK_SECRET`
- `UPLOAD_PROVIDER_URL` quando existir armazenamento privado para imagens
