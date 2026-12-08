/* =========================================================
   quiz.js — seis perguntas sobre João Cabral e o poema.
   Alternativas embaralhadas a cada tentativa, feedback
   imediato e navegação por teclado (botões nativos).
   ========================================================= */
(function () {
  "use strict";

  const palco = document.getElementById("quiz-palco");
  const contador = document.getElementById("quiz-contador");
  const barra = document.getElementById("quiz-barra");
  const fill = document.getElementById("quiz-fill");

  if (!palco) return;

  const PERGUNTAS = [
    {
      enunciado: "Em qual livro de João Cabral de Melo Neto está o poema “Tecendo a manhã”?",
      explicacao: "“Tecendo a manhã” integra o livro A educação pela pedra, publicado em 1966.",
      alternativas: [
        { texto: "A educação pela pedra (1966)", correta: true },
        { texto: "O engenheiro", correta: false },
        { texto: "Morte e vida severina", correta: false },
        { texto: "O cão sem plumas", correta: false }
      ]
    },
    {
      enunciado: "Qual é a ideia central construída pelo poema?",
      explicacao: "No poema, os gritos passam de galo a galo e formam os fios de sol da manhã: o amanhecer é obra de muitos.",
      alternativas: [
        {
          texto: "A manhã é tecida coletivamente pelos gritos dos galos, que se entregam uns aos outros.",
          correta: true
        },
        { texto: "A manhã surge pronta, sem relação com os seres vivos.", correta: false },
        { texto: "Um único galo é capaz de criar o dia sozinho.", correta: false },
        { texto: "O amanhecer é apenas uma lembrança pessoal do eu lírico.", correta: false }
      ]
    },
    {
      enunciado: "O que o verbo “tecer” sugere no poema?",
      explicacao: "Tecer pressupõe fios, gestos e repetição: a manhã se constrói aos poucos, no cruzamento dos gritos.",
      alternativas: [
        { texto: "Uma construção paciente e coletiva, como fios que se cruzam.", correta: true },
        { texto: "Um improviso sem nenhum planejamento.", correta: false },
        { texto: "A destruição da manhã pelos galos.", correta: false },
        { texto: "Uma viagem de avião entre cidades.", correta: false }
      ]
    },
    {
      enunciado: "Qual alternativa reúne traços do estilo de João Cabral?",
      explicacao: "Cabral é reconhecido pela construção rigorosa, pela imagem concreta e pela recusa do lirismo confessional.",
      alternativas: [
        {
          texto: "Construção rigorosa, linguagem concreta e objetiva, aversão ao sentimentalismo.",
          correta: true
        },
        { texto: "Confissão sentimental e linguagem vaga.", correta: false },
        { texto: "Humor surrealista e imagens oníricas como centro do poema.", correta: false },
        { texto: "Versos espontâneos, sem preocupação com a forma.", correta: false }
      ]
    },
    {
      enunciado: "O verso “Um galo sozinho não tece uma manhã” destaca que:",
      explicacao: "O verso afirma a necessidade dos outros: nenhum grito basta sozinho para erguer o dia.",
      alternativas: [
        {
          texto: "A manhã depende da participação e da continuidade dos gritos de outros galos.",
          correta: true
        },
        { texto: "A natureza é indiferente ao trabalho coletivo.", correta: false },
        { texto: "O galo não canta ao amanhecer.", correta: false },
        { texto: "A manhã é propriedade de um único galo.", correta: false }
      ]
    },
    {
      enunciado: "João Cabral de Melo Neto é associado a qual contexto literário?",
      explicacao: "Poeta e diplomata pernambucano, João Cabral (1920–1999) é associado à poesia pós-1945, também chamada Geração de 45.",
      alternativas: [
        { texto: "Poesia pós-1945 (Geração de 45)", correta: true },
        { texto: "Romantismo brasileiro", correta: false },
        { texto: "Modernismo de 1922", correta: false },
        { texto: "Barroco", correta: false }
      ]
    }
  ];

  const estado = {
    indice: 0,
    pontos: 0,
    respondida: false
  };

  /* ---------- Utilidades ---------- */
  function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (typeof texto === "string") elemento.textContent = texto;
    return elemento;
  }

  function embaralhar(lista) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = copia[i];
      copia[i] = copia[j];
      copia[j] = temp;
    }
    return copia;
  }

  function focar(elemento) {
    if (!elemento) return;
    try {
      elemento.focus({ preventScroll: true });
    } catch (erro) {
      elemento.focus();
    }
  }

  function atualizarProgresso(valor, rotulo) {
    if (contador) contador.textContent = rotulo;
    if (barra) barra.setAttribute("aria-valuenow", String(valor));
    if (fill) fill.style.width = (valor / PERGUNTAS.length) * 100 + "%";
  }

  /* ---------- Pergunta ---------- */
  function renderizarPergunta(comFoco) {
    const pergunta = PERGUNTAS[estado.indice];
    estado.respondida = false;

    palco.textContent = "";

    const article = criar("article", "pergunta");

    const meta = criar("p", "pergunta__meta", "Múltipla escolha · uma resposta");

    const titulo = criar("h3", "pergunta__titulo", pergunta.enunciado);
    titulo.id = "quiz-pergunta-titulo";
    titulo.tabIndex = -1;

    const opcoes = criar("div", "opcoes");
    opcoes.setAttribute("role", "group");
    opcoes.setAttribute("aria-labelledby", "quiz-pergunta-titulo");

    const feedback = criar("div", "feedback");
    feedback.id = "quiz-feedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    feedback.hidden = true;

    const rodape = criar("div", "quiz__rodape");
    const dica = criar("p", "quiz__dica", "Escolha uma alternativa para liberar a próxima pergunta.");
    const proxima = criar("button", "botao botao--escuro", "Próxima pergunta");
    proxima.type = "button";
    proxima.disabled = true;

    const alternativas = embaralhar(pergunta.alternativas).map(function (alternativa, indice) {
      const botao = criar("button", "opcao");
      botao.type = "button";

      const letra = criar("span", "opcao__letra", String.fromCharCode(65 + indice));
      letra.setAttribute("aria-hidden", "true");

      const texto = criar("span", "opcao__texto", alternativa.texto);
      const icone = criar("span", "opcao__icone");
      icone.setAttribute("aria-hidden", "true");

      botao.appendChild(letra);
      botao.appendChild(texto);
      botao.appendChild(icone);

      botao.addEventListener("click", function () {
        responder(alternativa, botao, alternativas, feedback, proxima, dica);
      });

      opcoes.appendChild(botao);
      return { botao: botao, alternativa: alternativa };
    });

    proxima.addEventListener("click", function () {
      if (!estado.respondida) return;

      if (estado.indice < PERGUNTAS.length - 1) {
        estado.indice += 1;
        renderizarPergunta(true);
      } else {
        mostrarResultado();
      }
    });

    rodape.appendChild(dica);
    rodape.appendChild(proxima);

    article.appendChild(meta);
    article.appendChild(titulo);
    article.appendChild(opcoes);
    article.appendChild(feedback);
    article.appendChild(rodape);
    palco.appendChild(article);

    atualizarProgresso(estado.indice, "Pergunta " + (estado.indice + 1) + " de " + PERGUNTAS.length);

    if (comFoco) focar(titulo);
  }

  /* ---------- Resposta ---------- */
  function responder(alternativa, botaoEscolhido, listaAlternativas, feedback, proxima, dica) {
    if (estado.respondida) return;
    estado.respondida = true;

    const acertou = alternativa.correta === true;
    if (acertou) estado.pontos += 1;

    listaAlternativas.forEach(function (item) {
      const botao = item.botao;
      const icone = botao.querySelector(".opcao__icone");
      botao.disabled = true;

      if (item.alternativa.correta) {
        botao.classList.add("opcao--correta");
        if (icone) icone.textContent = "✓";
      } else if (botao === botaoEscolhido) {
        botao.classList.add("opcao--errada");
        if (icone) icone.textContent = "×";
      } else {
        botao.classList.add("opcao--neutra");
      }
    });

    feedback.className = "feedback " + (acertou ? "feedback--certo" : "feedback--erro");
    feedback.textContent = "";
    feedback.hidden = false;

    const tituloFeedback = criar("strong", "", acertou ? "Correto." : "Não foi dessa vez.");
    const explicacao = criar("p", "", PERGUNTAS[estado.indice].explicacao);

    feedback.appendChild(tituloFeedback);
    feedback.appendChild(explicacao);

    proxima.disabled = false;
    proxima.textContent = estado.indice === PERGUNTAS.length - 1 ? "Ver resultado" : "Próxima pergunta";
    dica.textContent = acertou
      ? "Fio lançado. Siga para a próxima pergunta."
      : "Tudo bem: a explicação acima ajuda a rever o poema.";

    atualizarProgresso(estado.indice + 1, "Pergunta " + (estado.indice + 1) + " de " + PERGUNTAS.length);
    focar(proxima);
  }

  /* ---------- Resultado ---------- */
  function mostrarResultado() {
    atualizarProgresso(PERGUNTAS.length, "Resultado final");

    const mensagens = {
      6: "Manhã inteira! Você acompanhou como o poema constrói o coletivo com rigor e imagem concreta.",
      5: "Quase todos os fios: você acertou 5 de 6. Reveja a pergunta que escapou e volte ao poema.",
      4: "A manhã está se formando: você acertou 4 de 6. Releia o trecho e tente de novo — cada leitura acrescenta um fio.",
      3: "A manhã está se formando: você acertou 3 de 6. Releia o trecho e tente de novo — cada leitura acrescenta um fio.",
      2: "Ainda é noite por aqui: você acertou 2 de 6. Releia o poema com calma e refaça o quiz.",
      1: "Ainda é noite por aqui: você acertou 1 de 6. Releia o poema com calma e refaça o quiz.",
      0: "Ainda é noite por aqui: você não acertou nenhuma desta vez. Releia o poema com calma e refaça o quiz."
    };

    let selo;
    if (estado.pontos === 6) selo = "manhã completa";
    else if (estado.pontos >= 4) selo = "fios entrelaçados";
    else if (estado.pontos >= 1) selo = "primeiros fios";
    else selo = "céu noturno";

    palco.textContent = "";

    const resultado = criar("div", "resultado");

    const rotulo = criar("p", "resultado__rotulo", "Resultado final");
    const seloEl = criar("p", "resultado__selo", selo);
    const placar = criar("h3", "resultado__placar");
    placar.id = "quiz-resultado-titulo";
    placar.tabIndex = -1;
    placar.appendChild(document.createTextNode(String(estado.pontos) + " "));
    placar.appendChild(criar("span", "", "/ " + PERGUNTAS.length));

    const mensagem = criar("p", "resultado__msg", mensagens[estado.pontos] || mensagens[0]);

    const acoes = criar("div", "resultado__acoes");
    const refazer = criar("button", "botao botao--escuro", "Refazer o quiz");
    refazer.type = "button";
    refazer.addEventListener("click", reiniciar);

    const rever = document.createElement("a");
    rever.className = "botao botao--borda";
    rever.href = "#poema";
    rever.textContent = "Rever o poema";

    acoes.appendChild(refazer);
    acoes.appendChild(rever);

    resultado.appendChild(rotulo);
    resultado.appendChild(seloEl);
    resultado.appendChild(placar);
    resultado.appendChild(mensagem);
    resultado.appendChild(acoes);
    palco.appendChild(resultado);

    focar(placar);
  }

  /* ---------- Reinício ---------- */
  function reiniciar() {
    estado.indice = 0;
    estado.pontos = 0;
    estado.respondida = false;
    renderizarPergunta(true);
  }

  /* ---------- Início ---------- */
  renderizarPergunta(false);
})();
