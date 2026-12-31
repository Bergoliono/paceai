import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/treino.js';
const p = { esporte: 'Ciclismo', ftp: '220', modo: 'Potência (watts)' };
test('FTP de 3 anos atrás não vira alvo; recente vira; de meses atrás entra com desconto', () => {
  assert.equal(T.modoReal({ ...p, marcaQuando: '1 a 3 anos atrás' }), 'esforco'); assert.equal(T.modoReal({ ...p, marcaQuando: 'Mais de 3 anos atrás' }), 'esforco');
  assert.equal(T.alvo(2, { ...p, marcaQuando: 'Últimos 2 meses' }), '123 a 165 W'); assert.equal(T.marcaAtual({ ...p, marcaQuando: '2 a 12 meses atrás' }, 'ftp'), 198); assert.equal(T.modoReal(p), 'potencia');
  assert.equal(T.modoReal({ esporte: 'Corrida', t5k: '22', modo: 'Ritmo (min por km)', marcaQuando: 'Mais de 3 anos atrás' }), 'esforco');
});
