# 🛏️ Matos Confecções — E-commerce & Painel Administrativo Full-Stack

Sistema web completo de catálogo, vendas, rastreamento de pedidos e gestão de estoque desenvolvido para a **Matos Confecções** (segmento de Cama, Mesa e Banho).

O projeto foi construído com foco em **arquitetura limpa, integridade transacional no banco de dados e segurança de aplicações web**.

---

## 📸 Demonstração do Projeto

![Captura 1](./frontend/screenshots/Captura1.png)
![Captura 2](./frontend/screenshots/Captura2.png)
![Captura 3](./frontend/screenshots/Captura3.png)
![Captura 4](./frontend/screenshots/Captura4.png)
![Captura 5](./frontend/screenshots/Captura5.png)
![Captura 7](./frontend/screenshots/Captura7.png)
![Captura 8](./frontend/screenshots/Captura8.png)
![Captura 9](./frontend/screenshots/Captura9.png)
![Captura 10](./frontend/screenshots/Captura10.png)

---

## 🚀 Funcionalidades Principais

### 🛍️ Vitrine do Cliente (`frontend/index.html`)
- **Catálogo Dinâmico e Filtros:** Listagem em tempo real integrada ao banco MySQL com filtragem por categorias (*Cama, Mesa, Banho*).
- **Cesta Persistente (`localStorage`):** Gaveta lateral interativa que mantém os itens salvos mesmo se o cliente recarregar a página, limpando automaticamente ao sair da conta.
- **Conta do Cliente e Rastreio:** Cadastro com validação matemática de CPF real, login, redefinição de senha e modal **"Meus Pedidos"** para acompanhar o status da entrega (*Compra Aprovada* → *Separando Pedido* → *No Carro de Envio* → *Entregue*).
- **Recibo de Compra:** Exibição automática do resumo detalhado do pedido logo após a finalização.

### 🛠️ Painel Administrativo (`frontend/admin.html`)
- **Dashboard de Indicadores (KPIs):** Cards em tempo real exibindo **Faturamento Válido**, **Pedidos Ativos**, **Ticket Médio** e **Alertas de Estoque Baixo**.
- **Gestão de Produtos (CRUD + Upload):** Cadastro, edição e exclusão de itens com envio de imagens direto para o servidor via `Multer`.
- **Monitoramento de Vendas em Tempo Real:** Alerta sonoro nativo (Web Audio API) e notificação visual sempre que um novo pedido é registrado.
- **Controle de Status:** Atualização rápida da etapa de entrega de cada pedido.

---

## 🔒 Segurança e Boas Práticas Implementadas

- **Criptografia de Senhas (`bcryptjs`):** Senhas dos clientes armazenadas exclusivamente em *hash* criptografado no MySQL.
- **Autenticação Stateless (`jsonwebtoken`):** Tokens JWT assinados com expiração automática (`4h` para administrador e `24h` para clientes) protegendo rotas sensíveis.
- **Proteção contra Força Bruta (`express-rate-limit`):** Limitação de tentativas consecutivas em rotas de autenticação.
- **Cabeçalhos HTTP Seguros (`helmet`):** Proteção contra vulnerabilidades web comuns.
- **Integridade de Estoque (Transações SQL):** Uso de `BEGIN TRANSACTION`, `FOR UPDATE` e `ROLLBACK` na finalização de pedidos para impedir vendas acima do estoque disponível.
- **Prevenção contra SQL Injection e XSS:** Consultas parametrizadas (`?`) e higienização de entradas de texto.

---

## 🛠️ Tecnologias Utilizadas

- **Front-end:** HTML5, CSS3 (Design Responsivo), JavaScript Vanilla (ES6+), Web Audio API
- **Back-end:** Node.js, Express.js, Multer, Bcryptjs, JSON Web Token (JWT), Helmet, Express Rate Limit
- **Banco de Dados:** MySQL 8

---

## 📂 Estrutura de Pastas

```text
matos-confeccoes/
├── backend/
│   ├── uploads/          # Imagens enviadas pelo painel admin
│   ├── .env.example      # Modelo de variáveis de ambiente
│   ├── db.js             # Pool de conexão com o MySQL
│   ├── package.json      # Dependências do servidor
│   └── server.js         # API REST, regras de negócio e middlewares JWT
├── frontend/
│   ├── screenshots/      # Capturas de tela do projeto para o README
│   ├── admin.html        # Interface do painel administrativo
│   ├── admin.js          # Lógica do painel, KPIs e alertas sonoros
│   ├── conta.js          # Gestão de sessão, login e cadastro do cliente
│   ├── index.html        # Vitrine principal da loja
│   ├── loja.js           # Carrinho, checkout e rastreio de pedidos
│   └── style.css         # Estilização e layout responsivo
├── .gitignore            # Arquivos sensíveis e dependências ignoradas
├── LICENSE               # Direitos autorais reservados
└── README.md             # Documentação do projeto
```

---

## ⚙️ Como Executar o Projeto Localmente

### 1. Pré-requisitos
- [Node.js](https://nodejs.org) instalado
- [MySQL Server](https://mysql.com) ativo

### 2. Configurar o Banco de Dados
Execute os comandos abaixo no seu MySQL Workbench para criar o banco e as tabelas:

```sql
CREATE DATABASE IF NOT EXISTS matosconfeccoes;
USE matosconfeccoes;

CREATE TABLE produtos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  preco DECIMAL(10, 2) NOT NULL,
  estoque INT NOT NULL DEFAULT 10,
  imagem_url VARCHAR(255)
);

CREATE TABLE clientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  cpf VARCHAR(14) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_nome VARCHAR(100) NOT NULL,
  valor_total DECIMAL(10, 2) NOT NULL,
  itens_resumo TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Compra Aprovada',
  data_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3. Configurar e Iniciar o Back-end
```bash
cd backend
npm install
cp .env.example .env
# Edite o arquivo .env com sua senha do MySQL e senha de administrador
node server.js
```
O servidor estará ativo em `http://localhost:3000`.

### 4. Abrir o Front-end
Abra o arquivo `frontend/index.html` no navegador (ou utilize a extensão **Live Server** no VS Code).

---

## 👤 Autor

Desenvolvido por **Leonardo Rodrigues de Matos**
