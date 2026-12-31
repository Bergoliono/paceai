# Técnico de treino (nome a definir em `js/marca.js`)
Técnico de ciclismo e corrida com IA. Site estático + uma função na Vercel.

- `js/treino.js`: regras do treino (limites, faixas, semana base, conferência). Usado pelo app e pelo servidor.
- `js/app.js`: telas. `js/dados.js`: conta e dados (Firebase).
- `api/planilha.js`: confere o login, conta o uso, pede a semana à IA e só aceita o que passa nas regras.
- `firestore.rules`: precisa ser publicado no console do Firebase. Sem isso a IA fica desligada e o app usa a semana base.

Testes: `npm test`. Variáveis: `ANTHROPIC_API_KEY`, `LIMITE_PLANILHAS` (padrão 10 por conta, enquanto testamos).
A versão antiga está na branch `versao-antiga`.
