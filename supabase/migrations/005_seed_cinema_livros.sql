-- Seed: filmes e livros para Repertório
-- Apaga existentes para evitar duplicatas e reinserir limpo
DELETE FROM repertorio_conteudos WHERE tipo IN ('filme', 'livro');

INSERT INTO repertorio_conteudos
  (tipo, titulo, subtitulo, descricao, resenha, pergunta_reflexao, trilha, tema_tags)
VALUES

-- ── FILMES ─────────────────────────────────────────────────────────────────

(
  'filme',
  'Boyhood',
  'Richard Linklater, 2014',
  'Filmado ao longo de 12 anos com o mesmo elenco.',
  'Uma das experiências cinematográficas mais únicas já realizadas: acompanhamos Mason crescer em tempo real, da infância à vida adulta. O filme não tem grandes dramas — é feito de momentos ordinários que, somados, mostram como nos tornamos quem somos. É sobre o peso e a beleza do tempo.',
  'Que momentos da sua infância ainda ressoam em você hoje? O que deles você carrega sem perceber?',
  'Identidade',
  ARRAY['identidade', 'infância', 'tempo', 'crescimento']
),

(
  'filme',
  'A Pele que Habito',
  'Pedro Almodóvar, 2011',
  'Um cirurgião plástico cria um projeto de obsessão e controle sobre o corpo do outro.',
  'Almodóvar constrói um thriller perturbador sobre os limites do corpo, da identidade e do controle. O filme questiona: o que resta de quem somos quando o corpo que habitamos é imposto? Uma obra densa que toca em narcisismo, trauma e o desejo de modelar o outro à própria imagem.',
  'Até onde você sente que sua identidade está ligada ao seu corpo? O que permaneceria se tudo isso mudasse?',
  'Identidade',
  ARRAY['identidade', 'corpo', 'narcisismo', 'controle', 'trauma']
),

(
  'filme',
  'Moonlight',
  'Barry Jenkins, 2016',
  'Três momentos da vida de Chiron: infância, adolescência e vida adulta.',
  'Moonlight é um filme sobre o que não conseguimos dizer. Sobre vergonha, pertencimento e o que construímos ao redor da nossa vulnerabilidade. Chiron aprende desde cedo a esconder quem é — e o filme acompanha, em silêncio, o custo disso. Belíssimo e necessário.',
  'O que em você ainda está escondido — não de outros, mas de si mesmo?',
  'Vínculos',
  ARRAY['vergonha', 'pertencimento', 'identidade', 'amor', 'vulnerabilidade']
),

(
  'filme',
  'Manchester à Beira-Mar',
  'Kenneth Lonergan, 2016',
  'Um homem retorna à cidade natal após uma tragédia e se depara com o que não pode ser reparado.',
  'Um dos filmes mais honestos sobre luto já feitos. Lee Chandler não se "cura" ao longo do filme — e esse é exatamente o ponto. Algumas perdas não têm resolução. O filme respeita isso sem romantizar. É sobre aprender a viver com o que não tem conserto.',
  'Existe algo na sua história que você ainda não conseguiu "perdoar" em si mesmo? O que isso pesa?',
  'Vínculos',
  ARRAY['luto', 'culpa', 'perda', 'reparação', 'impossibilidade']
),

(
  'filme',
  'Gênio Indomável',
  'Gus Van Sant, 1997',
  'Um jovem prodígio enfrenta sua resistência à mudança dentro e fora da terapia.',
  'Will Hunting é inteligente o suficiente para entender tudo — exceto a si mesmo. O filme é sobre o que fazemos com a dor que carregamos: usamos o intelecto para mantê-la à distância? Criamos muros chamados de autopreservação? A cena "não é sua culpa" permanece entre as mais poderosas da história do cinema sobre terapia.',
  'Você usa o seu próprio intelecto para se proteger de sentir algo? Como isso aparece no seu dia a dia?',
  'Transformação',
  ARRAY['resistência', 'terapia', 'abandono', 'autossabotagem', 'mudança']
),

(
  'filme',
  'Um Método Perigoso',
  'David Cronenberg, 2011',
  'O encontro entre Jung, Freud e Sabina Spielrein nos primórdios da psicanálise.',
  'Um filme sobre os fundamentos da psicanálise contados a partir de suas tensões internas: a ruptura entre Jung e Freud, o caso clínico que virou caso de amor, os limites do setting. Fascinante para quem está em análise — mostra que a clínica nunca foi tão limpa quanto parece nos livros.',
  'Como você percebe a fronteira entre o que o seu terapeuta representa para você e quem ele de fato é?',
  'Transformação',
  ARRAY['psicanálise', 'transferência', 'limites', 'Jung', 'Freud']
);


-- ── LIVROS ─────────────────────────────────────────────────────────────────

INSERT INTO repertorio_conteudos
  (tipo, titulo, autor, resenha, pergunta_reflexao, dificuldade, tema_tags)
VALUES

(
  'livro',
  'O Medo da Liberdade',
  'Erich Fromm',
  'Fromm argumenta que a liberdade, conquista moderna, também produz angústia — e que muitas vezes fugimos dela nos conformando, nos submetendo ou destruindo. Um livro que explica muito do que vemos no mundo e em nós mesmos. Escrito em 1941, parece ter sido escrito ontem.',
  'De quais formas você foge da sua própria liberdade? Quais escolhas você evita fazer?',
  'Acessível',
  ARRAY['liberdade', 'angústia', 'conformismo', 'autonomia', 'sociedade']
),

(
  'livro',
  'Tornar-se Pessoa',
  'Carl Rogers',
  'Um dos livros mais humanos escritos por um terapeuta. Rogers compartilha sua visão de que cada pessoa carrega dentro de si a capacidade de crescer — se encontrar um ambiente de aceitação, empatia e autenticidade. Uma leitura que faz bem, especialmente para quem está em processo.',
  'Em quais relações da sua vida você consegue ser mais você mesmo? O que muda nesses espaços?',
  'Acessível',
  ARRAY['autenticidade', 'crescimento', 'aceitação', 'empatia', 'self']
),

(
  'livro',
  'Amor Líquido',
  'Zygmunt Bauman',
  'Bauman analisa como os vínculos na contemporaneidade se tornaram frágeis, descartáveis e marcados pelo medo do comprometimento. Um diagnóstico da dificuldade de amar de verdade numa cultura que valoriza a velocidade e a substituição. Às vezes dói de ler porque reconhecemos demais.',
  'Como o medo do comprometimento aparece nas suas relações? O que você teme perder ao se vincular de verdade?',
  'Médio',
  ARRAY['vínculos', 'amor', 'medo', 'comprometimento', 'contemporaneidade']
),

(
  'livro',
  'Memórias, Sonhos e Reflexões',
  'Carl Jung',
  'A autobiografia de Jung é uma viagem ao interior de uma das mentes mais fascinantes do século XX. Ele narra sua infância, seus sonhos, sua ruptura com Freud, suas crises e descobertas. É ao mesmo tempo rigoroso e profundamente pessoal — um convite a olhar para a própria vida com a mesma seriedade.',
  'Existe algum sonho recorrente ou imagem que aparece para você? O que você acha que ela pode estar dizendo?',
  'Médio',
  ARRAY['inconsciente', 'sonhos', 'individuação', 'self', 'Jung']
),

(
  'livro',
  'A Interpretação dos Sonhos',
  'Sigmund Freud',
  'O texto fundador da psicanálise. Freud apresenta sua tese de que os sonhos são a "via régia" para o inconsciente — realizações disfarçadas de desejos reprimidos. Denso e longo, mas há passagens de beleza rara. Para ler em partes, sem pressa, como o inconsciente prefere.',
  'Você costuma lembrar dos seus sonhos? Existe algum que ficou marcado — mesmo que não faça sentido racional?',
  'Denso',
  ARRAY['sonhos', 'inconsciente', 'repressão', 'desejo', 'psicanálise']
),

(
  'livro',
  'O Mal-Estar na Civilização',
  'Sigmund Freud',
  'Freud argumenta que a civilização exige renúncia pulsional — e que esse sacrifício é a fonte permanente de nosso sofrimento coletivo e individual. É um livro curto e devastador. Lendo-o, entendemos por que a felicidade permanente é impossível — e por que isso não é fracasso.',
  'O que você sente que precisa renunciar para "pertencer"? Qual é o custo disso para você?',
  'Denso',
  ARRAY['civilização', 'pulsão', 'sofrimento', 'repressão', 'felicidade']
);
