// Marcos do desenvolvimento por idade. Conteúdo conferido em 20/12/2026 nas páginas indicadas em cada fase.
// Os itens do CDC são tradução livre das listas oficiais; "ate" é a idade máxima, em dias, em que a fase vale.
window.MARCOS = {
  aviso: 'Marcos mostram o que a maioria dos bebês (75% ou mais, segundo o CDC) já faz até aquela idade. Cada bebê tem o seu ritmo: use como guia, não como régua. Qualquer dúvida, leve ao pediatra.',
  fases: [
    {
      ate: 30, titulo: 'Primeiro mês', sub: 'Do nascimento a 4 semanas',
      areas: [
        { n: 'Rotina', i: ['Dorme a maior parte do tempo e acorda para mamar.', 'Chora quando algo a incomoda: é a forma de avisar.'] },
        { n: 'Reflexos e corpo', i: ['Reflexo de Moro: abre e fecha os braços quando se assusta ou é estimulada.', 'De barriga para cima, fica com braços e pernas dobrados e a cabeça para o lado.', 'Por volta de 4 semanas: leva as mãos aos olhos e à boca, e de bruços levanta a cabeça por instantes.'] },
        { n: 'Olhar e escuta', i: ['Enxerga melhor de perto, a cerca de 20 cm (a distância do rosto de quem amamenta).', 'Por volta de 4 semanas: foca no rosto e acompanha com o olhar um objeto que se move diante dela.', 'Reage a sons: se assusta, chora ou fica quietinha, e se vira para vozes conhecidas.'] }
      ],
      dica: 'Fale com ela de lugares diferentes, sorria, olhe nos olhos e use um tom suave. De bruços, só acordada e com um adulto olhando, ajuda a fortalecer o pescoço.',
      fontes: [
        { t: 'Manual MSD: marcos do nascimento aos 12 meses', u: 'https://www.msdmanuals.com/pt/casa/multimedia/table/marcos-do-desenvolvimento-desde-o-nascimento-at%C3%A9-os-12-meses-de-idade' },
        { t: 'Unimed Paraná: 1 mês', u: 'https://www.unimed.coop.br/site/web/parana/1mes' },
        { t: 'Unimed Paraná: 3 meses (reflexo de Moro)', u: 'https://www.unimed.coop.br/site/web/parana/3meses' }
      ]
    },
    {
      ate: 60, titulo: 'Rumo aos 2 meses', sub: 'De 1 a 2 meses · lista do CDC para "até 2 meses"',
      areas: [
        { n: 'Afeto', i: ['Se acalma quando falam com ela ou a pegam no colo.', 'Olha para o seu rosto.', 'Parece feliz ao ver você chegar.', 'Sorri quando você fala ou sorri para ela.'] },
        { n: 'Sons', i: ['Faz sons além do choro.', 'Reage a barulhos altos.'] },
        { n: 'Atenção', i: ['Acompanha você com o olhar quando você se move.', 'Olha para um brinquedo por vários segundos.'] },
        { n: 'Corpo', i: ['De bruços, mantém a cabeça erguida.', 'Mexe os dois braços e as duas pernas.', 'Abre as mãos por instantes.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 2 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/2-months.html' }]
    },
    {
      ate: 90, titulo: 'Rumo aos 3 meses', sub: 'De 2 a 3 meses',
      areas: [
        { n: 'Corpo', i: ['Mantém a cabeça firme quando está sentada com apoio.', 'De bruços, eleva a cabeça a cerca de 45 graus.', 'Abre e fecha as mãos.', 'Faz força com os pés quando apoiada numa superfície plana.'] },
        { n: 'Mãos e olhar', i: ['Se mexe e tenta alcançar brinquedos pendurados.', 'Acompanha um objeto de um lado ao outro diante do rosto.', 'Observa rostos com atenção.', 'Está descobrindo os dedos e as mãos.'] },
        { n: 'Sons e afeto', i: ['Sorri ao ouvir a voz de quem cuida dela.', 'Começa a emitir sons parecidos com fala.'] }
      ],
      dica: 'A Unimed descreve uma fase por volta dos 3 meses com mais irritação, mamadas mais frequentes, sono agitado e choro sem motivo aparente. Se a preocupação for grande, converse com o pediatra.',
      fontes: [
        { t: 'Manual MSD: marcos do nascimento aos 12 meses', u: 'https://www.msdmanuals.com/pt/casa/multimedia/table/marcos-do-desenvolvimento-desde-o-nascimento-at%C3%A9-os-12-meses-de-idade' },
        { t: 'Unimed Paraná: 3 meses', u: 'https://www.unimed.coop.br/site/web/parana/3meses' }
      ]
    },
    {
      ate: 120, titulo: 'Rumo aos 4 meses', sub: 'De 3 a 4 meses · lista do CDC para "até 4 meses"',
      areas: [
        { n: 'Afeto', i: ['Sorri sozinha para chamar a sua atenção.', 'Dá risadinhas (ainda não é gargalhada) quando você tenta fazê-la rir.', 'Olha para você, se mexe ou faz sons para chamar ou manter a sua atenção.'] },
        { n: 'Sons', i: ['Faz sons como "ooo" e "aah" (arrulho).', 'Responde com sons quando falam com ela.', 'Vira a cabeça na direção da sua voz.'] },
        { n: 'Atenção', i: ['Com fome, abre a boca ao ver o peito ou a mamadeira.', 'Olha para as próprias mãos com interesse.'] },
        { n: 'Corpo', i: ['Segura a cabeça firme, sem apoio, quando você a segura.', 'Segura um brinquedo colocado na mão dela.', 'Balança o braço para alcançar brinquedos.', 'Leva as mãos à boca.', 'De bruços, se apoia nos cotovelos e antebraços.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 4 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/4-months.html' }]
    },
    {
      ate: 180, titulo: 'Rumo aos 6 meses', sub: 'De 4 a 6 meses · lista do CDC para "até 6 meses"',
      areas: [
        { n: 'Afeto', i: ['Reconhece pessoas conhecidas.', 'Gosta de se olhar no espelho.', 'Ri.'] },
        { n: 'Sons', i: ['Alterna sons com você, como numa conversa.', 'Faz "bolinhas" soprando com a língua para fora.', 'Dá gritinhos.'] },
        { n: 'Descobertas', i: ['Leva as coisas à boca para explorar.', 'Estica o braço para pegar o brinquedo que quer.', 'Fecha os lábios para mostrar que não quer mais comida.'] },
        { n: 'Corpo', i: ['Rola de barriga para baixo para barriga para cima.', 'De bruços, empurra o corpo com os braços esticados.', 'Sentada, se apoia nas mãos.'] }
      ],
      dica: 'Perto dos 6 meses costuma começar a introdução alimentar: combine o momento e a forma com o pediatra.',
      fontes: [{ t: 'CDC: marcos até 6 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/6-months.html' }]
    },
    {
      ate: 270, titulo: 'Rumo aos 9 meses', sub: 'De 6 a 9 meses · lista do CDC para "até 9 meses"',
      areas: [
        { n: 'Afeto', i: ['Tem timidez, fica grudada ou com medo perto de estranhos.', 'Mostra várias expressões: alegre, triste, brava, surpresa.', 'Olha quando chamam o nome dela.', 'Reage quando você sai (olha, estica os braços ou chora).', 'Sorri ou ri no "cadê? achou!".'] },
        { n: 'Sons e gestos', i: ['Faz muitos sons diferentes, como "mamama" e "bababa".', 'Levanta os braços para ser pega no colo.'] },
        { n: 'Descobertas', i: ['Procura objetos que caíram fora da vista, como a colher ou o brinquedo.', 'Bate dois objetos um no outro.'] },
        { n: 'Corpo', i: ['Passa sozinha para a posição sentada.', 'Passa objetos de uma mão para a outra.', 'Usa os dedos para "rastelar" a comida para perto.', 'Senta sem apoio.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 9 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/9-months.html' }]
    },
    {
      ate: 365, titulo: 'Rumo a 1 ano', sub: 'De 9 a 12 meses · lista do CDC para "até 1 ano"',
      areas: [
        { n: 'Afeto e brincadeira', i: ['Brinca de jogos como "bate palminha".'] },
        { n: 'Fala', i: ['Dá tchau.', 'Chama um dos pais de "mama" ou "papa", ou de outro nome especial.', 'Entende o "não": para um instante quando ouve.'] },
        { n: 'Descobertas', i: ['Coloca algo dentro de um recipiente, como um bloco num copo.', 'Procura o que viu você esconder, como um brinquedo embaixo da manta.'] },
        { n: 'Corpo', i: ['Se puxa para ficar de pé.', 'Anda se segurando nos móveis.', 'Bebe de copo sem tampa, com você segurando.', 'Pega coisas pequenas entre o polegar e o indicador, como pedacinhos de comida.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 1 ano (inglês)', u: 'https://www.cdc.gov/act-early/milestones/1-year.html' }]
    },
    {
      ate: 456, titulo: 'Rumo a 15 meses', sub: 'De 12 a 15 meses · lista do CDC',
      areas: [
        { n: 'Afeto', i: ['Copia outras crianças brincando.', 'Mostra um objeto de que gosta.', 'Bate palmas quando está animada.', 'Abraça boneco ou outro brinquedo.', 'Demonstra carinho: abraça, aconchega ou dá beijo.'] },
        { n: 'Fala', i: ['Tenta dizer uma ou duas palavras além de "mama" e "papa".', 'Olha para um objeto conhecido quando você o nomeia.', 'Segue instruções dadas com gesto e palavra.', 'Aponta para pedir algo ou ajuda.'] },
        { n: 'Descobertas', i: ['Tenta usar as coisas do jeito certo: telefone, copo, livro.', 'Empilha pelo menos dois objetos pequenos.'] },
        { n: 'Corpo', i: ['Dá alguns passos sozinha.', 'Usa os dedos para comer um pouco sozinha.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 15 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/15-months.html' }]
    },
    {
      ate: 548, titulo: 'Rumo a 18 meses', sub: 'De 15 a 18 meses · lista do CDC',
      areas: [
        { n: 'Afeto', i: ['Se afasta de você, mas olha para conferir se você está perto.', 'Aponta para mostrar algo interessante.', 'Estica as mãos para você lavar.', 'Olha algumas páginas de um livro com você.', 'Ajuda a se vestir: empurra o braço na manga, levanta o pé.'] },
        { n: 'Fala', i: ['Tenta dizer três ou mais palavras além de "mama" e "papa".', 'Segue instruções simples sem gestos, como "me dá o brinquedo".'] },
        { n: 'Descobertas', i: ['Copia tarefas de casa, como varrer.', 'Brinca de forma simples, como empurrar um carrinho.'] },
        { n: 'Corpo', i: ['Anda sem se segurar em ninguém nem em nada.', 'Rabisca.', 'Bebe de copo sem tampa, podendo derramar.', 'Come com os dedos e tenta usar a colher.', 'Sobe e desce do sofá ou da cadeira sem ajuda.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 18 meses (inglês)', u: 'https://www.cdc.gov/act-early/milestones/18-months.html' }]
    },
    {
      ate: 100000, titulo: 'Rumo a 2 anos', sub: 'De 18 a 24 meses · lista do CDC',
      areas: [
        { n: 'Afeto', i: ['Percebe quando os outros estão machucados ou chateados.', 'Olha o seu rosto para saber como reagir numa situação nova.'] },
        { n: 'Fala', i: ['Aponta figuras do livro quando você pede.', 'Junta duas palavras, como "mais leite".', 'Aponta pelo menos duas partes do corpo quando você pede.', 'Usa mais gestos além de tchau e apontar, como mandar beijo ou dizer sim com a cabeça.'] },
        { n: 'Descobertas', i: ['Segura algo com uma mão e usa a outra, como segurar o pote e tirar a tampa.', 'Tenta usar botões, chaves e interruptores de brinquedos.', 'Brinca com mais de um brinquedo ao mesmo tempo.'] },
        { n: 'Corpo', i: ['Chuta bola.', 'Corre.', 'Sobe alguns degraus, com ou sem ajuda.', 'Come com colher.'] }
      ],
      fontes: [{ t: 'CDC: marcos até 2 anos (inglês)', u: 'https://www.cdc.gov/act-early/milestones/2-years.html' }]
    }
  ],
  leituras: [
    { t: 'CDC: listas de marcos por idade (inglês)', u: 'https://www.cdc.gov/act-early/resources/milestones-checklist-by-age.html', d: 'As listas oficiais usadas no app, de 2 meses a 5 anos.' },
    { t: 'SBP: Caderneta de Saúde da Criança (PDF)', u: 'https://www.sbp.com.br/fileadmin/user_upload/20493c-GPA_-_Caderneta_de_Saude_da_Crianca.pdf', d: 'A caderneta que o pediatra preenche; traz a tabela de desenvolvimento por idade.' },
    { t: 'SBP: Cartilha de Desenvolvimento, 2 meses a 5 anos (PDF)', u: 'https://www.sbp.com.br/fileadmin/user_upload/_24327e-Cartilha_de_Desenvolvimento-2m-5anos_compressed.pdf', d: 'Cartilha da Sociedade Brasileira de Pediatria, em português.' },
    { t: 'SBP: avaliação do desenvolvimento dos 2 aos 4 meses', u: 'https://www.sbp.com.br/campanha-da-caderneta-da-crianca-avaliacao-do-desenvolvimento-dos-2-aos-4-meses/', d: 'Página da campanha da Caderneta, com o documento completo para download.' },
    { t: 'Manual MSD: marcos do nascimento aos 12 meses', u: 'https://www.msdmanuals.com/pt/casa/multimedia/table/marcos-do-desenvolvimento-desde-o-nascimento-at%C3%A9-os-12-meses-de-idade', d: 'Tabela simples, em português, para consulta rápida.' },
    { t: 'Unimed Paraná: o bebê aos 1 mês e aos 3 meses', u: 'https://www.unimed.coop.br/site/web/parana/1mes', d: 'Dicas de estímulo e o que esperar nos primeiros meses.' }
  ]
};
