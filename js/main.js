/* =========================================================
   main.js — navegação, cabeçalho, revelações.
   JavaScript puro. Nenhuma dependência externa.
   ========================================================= */
(function () {
  "use strict";

  const prefereMenosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Cabeçalho: fundo ao rolar ---------- */
  const cabecalho = document.getElementById("cabecalho");

  function atualizarCabecalho() {
    if (!cabecalho) return;
    cabecalho.classList.toggle("cabecalho--fixo", window.scrollY > 28);
  }

  atualizarCabecalho();
  window.addEventListener("scroll", atualizarCabecalho, { passive: true });

  /* ---------- Menu mobile ---------- */
  const menuBotao = document.getElementById("menu-botao");
  const navegacao = document.getElementById("menu-principal");

  function fecharMenu(devolverFoco) {
    if (!menuBotao || !navegacao) return;
    const estavaAberto = navegacao.classList.contains("aberta");
    navegacao.classList.remove("aberta");
    menuBotao.setAttribute("aria-expanded", "false");
    menuBotao.setAttribute("aria-label", "Abrir menu de navegação");
    if (estavaAberto && devolverFoco) menuBotao.focus();
  }

  function abrirMenu() {
    if (!menuBotao || !navegacao) return;
    navegacao.classList.add("aberta");
    menuBotao.setAttribute("aria-expanded", "true");
    menuBotao.setAttribute("aria-label", "Fechar menu de navegação");
    const primeiroLink = navegacao.querySelector("a");
    if (primeiroLink) primeiroLink.focus();
  }

  if (menuBotao && navegacao) {
    menuBotao.addEventListener("click", function () {
      if (navegacao.classList.contains("aberta")) {
        fecharMenu(true);
      } else {
        abrirMenu();
      }
    });

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape" && navegacao.classList.contains("aberta")) {
        fecharMenu(true);
      }
    });

    document.addEventListener("click", function (evento) {
      if (!navegacao.classList.contains("aberta")) return;
      const dentroDoMenu = navegacao.contains(evento.target);
      const noBotao = menuBotao.contains(evento.target);
      if (!dentroDoMenu && !noBotao) fecharMenu(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) fecharMenu(false);
    });
  }

  /* ---------- Links internos: rolagem suave sem recarregar ---------- */
  const linksInternos = document.querySelectorAll('a[href^="#"]');

  linksInternos.forEach(function (link) {
    link.addEventListener("click", function (evento) {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;

      const destino = document.querySelector(id);
      if (!destino) return;

      evento.preventDefault();
      fecharMenu(false);

      destino.scrollIntoView({
        behavior: prefereMenosMovimento.matches ? "auto" : "smooth",
        block: "start"
      });

      // Atualiza o endereço sem provocar salto extra.
      if (history.replaceState) {
        history.replaceState(null, "", id);
      }

      marcarLinkAtivo(id.slice(1));
    });
  });

  /* ---------- Navegação: seção ativa ---------- */
  const linksNavegacao = Array.prototype.slice.call(
    document.querySelectorAll('#menu-principal a[href^="#"]')
  );

  function marcarLinkAtivo(id) {
    linksNavegacao.forEach(function (link) {
      const ativo = link.getAttribute("href") === "#" + id;
      if (ativo) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  const secoesObservadas = document.querySelectorAll(
    "#abertura, #poema, #quiz, #tecnologia"
  );

  if ("IntersectionObserver" in window && secoesObservadas.length) {
    const observadorSecoes = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            marcarLinkAtivo(entrada.target.id);
          }
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );

    secoesObservadas.forEach(function (secao) {
      observadorSecoes.observe(secao);
    });
  }

  /* ---------- Revelação suave ao rolar ---------- */
  const elementosRevelar = document.querySelectorAll("[data-revelar]");

  if ("IntersectionObserver" in window && !prefereMenosMovimento.matches) {
    const observadorRevelar = new IntersectionObserver(
      function (entradas, observador) {
        entradas.forEach(function (entrada) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add("revelado");
            observador.unobserve(entrada.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    elementosRevelar.forEach(function (elemento) {
      elemento.classList.add("revelar-inicial");
      observadorRevelar.observe(elemento);
    });
  }
})();
