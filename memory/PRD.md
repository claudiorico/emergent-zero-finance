# ZeroShare Finance - PRD (Product Requirements Document)

## Declaração do Problema Original
Aplicativo web de gestão de investimentos com foco total em privacidade (privacy-first). Princípio "zero-knowledge" onde nenhum dado financeiro sensível é armazenado no backend. Toda persistência e criptografia ocorrem no lado do cliente usando IndexedDB e AES-256-GCM.

## Requisitos do Produto

### Gerenciamento de Ativos
- [x] Suporte a Ações, FIIs, Fundos, Renda Fixa, Cripto, Internacional

### Privacidade
- [x] Criptografia client-side com chave derivada da senha do usuário
- [x] Backend serve apenas para cache de preços e funcionalidades não sensíveis

### APIs de Cotação
- [x] Yahoo Finance (ações/FIIs)
- [x] CoinGecko (criptomoedas)

### Autenticação
- [x] Sistema mock local (mockAuth.js)
- [ ] Firebase (Google, Email/Senha) - Implementação real adiada

### Funcionalidades Principais
- [x] Dashboard com métricas e gráficos
- [x] Gestão de portfólios customizáveis com alocação percentual
- [x] Gestão de ativos dentro das carteiras com alocação alvo
- [x] Busca automática de nome de ativos
- [x] Configuração de categorias de investimento personalizadas
- [x] **Importação de extratos da B3 (.xlsx)** - ATUALIZADO 20/01/2026
  - Suporte a arquivos `negociacao-*.xlsx` e `movimentacao-*.xlsx`
  - Parse de transações (Compra, Venda, Bonificação, Resgate)
  - Parse de proventos (Dividendo, JCP, Rendimento, Juros, Aluguel)
- [ ] Balanceamento inteligente com sugestões de compra/venda
- [ ] Controle de Proventos (página dedicada)
- [ ] Pré-cálculo de Imposto de Renda (IRPF) e DARF
- [ ] Histórico de ativos deletados (página dedicada)

## Arquitetura

### Tech Stack
- **Frontend:** React + Vite + Tailwind CSS + Shadcn/UI
- **Backend:** FastAPI (Python)
- **Banco de Dados:** MongoDB (backend cache) + IndexedDB (dados do usuário)
- **Autenticação:** Mock local (Firebase planejado)

### Estrutura de Arquivos Principal
```
/app/
├── backend/
│   └── server.py          # API FastAPI
├── frontend/src/
│   ├── lib/
│   │   ├── b3Import.js    # Parser de extratos B3
│   │   ├── storage.js     # IndexedDB + Criptografia
│   │   └── mockAuth.js    # Auth mock
│   ├── contexts/          # React Context (Auth, Portfolio, Theme, Price)
│   ├── pages/             # Páginas da aplicação
│   └── components/        # Componentes UI
```

## O que foi implementado

### 20/01/2026 - Parser B3 Atualizado
- Atualizado `/app/frontend/src/lib/b3Import.js` para suportar novos formatos
- Arquivo `negociacao-*.xlsx`: Headers "Data do Negócio", "Código de Negociação"
- Arquivo `movimentacao-*.xlsx`: Headers "Entrada/Saída", "Data", "Movimentação", "Produto"
- Novos tipos de transação: `bonus` (bonificação)
- Novos tipos de provento: `rent` (rendimento FII), `interest` (juros), `loan` (aluguel de ações)
- **Testado e funcionando**: 100% de sucesso nos testes automatizados

### Anteriormente Implementado
- Dashboard com cards de métricas e gráficos
- Criação/gerenciamento de carteiras com alocação percentual
- Adição/edição/exclusão de ativos
- Busca automática do nome do ativo via API
- Gerenciamento de categorias na página de Configurações
- Sistema de autenticação mock

## Backlog Priorizado

### P0 - Crítico
- [x] ~~Parser B3 para novos formatos~~ (CONCLUÍDO)

### P1 - Alta Prioridade
- [ ] Exibir métricas calculadas nos cards de ativos (quantidade, valor investido, valor mercado, proventos)
- [ ] Criar página de Histórico de Ativos deletados

### P2 - Média Prioridade
- [ ] Implementar cálculos de Imposto de Renda (IRPF/DARF)
- [ ] Desenvolver página de Analytics com gráficos e benchmarks
- [ ] Página dedicada de Proventos

### P3 - Baixa Prioridade
- [ ] Autenticação real com Firebase
- [ ] Balanceamento inteligente de carteira

## Credenciais de Teste
- **Conta mock:** Qualquer email/senha (ex: teste@teste.com / senha123)
- **Arquivos de teste B3:** `/app/test_files/negociacao.xlsx`, `/app/test_files/movimentacao.xlsx`
