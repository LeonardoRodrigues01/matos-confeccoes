const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const db = require('./db');
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'segredo-jwt-matos-confeccoes-2026';

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { erro: 'Muitas tentativas. Aguarde 15 minutos.' }
});

const pastaUploads = path.join(__dirname, 'uploads');
if (!fs.existsSync(pastaUploads)) fs.mkdirSync(pastaUploads);
app.use('/uploads', express.static(pastaUploads));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, pastaUploads),
  filename: (req, file, cb) => cb(null, `produto-${Date.now()}${path.extname(file.originalname).toLowerCase()}`)
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ok = /jpeg|jpg|png|webp|gif/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Apenas imagens JPG, PNG, WEBP ou GIF.'), ok);
  }
});

const limparTexto = (t) => String(t || '').replace(/[<>]/g, '').trim();

function validarCPF(cpf) {
  const c = String(cpf || '').replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  let s = 0, r;
  for (let i = 0; i < 9; i++) s += parseInt(c[i]) * (10 - i);
  r = (s * 10) % 11; if (r >= 10) r = 0;
  if (r !== parseInt(c[9])) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += parseInt(c[i]) * (11 - i);
  r = (s * 10) % 11; if (r >= 10) r = 0;
  return r === parseInt(c[10]);
}

function validarEmailReal(email) {
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) return false;
  const bloqueados = ['teste.com', 'test.com', 'exemplo.com', 'tempmail.com', '10minutemail.com', 'yopmail.com', 'mailinator.com'];
  return !bloqueados.includes(email.split('@')[1].toLowerCase());
}

function extrairToken(req) {
  const auth = req.headers['authorization'];
  if (!auth) return null;
  return auth.startsWith('Bearer ') ? auth.slice(7) : auth;
}

function verificarAdmin(req, res, next) {
  const token = extrairToken(req);
  if (!token) return res.status(401).json({ message: 'Token não fornecido.' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ message: 'Acesso restrito.' });
    req.admin = decoded;
    next();
  } catch (e) {
    res.status(401).json({ message: 'Sessão expirada. Faça login novamente.' });
  }
}

function verificarCliente(req, res, next) {
  const token = extrairToken(req);
  if (!token) return res.status(401).json({ message: 'Faça login para comprar.' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'cliente') return res.status(403).json({ message: 'Token inválido.' });
    req.cliente = decoded;
    next();
  } catch (e) {
    res.status(401).json({ message: 'Sessão expirada. Entre na sua conta novamente.' });
  }
}

app.post('/login', limitadorAuth, (req, res) => {
  if (req.body.senha === (process.env.ADMIN_PASS || 'admin123')) {
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '4h' });
    return res.json({ token });
  }
  res.status(401).json({ message: 'Senha incorreta!' });
});

app.post('/clientes/cadastro', limitadorAuth, async (req, res) => {
  try {
    const nome = limparTexto(req.body.nome);
    const cpf = String(req.body.cpf || '').replace(/\D/g, '');
    const email = limparTexto(req.body.email).toLowerCase();
    const senha = String(req.body.senha || '');

    if (!nome || nome.length < 3) return res.status(400).json({ erro: 'Informe seu nome completo.' });
    if (!validarCPF(cpf)) return res.status(400).json({ erro: 'CPF inválido.' });
    if (!validarEmailReal(email)) return res.status(400).json({ erro: 'E-mail inválido ou temporário não permitido.' });
    if (senha.length < 6) return res.status(400).json({ erro: 'A senha deve ter no mínimo 6 caracteres.' });

    const [existentes] = await db.query('SELECT id FROM clientes WHERE email = ? OR cpf = ?', [email, cpf]);
    if (existentes.length > 0) return res.status(409).json({ erro: 'E-mail ou CPF já cadastrado.' });

    const senhaHash = await bcrypt.hash(senha, 10);
    const [result] = await db.query('INSERT INTO clientes (nome, cpf, email, senha) VALUES (?, ?, ?, ?)', [nome, cpf, email, senhaHash]);
    const token = jwt.sign({ id: result.insertId, nome, email, role: 'cliente' }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ id: result.insertId, nome, email, token });
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno ao cadastrar cliente.' });
  }
});

app.post('/clientes/login', limitadorAuth, async (req, res) => {
  try {
    const email = limparTexto(req.body.email).toLowerCase();
    const senha = String(req.body.senha || '');
    if (!email || !senha) return res.status(400).json({ erro: 'Informe e-mail e senha.' });

    const [rows] = await db.query('SELECT * FROM clientes WHERE email = ?', [email]);
    if (!rows.length || !(await bcrypt.compare(senha, rows[0].senha))) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const cliente = rows[0];
    const token = jwt.sign({ id: cliente.id, nome: cliente.nome, email: cliente.email, role: 'cliente' }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ id: cliente.id, nome: cliente.nome, email: cliente.email, token });
  } catch (e) {
    res.status(500).json({ erro: 'Erro ao realizar login.' });
  }
});

app.put('/clientes/redefinir-senha', limitadorAuth, async (req, res) => {
  try {
    const email = limparTexto(req.body.email).toLowerCase();
    const cpf = String(req.body.cpf || '').replace(/\D/g, '');
    const nova_senha = String(req.body.nova_senha || '');
    if (!email || !cpf || nova_senha.length < 6) return res.status(400).json({ erro: 'Preencha todos os dados corretamente.' });

    const [rows] = await db.query('SELECT id FROM clientes WHERE email = ? AND cpf = ?', [email, cpf]);
    if (!rows.length) return res.status(404).json({ erro: 'E-mail e CPF não conferem.' });

    const senhaHash = await bcrypt.hash(nova_senha, 10);
    await db.query('UPDATE clientes SET senha = ? WHERE id = ?', [senhaHash, rows[0].id]);
    res.json({ mensagem: 'Senha redefinida com sucesso! Faça login.' });
  } catch (e) {
    res.status(500).json({ erro: 'Erro ao redefinir senha.' });
  }
});

app.get('/produtos', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM produtos');
    res.json(rows);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.get('/produtos/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM produtos WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Não encontrado' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.post('/produtos', verificarAdmin, upload.single('foto'), async (req, res) => {
  try {
    const nome = limparTexto(req.body.nome);
    const categoria = limparTexto(req.body.categoria);
    const preco = Number(req.body.preco);
    const estoque = Number(req.body.estoque ?? 10);
    if (!nome || !categoria || preco <= 0 || estoque < 0) return res.status(400).json({ message: 'Dados inválidos.' });

    const urlFinal = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : (req.body.imagem_url || null);
    const [result] = await db.query('INSERT INTO produtos (nome, categoria, preco, estoque, imagem_url) VALUES (?, ?, ?, ?, ?)', [nome, categoria, preco, estoque, urlFinal]);
    res.status(201).json({ id: result.insertId, nome, categoria, preco, estoque, imagem_url: urlFinal });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.put('/produtos/:id', verificarAdmin, upload.single('foto'), async (req, res) => {
  try {
    const nome = limparTexto(req.body.nome);
    const categoria = limparTexto(req.body.categoria);
    const preco = Number(req.body.preco);
    const estoque = Number(req.body.estoque);
    if (!nome || !categoria || preco <= 0 || estoque < 0) return res.status(400).json({ message: 'Dados inválidos.' });

    const urlFinal = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : (req.body.imagem_url || null);
    await db.query('UPDATE produtos SET nome = ?, categoria = ?, preco = ?, estoque = ?, imagem_url = ? WHERE id = ?', [nome, categoria, preco, estoque, urlFinal, req.params.id]);
    res.json({ id: req.params.id, nome, categoria, preco, estoque, imagem_url: urlFinal });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.delete('/produtos/:id', verificarAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM produtos WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.get('/pedidos', verificarAdmin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM pedidos ORDER BY data_pedido DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.get('/meus-pedidos', verificarCliente, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, valor_total, itens_resumo, status, data_pedido FROM pedidos WHERE cliente_nome = ? ORDER BY data_pedido DESC', [req.cliente.nome]);
    res.json(rows);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.put('/pedidos/:id/status', verificarAdmin, async (req, res) => {
  try {
    const permitidos = ['Compra Aprovada', 'Separando Pedido', 'No Carro de Envio', 'Entregue', 'Cancelado'];
    if (!permitidos.includes(req.body.status)) return res.status(400).json({ message: 'Status inválido.' });
    await db.query('UPDATE pedidos SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    res.json({ id: req.params.id, status: req.body.status });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

app.post('/pedidos', verificarCliente, async (req, res) => {
  const cliente_nome = req.cliente.nome;
  const itens_resumo = limparTexto(req.body.itens_resumo);
  const valor_total = Number(req.body.valor_total);
  const itens = req.body.itens;
  if (!itens?.length || valor_total <= 0) return res.status(400).json({ message: 'Pedido inválido.' });

  const qtds = {};
  for (const i of itens) qtds[i.id] = (qtds[i.id] || 0) + 1;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const [id, qtd] of Object.entries(qtds)) {
      const [rows] = await conn.query('SELECT nome, estoque FROM produtos WHERE id = ? FOR UPDATE', [id]);
      if (!rows.length || rows[0].estoque < qtd) {
        await conn.rollback();
        return res.status(400).json({ message: `Estoque insuficiente para "${rows[0]?.nome || 'produto'}".` });
      }
      await conn.query('UPDATE produtos SET estoque = estoque - ? WHERE id = ?', [qtd, id]);
    }

    const [result] = await conn.query('INSERT INTO pedidos (cliente_nome, valor_total, itens_resumo) VALUES (?, ?, ?)', [cliente_nome, valor_total, itens_resumo]);
    await conn.commit();
    res.status(201).json({ id: result.insertId, cliente_nome, valor_total, itens_resumo });
  } catch (e) {
    await conn.rollback();
    res.status(500).json({ message: e.message });
  } finally {
    conn.release();
  }
});

app.listen(PORT, () => console.log(`Servidor JWT rodando em http://localhost:${PORT}`));

