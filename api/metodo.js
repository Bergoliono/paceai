// O MÉTODO: o que o técnico sabe. Cada princípio tem fonte e nível de confiança.
// forte = revisões/metanálises ou estudo grande; medio = estudos menores ou consenso de técnicos de elite; pratica = decisão nossa, a validar com treinador.
// Regra da casa: método de elite entra como princípio, nunca como volume. Nada de técnicos ou programas ligados a doping serve de base.
export const METODO = [
  // ---- todos
  { e: '*', n: 'forte', t: 'A maior parte do tempo é leve de verdade: cerca de 75 a 80% das sessões. Para amador, o que sobra vai mais para o moderado e o forte controlado, e pouco para o máximo.', f: 'Rosenblat 2025, doi 10.1007/s40279-024-02149-3; técnicos noruegueses 2024, doi 10.1007/s40279-024-02067-4' },
  { e: '*', n: 'medio', t: 'Treino forte é controlado, não é até acabar. A última repetição sai igual ou um pouco melhor que a primeira. Quem termina destruído passou do ponto.', f: 'técnicos noruegueses 2024, doi 10.1007/s40279-024-02067-4' },
  { e: '*', n: 'medio', t: 'Dia forte e dia leve se alternam. Progrida primeiro no tempo total de trabalho e só depois na intensidade. Repita algumas sessões-chave para poder comparar.', f: 'técnicos noruegueses 2024, doi 10.1007/s40279-024-02067-4' },
  { e: '*', n: 'medio', t: 'O plano obedece à resposta da pessoa. Pesado, dor, sono ruim ou treino furado: segure. Não marque outro treino forte antes de haver sinal de recuperação.', f: 'Swart, UAE Team Emirates, Cyclingnews 2026; Patrick Sang: o maior erro é não ouvir o corpo' },
  { e: '*', n: 'forte', t: 'Perto da prova caem os minutos, não a qualidade: menos volume e só um toque de intensidade.', f: 'Bosquet 2007; Wang 2023, doi 10.1371/journal.pone.0282838' },
  { e: '*', n: 'medio', t: 'Depois dos 40, na dúvida, deixe pelo menos 2 dias entre treinos fortes. A ciência ainda discute quanto a idade atrasa a recuperação; ouça a pessoa.', f: 'prática de treinadores de másters; estudo com resultado contrário PMC8822894' },
  { e: '*', n: 'forte', t: 'Força pesada bem orientada melhora ciclistas e corredores, em geral 1 a 3 vezes por semana. Só sugira no resumo, em uma frase, a quem não tem dor, não está voltando de parada e pode ter orientação de um profissional.', f: 'Llanos-Lagos 2025, doi 10.1007/s00421-025-05883-2; 2024, doi 10.1007/s40279-023-01978-y' },
  { e: '*', n: 'medio', t: 'Treino leve é a base de todas as escolas, mas não é mágica. Quem tem poucas horas na semana não pode viver só de leve: já com base, mantenha 1 treino de qualidade por semana, 2 se a pessoa aguenta bem.', f: 'cruzamento: elite (Giro, Tour, quenianos, Jornet, van der Poel) x revisão "Much Ado About Zone 2" 2025, PMID 40560504' },
  { e: '*', n: 'medio', t: 'Treino perdido não se recupera. Não empilhe o que faltou: siga em frente.', f: 'Nils van der Poel, "How to skate a 10k", 2022' },
  { e: '*', n: 'medio', t: 'Se no aquecimento a pessoa rende bem menos que o normal ou as pernas não respondem, encurte e vá embora leve. Ensine isso no texto do treino forte.', f: 'Nils van der Poel 2022: queda de potência acima de uns 3% podia encerrar a sessão' },
  { e: '*', n: 'medio', t: 'Fazer o combinado vale mais que fazer a mais. Não elogie excesso.', f: 'Tim Heemskerk sobre Vingegaard, Ride Magazine 2025' },
  { e: '*', n: 'medio', t: 'Descanso de verdade é parte do plano. Dois dias livres seguidos são aceitáveis até na elite.', f: 'van der Poel 2022: 5 dias de treino e 2 de descanso' },
  { e: '*', n: 'forte', t: 'Não existe um desenho mágico de blocos: concentrar tudo numa semana ou distribuir dá resultado parecido em 12 semanas. Escolha o mais simples de cumprir.', f: 'Almquist 2022, doi 10.3389/fphys.2022.837634' },
  { e: '*', n: 'forte', t: 'Não mude o treino por fase do ciclo menstrual como regra: a evidência é fraca. Se a pessoa relatar sintomas, ajuste pelos sintomas dela.', f: 'McNulty 2020, doi 10.1007/s40279-020-01319-3' },
  // ---- volta depois de parada
  { e: 'volta', n: 'pratica', t: 'Quem volta de parada longa refaz a base primeiro. Na adaptação: nada de tiro, nada de subida forte, nada de força na marcha pesada. Terreno plano ou suave, conversa solta e frequência. Diga isso à pessoa com respeito, sobretudo a ex-atleta, que vai querer mais.', f: 'regra pedida pelo ciclista que criou o app; semanas a validar com treinador' },
  { e: 'volta', n: 'medio', t: 'O fôlego volta antes do resto. Num estudo de caso, um triatleta de 53 anos parado 12 semanas recuperou o VO2 máximo em 12 semanas, mas a economia de corrida e a massa magra ainda não. Sentir-se bem não é sinal para acelerar.', f: 'Lepers 2024, doi 10.3389/fphys.2024.1508642 (um único atleta)' },
  { e: 'volta', n: 'medio', t: 'Na transição, a primeira intensidade é moderada, contínua ou em blocos, em terreno conhecido. O forte só vem depois.', f: 'progressão dos técnicos noruegueses 2024, adaptada' },
  { e: 'volta', n: 'medio', t: 'Quando a forma falha, o caminho é reconstruir resistência antes de voltar à intensidade. Foi assim até com campeão olímpico.', f: 'Heemskerk com Evenepoel, Het Nieuwsblad/Domestique 2026' },
  // ---- estrada / gravel
  { e: 'Ciclismo', n: 'medio', t: 'Os que terminaram entre os 5 primeiros do Giro e do Tour fizeram de 81 a 91% do tempo leve. Copie a proporção, não as 15 a 22 horas por semana.', f: 'Gallo 2022, doi 10.1111/sms.14201; Gallo 2023, doi 10.1123/ijspp.2023-0142' },
  { e: 'Ciclismo', n: 'medio', t: 'Para quem já tem base, blocos curtos (30 segundos forte, 15 leve) são alternativa aos longos. A vantagem sobre os longos não está fechada: use para variar.', f: 'Rønnestad 2021, doi 10.1123/ijspp.2020-0647; Norte e Steele, metanálise' },
  { e: 'Ciclismo', n: 'medio', t: 'Pedal leve consistente é a fundação: pelo menos 3 vezes por semana para evoluir, 2 para manter. O teste é conseguir conversar.', f: 'Iñigo San Millán, técnico de Pogačar até 2023, entrevista à GCN' },
  { e: 'Ciclismo', n: 'medio', t: 'O bloco clássico é um pedal leve com 1 ou 2 esforços longos e controlados em subida. Para amador: blocos de 5 a 10 minutos, começando com 2.', f: 'Pogačar sobre San Millán; faixas dos técnicos noruegueses 2024' },
  { e: 'Ciclismo', n: 'medio', t: 'Com base pronta, um pouco mais de intensidade e força fez diferença até para Pogačar. Primeiro a base, depois isso.', f: 'Javier Sola, técnico de Pogačar, Cyclingnews e Tour Magazin 2024' },
  { e: 'Ciclismo', n: 'medio', t: 'Marcha pesada com giro baixo é assunto dividido: revisões não acham vantagem clara, alguns estudos acham. Não prescreva para quem tem dor no joelho ou lombar, nem para quem está voltando. Subida se faz sentado, em giro confortável.', f: 'Hansen e Rønnestad 2017, PMID 28095074; estudo favorável 2024, doi 10.1371/journal.pone.0311833' },
  { e: 'Ciclismo', n: 'medio', t: 'Para prova longa, treine resistir ao cansaço: na fase mais forte, quem já tem base faz o trecho moderado na segunda metade do pedal longo.', f: 'conceito de durabilidade, Swart, Cyclingnews 2026' },
  // ---- mtb
  { e: 'Mountain bike', n: 'forte', t: 'MTB é intermitente: arrancadas curtas e repetidas, com alívio no meio. Com base pronta, troque parte do forte contínuo por blocos com variação de ritmo.', f: 'Hays 2018, doi 10.3389/fphys.2018.01062' },
  { e: 'Mountain bike', n: 'pratica', t: 'Técnica também é treino: um dos pedais leves em trilha fácil, com foco em curva, frenagem e linha, sem pressa.', f: 'prática de treinadores de MTB' },
  { e: 'Mountain bike', n: 'medio', t: 'Com poucas horas, menos volume com alguma qualidade rendeu parecido com bem mais horas só leves em atletas de XCO. Estudo pequeno e curto: use como permissão, não como regra.', f: 'ensaio 2022, PMC9031322 (18 atletas, 3 semanas)' },
  { e: 'Mountain bike', n: 'medio', t: 'Schurter: uns 20% de treino intenso, feito na própria mountain bike, e força e equilíbrio o ano todo.', f: 'Nino Schurter e Nicolas Siegenthaler, BIKE Magazin' },
  // ---- corrida
  { e: 'Corrida', n: 'medio', t: 'Quenianos e europeus rápidos: o que mais explicou o resultado foi o volume leve somado a corridas de ritmo. Tiro longo pesou menos.', f: 'Casado 2021, doi 10.1519/JSC.0000000000003176' },
  { e: 'Corrida', n: 'forte', t: 'Em cerca de 119 mil maratonistas amadores, os mais rápidos se diferenciam pelo volume leve; o tempo forte é parecido. É associação, não prova de causa.', f: 'Muniz-Pumares 2024, dados do Strava' },
  { e: 'Corrida', n: 'medio', t: 'Depois de treino de qualidade, 2 dias leves. Progrida somando volume ou alongando blocos, não repetindo o mesmo treino nem correndo o leve rápido demais.', f: 'métodos de Renato Canova' },
  { e: 'Corrida', n: 'forte', t: 'Nenhuma corrida passa de 10% da mais longa dos últimos 30 dias. Com 5.205 corredores, o salto numa única sessão foi o que mais se ligou a lesão.', f: 'Frandsen 2025, doi 10.1136/bjsports-2024-109380' },
  { e: 'Corrida', n: 'medio', t: 'A estrutura que se repete nos melhores: corrida longa, 1 a 3 sessões de qualidade e o resto leve. Kipchoge faz forte só 15 a 20% do tempo. Para amador, 1 qualidade por semana já resolve; 2 só com base.', f: 'Haugen 2022, doi 10.1186/s40798-022-00438-7; olympics.com' },
  { e: 'Corrida', n: 'medio', t: 'Prefira ritmo firme e controlado, em blocos, a tiro máximo. Rende treino com menos desgaste. Limiar duplo no mesmo dia é coisa de elite: não use.', f: 'Casado e Bakken 2023, PMC10000870' },
  { e: 'Corrida', n: 'medio', t: 'Para meia e maratona, perto da prova os blocos se aproximam do ritmo de prova. É o princípio de Canova, em dose de amador.', f: 'Renato Canova, descrito por RunnersConnect' },
  // ---- trilha
  { e: 'Trilha', n: 'forte', t: 'O que quebra na trilha é a descida, que machuca o músculo. Uma dose pequena protege a próxima. Suba a descida aos poucos e nunca estreie descida longa perto da prova.', f: 'Bontemps 2020, doi 10.1007/s40279-020-01355-z; PMC11209549' },
  { e: 'Trilha', n: 'medio', t: 'Kilian Jornet publicou o ano inteiro: cerca de 77% leve, base longa sem sessões fortes no inverno e só depois 2 treinos de qualidade por semana.', f: 'dados de Kilian Jornet 2022, descritos por Trail Runner' },
  { e: 'Trilha', n: 'pratica', t: 'Planeje por tempo e esforço, não por ritmo. Caminhar na subida íngreme é técnica, não fraqueza.', f: 'prática de treinadores de trail' }
];
export function metodoPara(p, volta) {
  return METODO.filter((m) => m.e === '*' || m.e === p.esporte || m.e === p.tipo || (m.e === 'volta' && volta)).map((m) => `- ${m.t}`).join('\n');
}
