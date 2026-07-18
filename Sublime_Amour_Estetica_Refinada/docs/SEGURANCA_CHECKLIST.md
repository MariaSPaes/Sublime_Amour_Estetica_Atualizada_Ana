# Checklist de segurança

- [ ] HTTPS e HSTS em produção
- [ ] CSP sem `unsafe-inline` ou `unsafe-eval` após definir o domínio
- [ ] CORS restrito ao domínio oficial
- [ ] CSRF para sessões baseadas em cookies
- [ ] Rate limiting e proteção anti-bot no checkout
- [ ] Validação server-side com esquema estrito
- [ ] Preços recalculados no servidor
- [ ] Segredos apenas em variáveis de ambiente do backend
- [ ] Webhooks com assinatura e idempotência
- [ ] Upload privado, reprocessado e sem EXIF
- [ ] Backups cifrados e teste de restauração
- [ ] Logs redigidos e retenção definida
- [ ] Dependências atualizadas e scan no CI
- [ ] Revisão jurídica de GDPR, consumo e produtos personalizados
