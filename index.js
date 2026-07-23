const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

function isValidCPF(cpf) {
  cpf = cpf.replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== parseInt(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  return digit === parseInt(cpf[10]);
}

function isValidCNPJ(cnpj) {
  cnpj = cnpj.replace(/\D/g, '');
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(cnpj[i]) * w1[i];
  let digit = sum % 11;
  if (digit < 2) digit = 0; else digit = 11 - digit;
  if (digit !== parseInt(cnpj[12])) return false;

  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  sum = 0;
  for (let i = 0; i < 13; i++) sum += parseInt(cnpj[i]) * w2[i];
  digit = sum % 11;
  if (digit < 2) digit = 0; else digit = 11 - digit;
  return digit === parseInt(cnpj[13]);
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

app.get('/cpf/:document', (req, res) => {
  const doc = req.params.document;
  const valid = isValidCPF(doc);
  res.json({
    status: 'success',
    data: {
      document: doc.replace(/\D/g, ''),
      formatted: doc.replace(/\D/g, '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'),
      type: 'CPF',
      valid,
      message: valid ? 'CPF válido' : 'CPF inválido'
    },
    cached: false
  });
});

app.get('/cnpj/:document', (req, res) => {
  const doc = req.params.document;
  const valid = isValidCNPJ(doc);
  res.json({
    status: 'success',
    data: {
      document: doc.replace(/\D/g, ''),
      formatted: doc.replace(/\D/g, '').replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'),
      type: 'CNPJ',
      valid,
      message: valid ? 'CNPJ válido' : 'CNPJ inválido'
    },
    cached: false
  });
});

app.post('/validate', (req, res) => {
  const { document } = req.body;
  if (!document) {
    return res.status(400).json({ status: 'error', message: 'O campo "document" é obrigatório' });
  }

  const clean = document.replace(/\D/g, '');
  let result;

  if (clean.length === 11) {
    const valid = isValidCPF(clean);
    result = {
      document: clean,
      formatted: clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'),
      type: 'CPF',
      valid,
      message: valid ? 'CPF válido' : 'CPF inválido'
    };
  } else if (clean.length === 14) {
    const valid = isValidCNPJ(clean);
    result = {
      document: clean,
      formatted: clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'),
      type: 'CNPJ',
      valid,
      message: valid ? 'CNPJ válido' : 'CNPJ inválido'
    };
  } else {
    return res.status(400).json({ status: 'error', message: 'Documento deve ter 11 (CPF) ou 14 (CNPJ) dígitos' });
  }

  res.json({ status: 'success', data: result, cached: false });
});

app.post('/generate', (req, res) => {
  const { type, masked } = req.body;
  if (type === 'CPF' || !type) {
    const n9 = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('');
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(n9[i]) * (10 - i);
    let d1 = (sum * 10) % 11; if (d1 === 10) d1 = 0;
    sum = 0;
    const cpf9 = n9 + d1;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf9[i]) * (11 - i);
    let d2 = (sum * 10) % 11; if (d2 === 10) d2 = 0;
    const full = cpf9 + d2;
    return res.json({
      status: 'success',
      data: {
        document: full,
        formatted: masked ? full.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : full,
        type: 'CPF',
        valid: true
      }
    });
  }

  if (type === 'CNPJ') {
    const n12 = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += parseInt(n12[i]) * w1[i];
    let d1 = sum % 11; if (d1 < 2) d1 = 0; else d1 = 11 - d1;
    const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    sum = 0;
    const cnpj12 = n12 + d1;
    for (let i = 0; i < 13; i++) sum += parseInt(cnpj12[i]) * w2[i];
    let d2 = sum % 11; if (d2 < 2) d2 = 0; else d2 = 11 - d2;
    const full = cnpj12 + d2;
    return res.json({
      status: 'success',
      data: {
        document: full,
        formatted: masked ? full.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : full,
        type: 'CNPJ',
        valid: true
      }
    });
  }

  res.status(400).json({ status: 'error', message: 'Tipo deve ser "CPF" ou "CNPJ"' });
});

app.post('/batch', (req, res) => {
  const { documents } = req.body;
  if (!Array.isArray(documents) || documents.length === 0) {
    return res.status(400).json({ status: 'error', message: 'Envie um array "documents" com os documentos a validar' });
  }

  const results = documents.map(doc => {
    const clean = doc.replace(/\D/g, '');
    if (clean.length === 11) {
      return { input: doc, type: 'CPF', valid: isValidCPF(clean) };
    }
    if (clean.length === 14) {
      return { input: doc, type: 'CNPJ', valid: isValidCNPJ(clean) };
    }
    return { input: doc, type: 'unknown', valid: false };
  });

  res.json({
    status: 'success',
    data: {
      total: results.length,
      valid: results.filter(r => r.valid).length,
      invalid: results.filter(r => !r.valid).length,
      results
    },
    cached: false
  });
});

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint não encontrado' });
});

app.listen(PORT, () => console.log(`CPF/CNPJ Validator API rodando na porta ${PORT}`));

module.exports = { app };
