# MeuGestor — SaaS de Gestão para Locadoras de Equipamentos para Festas

Sistema SaaS multi-empresa (multi-tenant) voltado para empresas de aluguel de brinquedos infantis, infláveis, jogos de mesa e cadeiras e equipamentos para eventos.

## Principais Módulos

- **Gestão de Rotas de Entregas e Retiradas (`/rotas`)**:
  - Distribuição de entregas e retiradas entre múltiplos entregadores com ordem de paradas (`Parada #1, #2...`).
  - **Romaneio de Carga Consolidado** automático por entregador (soma total dos equipamentos a carregar no veículo).
  - Envio da rota completa no WhatsApp do entregador com 1 clique.
  - Visão mobile para o entregador logado com link direto para Google Maps, WhatsApp do cliente e atualização de status.
  - Impressão da Folha de Rota em A4.
- **Ordens de Serviço (`/ordens`)**:
  - Cadastro rápido de cliente ou seleção de existente, datas/horários de entrega e retirada, equipamentos/quantidades, valor total, **sinal de 50%** e forma de pagamento.
  - Impressão/PDF profissional A4, cópia em formato de texto e envio direto via WhatsApp para Cliente e Entregador.
- **CRM — Gestão de Clientes (`/crm`)**:
  - Histórico automático de locações, frequência, faturamento e margem de contribuição por cliente.
  - **Alertas automáticos de 1 ano** desde a última locação para campanhas de fidelização no WhatsApp.
  - Histórico de atendimentos vinculado ao cliente.
- **Financeiro Integrado (`/financeiro`)**:
  - Alimentado automaticamente via trigger no Postgres sempre que uma OS é criada, atualizada ou tem sinal/saldo marcado como pago.
  - Controle de entradas, saídas, sinais pagos e valores pendentes.
  - Relatório de **Faturamento e Margem de Contribuição por Equipamento/Brinquedo**.
- **Relatórios e Impressões (`/relatorios`)**:
  - Relatórios gerenciais por período prontos para impressão/PDF.
- **Multi-usuários e Permissões (`/usuarios`)**:
  - Isolamento completo entre empresas via **Row-Level Security (RLS)** no Supabase.
  - Admin da empresa cria outros admins, colaboradores e entregadores, liberando módulos individualmente.

## Configuração (Supabase + Local + Vercel)

1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor** do Supabase, execute o arquivo `supabase/migrations/20261205000001_initial_schema.sql`.
3. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (usada apenas no servidor, nunca exposta no navegador)
4. Instale e rode localmente:
   ```bash
   npm install
   npm run dev
   ```
5. Para publicar na **Vercel**, envie este repositório para o GitHub, importe o projeto na Vercel e adicione as mesmas variáveis de ambiente em **Project Settings → Environment Variables**.
