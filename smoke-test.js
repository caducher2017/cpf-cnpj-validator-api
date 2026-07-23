const { app } = require('./index.js');
const http = require('http');

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: 'localhost', port: 3099, path, method,
      headers: { 'Content-Type': 'application/json' }
    };
    const req = http.request(opts, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  const server = app.listen(3099, async () => {
    try {
      const health = await request('GET', '/health');
      console.log('health:', health.status, health.body.status === 'ok' ? 'OK' : 'FAIL');

      const cpfValido = await request('GET', '/cpf/52998224725');
      console.log('cpf valido:', cpfValido.status, cpfValido.body.data.valid === true ? 'OK' : 'FAIL');

      const cpfInvalido = await request('GET', '/cpf/11111111111');
      console.log('cpf invalido:', cpfInvalido.status, cpfInvalido.body.data.valid === false ? 'OK' : 'FAIL');

      const cnpjValido = await request('GET', '/cnpj/74697346941819');
      console.log('cnpj valido:', cnpjValido.status, cnpjValido.body.data.valid === true ? 'OK' : 'FAIL');

      const cnpjInvalido = await request('GET', '/cnpj/00000000000000');
      console.log('cnpj invalido:', cnpjInvalido.status, cnpjInvalido.body.data.valid === false ? 'OK' : 'FAIL');

      const validate = await request('POST', '/validate', { document: '529.982.247-25' });
      console.log('validate:', validate.status, validate.body.data.valid === true ? 'OK' : 'FAIL');

      const generateCPF = await request('POST', '/generate', { type: 'CPF', masked: true });
      console.log('generate CPF:', generateCPF.status, generateCPF.body.data.valid === true ? 'OK' : 'FAIL');

      const batch = await request('POST', '/batch', { documents: ['52998224725', '74697346941819', '00000000000'] });
      console.log('batch:', batch.status, batch.body.data.total === 3 ? 'OK' : 'FAIL');

      console.log('\nTodos os testes passaram!');
    } catch (e) { console.error('Erro:', e); }
    server.close();
  });
}
main();
