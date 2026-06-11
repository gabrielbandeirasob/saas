export const demoDepartments = [
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Atendimento",
    description: "Fila principal para tickets e solicitacoes de clientes.",
    email: "atendimento@demo.local",
    is_active: true,
    created_at: "2026-06-09T00:00:00.000Z"
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    name: "Ouvidoria",
    description: "Tratativas sensiveis, escalonamentos e auditoria.",
    email: "ouvidoria@demo.local",
    is_active: true,
    created_at: "2026-06-09T00:00:00.000Z"
  }
];

export const demoRoles = [
  {
    id: "admin",
    name: "Administrador",
    description: "Acesso completo a configuracao do tenant, usuarios e departamentos.",
    is_system: true
  },
  {
    id: "agent",
    name: "Atendente",
    description: "Atuacao nas filas operacionais e acompanhamento de tickets.",
    is_system: true
  },
  {
    id: "auditor",
    name: "Auditor",
    description: "Consulta de registros, trilhas de auditoria e indicadores.",
    is_system: true
  }
];

export const demoProfiles = [
  {
    id: "demo-user",
    full_name: "Admin Demo",
    email: "admin@demo.local",
    status: "active",
    created_at: "2026-06-09T00:00:00.000Z"
  }
];

export const demoContacts = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    tenant_id: "demo-tenant",
    full_name: "Marina Costa",
    email: "marina@cliente.local",
    phone: "+55 11 99999-0001"
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    tenant_id: "demo-tenant",
    full_name: "Rafael Lima",
    email: "rafael@cliente.local",
    phone: "+55 21 98888-0002"
  }
];

export const demoTickets = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    tenant_id: "demo-tenant",
    protocol: "ATD-20260609-001",
    subject: "Solicitacao de segunda via de boleto",
    description: "Cliente pediu reenvio do boleto e confirmacao de prazo de vencimento.",
    status: "open",
    priority: "normal",
    channel: "email",
    contact_id: demoContacts[0].id,
    department_id: demoDepartments[0].id,
    assigned_to: "demo-user",
    created_by: "demo-user",
    last_message_at: "2026-06-09T18:15:00.000Z",
    created_at: "2026-06-09T18:00:00.000Z",
    updated_at: "2026-06-09T18:15:00.000Z",
    contacts: demoContacts[0],
    departments: { id: demoDepartments[0].id, name: "Atendimento" },
    assignee: { id: "demo-user", full_name: "Admin Demo", email: "admin@demo.local" }
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    tenant_id: "demo-tenant",
    protocol: "ATD-20260609-002",
    subject: "Reclamacao sobre atraso no retorno",
    description: "Manifestacao escalada para ouvidoria por falta de resposta no prazo.",
    status: "pending",
    priority: "high",
    channel: "portal",
    contact_id: demoContacts[1].id,
    department_id: demoDepartments[1].id,
    assigned_to: null,
    created_by: "demo-user",
    last_message_at: "2026-06-09T19:35:00.000Z",
    created_at: "2026-06-09T19:20:00.000Z",
    updated_at: "2026-06-09T19:35:00.000Z",
    contacts: demoContacts[1],
    departments: { id: demoDepartments[1].id, name: "Ouvidoria" },
    assignee: null
  }
];

export const demoTicketMessages = [
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    tenant_id: "demo-tenant",
    ticket_id: demoTickets[0].id,
    contact_id: demoContacts[0].id,
    sender_profile_id: null,
    direction: "inbound",
    body: "Oi, preciso da segunda via do boleto deste mes.",
    is_private: false,
    created_at: "2026-06-09T18:00:00.000Z",
    contacts: demoContacts[0],
    sender: null
  },
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    tenant_id: "demo-tenant",
    ticket_id: demoTickets[0].id,
    contact_id: null,
    sender_profile_id: "demo-user",
    direction: "outbound",
    body: "Marina, ja reenviei o boleto e deixei o vencimento confirmado.",
    is_private: false,
    created_at: "2026-06-09T18:15:00.000Z",
    contacts: null,
    sender: { full_name: "Admin Demo", email: "admin@demo.local" }
  },
  {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    tenant_id: "demo-tenant",
    ticket_id: demoTickets[1].id,
    contact_id: demoContacts[1].id,
    sender_profile_id: null,
    direction: "inbound",
    body: "Estou aguardando retorno ha dois dias e preciso de prioridade.",
    is_private: false,
    created_at: "2026-06-09T19:35:00.000Z",
    contacts: demoContacts[1],
    sender: null
  }
];

export const demoTicketTimeline = [
  {
    id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    tenant_id: "demo-tenant",
    ticket_id: demoTickets[0].id,
    actor_profile_id: "demo-user",
    kind: "created",
    body: "Ticket criado no canal E-mail.",
    metadata: {},
    created_at: "2026-06-09T18:00:00.000Z"
  },
  {
    id: "99999999-9999-4999-8999-999999999999",
    tenant_id: "demo-tenant",
    ticket_id: demoTickets[1].id,
    actor_profile_id: "demo-user",
    kind: "created",
    body: "Ticket criado no portal.",
    metadata: {},
    created_at: "2026-06-09T19:20:00.000Z"
  }
];
