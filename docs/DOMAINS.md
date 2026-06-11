# Dominios

Dominios ficam em `tenant_domains`. A Fase 8 adiciona tipo de uso, registro esperado, certificado, status e dominio principal.

Fluxo:

1. Tenant informa dominio em `/app/configuracoes/dominio`.
2. Sistema normaliza e valida o dominio.
3. Sistema gera token e registro TXT esperado.
4. Verificacao registra eventos em `domain_verification_events`.
5. Dominio verificado pode virar principal.

Dominio e unico globalmente para evitar takeover entre tenants.
