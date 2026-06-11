# Planos

Planos comerciais ficam em `subscription_plans` e sao expandidos pela migration `010_saas_admin_billing_domains.sql`.

Planos iniciais:

- Gratuito
- Basico
- Profissional
- Empresarial
- Personalizado

Recursos ficam em `features`, `plan_features` e `tenant_feature_overrides`. Overrides por tenant permitem excecoes sem mudar o plano global.
