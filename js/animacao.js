/* =========================================================
   animacao.js — "Tecendo a manhã" em <canvas>.
   Cada grito (clique/toque/tecla) cria um fio; os fios se
   entrelaçam e o céu amanhece. JavaScript puro, sem imagens.
   ========================================================= */
(function () {
  "use strict";

  const palco = document.getElementById("palco");
  const canvas = document.getElementById("ceu");

  if (!palco || !canvas || !canvas.getContext) return;

  const ctx = canvas.getContext("2d");
  const TOTAL_FIOS = 8;
  const PREFERE_POUCO_MOVIMENTO = window.matchMedia("(prefers-reduced-motion: reduce)");

  const els = {
    pct: document.getElementById("medidor-pct"),
    barra: document.getElementById("medidor-barra"),
    fill: document.getElementById("medidor-fill"),
    fios: document.getElementById("medidor-fios"),
    luz: document.getElementById("medidor-luz"),
    mensagem: document.getElementById("mensagem"),
    descricao: document.getElementById("descricao-cena"),
    final: document.getElementById("final"),
    dica: document.getElementById("palco-dica"),
    btnGrito: document.getElementById("btn-grito"),
    btnReiniciar: document.getElementById("btn-reiniciar")
  };

  /* ---------- Estado da cena ---------- */
  const estado = {
    fios: [],
    pulsos: [],
    percentual: 0,       // valor animado, em %
    alvo: 0,             // valor desejado, em %
    completo: false,
    finalMostrado: false,
    reduzido: PREFERE_POUCO_MOVIMENTO.matches,
    visivel: true,
    largura: 0,
    altura: 0,
    dpr: 1,
    ultimoQuadro: 0,
    ultimoPctExibido: -1
  };

  let rafId = null;

  /* ---------- Utilidades ---------- */
  function limitar(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
  }

  function misturar(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function cor(rgb, alfa) {
    return "rgba(" + Math.round(rgb[0]) + "," + Math.round(rgb[1]) + "," + Math.round(rgb[2]) + "," + alfa + ")";
  }

  function suavizar(t) {
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function clamp01(t) {
    return limitar(t, 0, 1);
  }

  /* ---------- Paleta do céu (azul-noite → dourado) ---------- */
  const CHAVES_CEU = [
    { p: 0.0, topo: [5, 10, 24], meio: [12, 22, 46], base: [28, 39, 78] },
    { p: 0.3, topo: [14, 25, 54], meio: [42, 42, 84], base: [96, 70, 94] },
    { p: 0.62, topo: [32, 54, 90], meio: [121, 87, 104], base: [199, 119, 89] },
    { p: 1.0, topo: [100, 146, 184], meio: [239, 184, 117], base: [255, 223, 167] }
  ];

  function paletaDoCeu(p) {
    let a = CHAVES_CEU[0];
    let b = CHAVES_CEU[CHAVES_CEU.length - 1];

    for (let i = 0; i < CHAVES_CEU.length - 1; i++) {
      if (p >= CHAVES_CEU[i].p && p <= CHAVES_CEU[i + 1].p) {
        a = CHAVES_CEU[i];
        b = CHAVES_CEU[i + 1];
        break;
      }
    }

    const intervalo = b.p - a.p || 1;
    const t = clamp01((p - a.p) / intervalo);

    return {
      topo: misturar(a.topo, b.topo, t),
      meio: misturar(a.meio, b.meio, t),
      base: misturar(a.base, b.base, t)
    };
  }

  /* ---------- Estrelas e partículas (posições normalizadas) ---------- */
  const estrelas = [];
  for (let i = 0; i < 90; i++) {
    estrelas.push({
      x: Math.random(),
      y: Math.random() * 0.64,
      raio: 0.5 + Math.random() * 1.1,
      fase: Math.random() * Math.PI * 2,
      brilho: 0.35 + Math.random() * 0.6
    });
  }

  const particulas = [];
  for (let i = 0; i < 24; i++) {
    particulas.push({
      x: Math.random(),
      y: 0.35 + Math.random() * 0.48,
      deriva: 0.2 + Math.random() * 0.7,
      fase: Math.random() * Math.PI * 2,
      raio: 0.6 + Math.random() * 1.4
    });
  }

  /* ---------- Dimensionamento do canvas ---------- */
  function dimensionar() {
    const retangulo = palco.getBoundingClientRect();
    const largura = Math.max(1, Math.round(retangulo.width));
    const altura = Math.max(1, Math.round(retangulo.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    estado.largura = largura;
    estado.altura = altura;
    estado.dpr = dpr;

    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.width = largura + "px";
    canvas.style.height = altura + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenhar(estado.reduzido ? 0 : performance.now());
  }

  /* ---------- Desenho das estrelas ---------- */
  function desenharEstrelas(p, agora) {
    const w = estado.largura;
    const h = estado.altura;
    const visibilidade = 1 - clamp01(p / 0.58);
    if (visibilidade <= 0.01) return;

    for (let i = 0; i < estrelas.length; i++) {
      const estrela = estrelas[i];
      const cintilar = 0.72 + 0.28 * Math.sin(agora * 0.0012 + estrela.fase);
      const alfa = visibilidade * estrela.brilho * cintilar;
      if (alfa <= 0.02) continue;

      ctx.beginPath();
      ctx.arc(estrela.x * w, estrela.y * h, estrela.raio, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 246, 224, " + alfa + ")";
      ctx.fill();
    }
  }

  /* ---------- Sol e brilho ---------- */
  function desenharSol(p) {
    const w = estado.largura;
    const h = estado.altura;
    const dimensao = Math.min(w, h);
    const x = w * 0.67;
    const y = h * (0.97 - 0.36 * p);
    const raio = dimensao * (0.045 + 0.04 * p);

    // Brilho atmosférico
    const raioGlow = dimensao * (0.24 + 0.58 * p);
    const brilho = ctx.createRadialGradient(x, y, 0, x, y, raioGlow);
    brilho.addColorStop(0, "rgba(255, 226, 165, " + (0.2 + 0.45 * p) + ")");
    brilho.addColorStop(0.38, "rgba(247, 180, 92, " + (0.14 + 0.3 * p) + ")");
    brilho.addColorStop(1, "rgba(247, 180, 92, 0)");
    ctx.fillStyle = brilho;
    ctx.beginPath();
    ctx.arc(x, y, raioGlow, 0, Math.PI * 2);
    ctx.fill();

    // Disco do sol
    const disco = ctx.createRadialGradient(x, y, 0, x, y, raio);
    disco.addColorStop(0, "#fff9e3");
    disco.addColorStop(0.55, "#ffdf9f");
    disco.addColorStop(1, "#f5a85a");
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fillStyle = disco;
    ctx.fill();
  }

  /* ---------- Colinas ---------- */
  function desenharColinas(p) {
    const w = estado.largura;
    const h = estado.altura;

    // Colina de trás
    ctx.beginPath();
    ctx.moveTo(-w * 0.02, h * 0.8);
    ctx.bezierCurveTo(w * 0.15, h * 0.725, w * 0.3, h * 0.782, w * 0.44, h * 0.752);
    ctx.bezierCurveTo(w * 0.58, h * 0.724, w * 0.74, h * 0.69, w * 0.86, h * 0.742);
    ctx.lineTo(w * 1.02, h * 0.722);
    ctx.lineTo(w * 1.02, h * 1.02);
    ctx.lineTo(-w * 0.02, h * 1.02);
    ctx.closePath();
    ctx.fillStyle = cor(misturar([17, 26, 49], [102, 74, 71], p), 1);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-w * 0.02, h * 0.8);
    ctx.bezierCurveTo(w * 0.15, h * 0.725, w * 0.3, h * 0.782, w * 0.44, h * 0.752);
    ctx.bezierCurveTo(w * 0.58, h * 0.724, w * 0.74, h * 0.69, w * 0.86, h * 0.742);
    ctx.lineTo(w * 1.02, h * 0.722);
    ctx.strokeStyle = "rgba(255, 198, 125, " + 0.18 * p + ")";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Colina da frente
    ctx.beginPath();
    ctx.moveTo(-w * 0.02, h * 0.875);
    ctx.bezierCurveTo(w * 0.13, h * 0.828, w * 0.28, h * 0.862, w * 0.42, h * 0.848);
    ctx.bezierCurveTo(w * 0.57, h * 0.834, w * 0.72, h * 0.8, w * 0.86, h * 0.845);
    ctx.lineTo(w * 1.02, h * 0.832);
    ctx.lineTo(w * 1.02, h * 1.02);
    ctx.lineTo(-w * 0.02, h * 1.02);
    ctx.closePath();
    ctx.fillStyle = cor(misturar([9, 14, 28], [47, 35, 27], p), 1);
    ctx.fill();
  }

  /* ---------- Cerca ---------- */
  function desenharCerca(cercaY, p) {
    const w = estado.largura;
    const h = estado.altura;
    const corCerca = cor(misturar([12, 16, 30], [35, 24, 16], p), 0.92);
    const espessura = Math.max(1.1, Math.min(w, h) * 0.0032);

    ctx.strokeStyle = corCerca;
    ctx.lineCap = "round";

    // Travessas horizontais
    ctx.lineWidth = espessura * 1.15;
    ctx.beginPath();
    ctx.moveTo(0, cercaY);
    ctx.lineTo(w, cercaY - h * 0.004);
    ctx.moveTo(0, cercaY + h * 0.042);
    ctx.lineTo(w, cercaY + h * 0.038);
    ctx.stroke();

    // Mourões
    ctx.lineWidth = espessura * 1.35;
    const quantidade = 9;
    for (let i = 0; i < quantidade; i++) {
      const x = w * (0.035 + i * (0.93 / (quantidade - 1)));
      ctx.beginPath();
      ctx.moveTo(x, cercaY - h * 0.012);
      ctx.lineTo(x, cercaY + h * 0.085);
      ctx.stroke();
    }
  }

  /* ---------- Galos (silhuetas geométricas) ---------- */
  function desenharGalo(x, baseY, escala, alfa, pulo) {
    if (alfa <= 0.01) return;

    ctx.save();
    ctx.translate(x, baseY + pulo);
    ctx.scale(escala, escala);
    ctx.globalAlpha = alfa;

    const tinta = "rgba(19, 13, 8, 0.96)";
    ctx.fillStyle = tinta;
    ctx.strokeStyle = tinta;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Pernas
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    ctx.moveTo(0.03, -0.48);
    ctx.lineTo(-0.03, 0);
    ctx.moveTo(0.19, -0.48);
    ctx.lineTo(0.25, 0);
    ctx.stroke();

    // Pés
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    ctx.moveTo(-0.03, 0);
    ctx.lineTo(-0.15, 0.02);
    ctx.moveTo(-0.03, 0);
    ctx.lineTo(0.06, 0.03);
    ctx.moveTo(0.25, 0);
    ctx.lineTo(0.14, 0.02);
    ctx.moveTo(0.25, 0);
    ctx.lineTo(0.34, 0.03);
    ctx.stroke();

    // Cauda (três penas)
    ctx.lineWidth = 0.16;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(-0.38, -1.0);
      ctx.quadraticCurveTo(
        -0.9 - k * 0.08,
        -1.28 - k * 0.12,
        -1.28 - k * 0.15,
        -1.68 - k * 0.16
      );
      ctx.stroke();
    }

    // Corpo
    ctx.beginPath();
    ctx.ellipse(-0.03, -1.0, 0.61, 0.42, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Pescoço
    ctx.beginPath();
    ctx.ellipse(0.31, -1.46, 0.22, 0.38, -0.32, 0, Math.PI * 2);
    ctx.fill();

    // Cabeça
    ctx.beginPath();
    ctx.arc(0.57, -1.91, 0.27, 0, Math.PI * 2);
    ctx.fill();

    // Bico
    ctx.beginPath();
    ctx.moveTo(0.8, -1.95);
    ctx.lineTo(1.06, -1.88);
    ctx.lineTo(0.8, -1.81);
    ctx.closePath();
    ctx.fill();

    // Crista
    ctx.beginPath();
    ctx.arc(0.47, -2.16, 0.1, 0, Math.PI * 2);
    ctx.arc(0.57, -2.22, 0.11, 0, Math.PI * 2);
    ctx.arc(0.67, -2.14, 0.09, 0, Math.PI * 2);
    ctx.fill();

    // Barbela
    ctx.beginPath();
    ctx.ellipse(0.71, -1.72, 0.075, 0.13, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Olho (pequeno ponto claro)
    ctx.beginPath();
    ctx.arc(0.64, -1.96, 0.042, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 232, 180, 0.78)";
    ctx.fill();

    ctx.restore();
  }

  function desenharGalos(cercaY, agora, p) {
    const w = estado.largura;
    const h = estado.altura;
    const quantidade = estado.fios.length;
    if (quantidade === 0) return;

    const dimensao = Math.min(w, h);
    const escalaBase = limitar(dimensao * (w < 560 ? 0.037 : 0.042), 10, 30);
    const inicio = w < 560 ? 0.085 : 0.14;
    const fim = w < 560 ? 0.8 : 0.69;

    for (let i = 0; i < quantidade; i++) {
      const fio = estado.fios[i];
      const avanco = i / (TOTAL_FIOS - 1);
      const x = w * (inicio + (fim - inicio) * avanco) + (i % 2 === 0 ? -1 : 1) * w * 0.004;
      const escala = escalaBase * (0.92 + (i % 3) * 0.055);
      const idade = estado.reduzido ? 1000 : agora - fio.nasceu;
      const alfa = estado.reduzido ? 1 : clamp01(idade / 600);
      const pulo = estado.reduzido ? 0 : -Math.sin(clamp01(idade / 750) * Math.PI) * escala * 0.14;

      if (alfa > 0.01) {
        desenharGalo(x, cercaY, escala, alfa, pulo);
      }
    }
  }

  /* ---------- Toldo de fios ---------- */
  function desenharToldo(agora, p) {
    const w = estado.largura;
    const h = estado.altura;
    const dimensao = Math.min(w, h);
    const esquerda = w * 0.07;
    const direita = w * 0.93;
    const extensao = direita - esquerda;
    const larguraFio = limitar(dimensao * 0.0062, 2.4, 5.4);

    // Postes que sustentam o toldo
    const corPoste = cor(misturar([16, 20, 36], [44, 30, 19], p), 0.92);
    ctx.strokeStyle = corPoste;
    ctx.lineWidth = Math.max(2, dimensao * 0.004);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(esquerda, h * 0.105);
    ctx.lineTo(esquerda, h * 0.845);
    ctx.moveTo(direita, h * 0.105);
    ctx.lineTo(direita, h * 0.845);
    ctx.stroke();

    // Pequenos topos dos postes
    ctx.fillStyle = corPoste;
    ctx.beginPath();
    ctx.arc(esquerda, h * 0.098, dimensao * 0.008, 0, Math.PI * 2);
    ctx.arc(direita, h * 0.098, dimensao * 0.008, 0, Math.PI * 2);
    ctx.fill();

    if (estado.fios.length === 0) return;

    const colunas = 36;
    const passo = extensao / colunas;
    const fios = estado.fios;
    const fiosInvertidos = fios.slice().reverse();
    const corBaseClara = misturar([128, 138, 164], [255, 226, 160], p);
    const corBaseEscura = misturar([83, 94, 121], [235, 172, 72], p);

    for (let coluna = 0; coluna < colunas; coluna++) {
      const x0 = esquerda + coluna * passo;
      const x1 = Math.min(x0 + passo + 0.6, direita);
      const ordem = coluna % 2 === 0 ? fios : fiosInvertidos;

      for (let k = 0; k < ordem.length; k++) {
        const fio = ordem[k];
        const idade = estado.reduzido ? 9999 : agora - fio.nasceu;
        const crescimento = estado.reduzido ? 1 : easeOutCubic(clamp01(idade / 950));
        const limite = esquerda + extensao * crescimento;

        if (x0 >= limite) continue;
        const xFinal = Math.min(x1, limite);

        const u0 = (x0 - esquerda) / extensao;
        const u1 = (xFinal - esquerda) / extensao;

        const y0 = alturaDoFio(fio, u0, agora);
        const y1 = alturaDoFio(fio, u1, agora);

        // Sombra: dá a sensação de fio passando por baixo de outro
        ctx.beginPath();
        ctx.moveTo(x0, y0 + 1.6);
        ctx.lineTo(xFinal, y1 + 1.6);
        ctx.lineWidth = fio.largura;
        ctx.strokeStyle = "rgba(20, 14, 26, 0.22)";
        ctx.stroke();

        // Fio principal
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(xFinal, y1);
        ctx.lineWidth = fio.largura;
        ctx.strokeStyle = cor(
          misturar(corBaseEscura, corBaseClara, u0),
          0.58 + 0.36 * p
        );
        ctx.stroke();

        // Brilho fino sobre o fio
        ctx.beginPath();
        ctx.moveTo(x0, y0 - fio.largura * 0.22);
        ctx.lineTo(xFinal, y1 - fio.largura * 0.22);
        ctx.lineWidth = Math.max(0.8, fio.largura * 0.28);
        ctx.strokeStyle = "rgba(255, 243, 206, " + (0.16 + 0.28 * p) + ")";
        ctx.stroke();
      }
    }

    // Franjas nas pontas, quando a manhã fica completa
    if (estado.completo && !estado.reduzido) {
      ctx.strokeStyle = "rgba(255, 226, 160, 0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const x = esquerda + (extensao / 9) * (i + 0.5);
        const balanco = Math.sin(agora * 0.0015 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(x, h * 0.405);
        ctx.lineTo(x + balanco, h * 0.435);
        ctx.stroke();
      }
    }
  }

  function alturaDoFio(fio, u, agora) {
    const h = estado.altura;
    const centro = Math.sin(Math.PI * u);
    const tempo = estado.reduzido ? 0 : agora * 0.00035;
    const onda = Math.sin(u * Math.PI * 2 * fio.ondas + fio.fase + tempo) * fio.amplitude * (0.35 + 0.65 * centro);
    return fio.baseFrac * h + centro * fio.sag * h + onda;
  }

  /* ---------- Partículas douradas ---------- */
  function desenharParticulas(p, agora) {
    if (p < 0.35) return;
    const w = estado.largura;
    const h = estado.altura;
    const alfaBase = (p - 0.35) * 0.55;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < particulas.length; i++) {
      const part = particulas[i];
      const derivaY = estado.reduzido ? 0 : Math.sin(agora * 0.00016 * part.deriva + part.fase) * 0.012;
      const derivaX = estado.reduzido ? 0 : Math.cos(agora * 0.00012 * part.deriva + part.fase) * 0.006;
      const x = (part.x + derivaX) * w;
      const y = (part.y + derivaY) * h;
      const cintilar = 0.55 + 0.45 * Math.sin(agora * 0.001 + part.fase);

      ctx.beginPath();
      ctx.arc(x, y, part.raio, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 219, 151, " + (alfaBase * cintilar) + ")";
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- Pulsos do grito ---------- */
  function desenharPulsos(agora) {
    if (estado.reduzido || estado.pulsos.length === 0) return;

    estado.pulsos = estado.pulsos.filter(function (pulso) {
      return agora - pulso.nasceu < 1100;
    });

    const w = estado.largura;
    const h = estado.altura;
    const dimensao = Math.min(w, h);

    for (let i = 0; i < estado.pulsos.length; i++) {
      const pulso = estado.pulsos[i];
      const x = pulso.x * w;
      const y = pulso.y * h;

      for (let anel = 0; anel < 2; anel++) {
        const t = (agora - pulso.nasceu - anel * 140) / 850;
        if (t < 0 || t > 1) continue;

        const raio = dimensao * (0.012 + 0.14 * easeOutCubic(t));
        const alfa = (1 - t) * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, raio, 0, Math.PI * 2);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = "rgba(255, 228, 163, " + alfa + ")";
        ctx.stroke();
      }

      for (let s = 0; s < pulso.sementes.length; s++) {
        const semente = pulso.sementes[s];
        const t = (agora - pulso.nasceu) / 800;
        if (t > 1) continue;
        const distancia = dimensao * 0.11 * easeOutCubic(t);
        const px = x + Math.cos(semente.angulo) * distancia * semente.velocidade;
        const py = y + Math.sin(semente.angulo) * distancia * semente.velocidade;

        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 236, 183, " + ((1 - t) * 0.65) + ")";
        ctx.fill();
      }
    }
  }

  /* ---------- Vinheta ---------- */
  function desenharVinheta(p) {
    const w = estado.largura;
    const h = estado.altura;
    const gradiente = ctx.createRadialGradient(
      w * 0.5, h * 0.45, Math.min(w, h) * 0.28,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.78
    );
    gradiente.addColorStop(0, "rgba(4, 8, 18, 0)");
    gradiente.addColorStop(1, "rgba(4, 8, 18, " + (0.46 - 0.3 * p) + ")");
    ctx.fillStyle = gradiente;
    ctx.fillRect(0, 0, w, h);
  }

  /* ---------- Cena completa ---------- */
  function desenhar(agora) {
    if (!estado.largura || !estado.altura) return;

    const w = estado.largura;
    const h = estado.altura;
    const p = clamp01(estado.percentual / 100);
    const luz = suavizar(p);

    ctx.clearRect(0, 0, w, h);

    const paleta = paletaDoCeu(luz);
    const ceu = ctx.createLinearGradient(0, 0, 0, h);
    ceu.addColorStop(0, cor(paleta.topo, 1));
    ceu.addColorStop(0.47, cor(paleta.meio, 1));
    ceu.addColorStop(0.82, cor(paleta.base, 1));
    ctx.fillStyle = ceu;
    ctx.fillRect(0, 0, w, h);

    desenharEstrelas(luz, agora);
    desenharSol(luz);
    desenharColinas(luz);

    const cercaY = h * 0.842;
    desenharCerca(cercaY, luz);
    desenharGalos(cercaY, agora, luz);
    desenharParticulas(luz, agora);
    desenharToldo(agora, luz);
    desenharPulsos(agora);
    desenharVinheta(luz);
  }

  /* ---------- Mediunidor, mensagens e estado ---------- */
  function emitirAtualizacao(luz) {
    document.dispatchEvent(new CustomEvent("manha:update", {
      detail: {
        fios: estado.fios.length,
        total: TOTAL_FIOS,
        luz: Math.round(luz),
        completo: estado.completo
      }
    }));
  }

  function atualizarMedidor(forcar) {
    const luz = Math.round(estado.percentual);
    const exibir = estado.completo && estado.percentual >= 99.5 ? 100 : luz;

    if (!forcar && exibir === estado.ultimoPctExibido) {
      if (estado.completo && estado.percentual >= 99.5) mostrarFinal();
      return;
    }

    estado.ultimoPctExibido = exibir;

    if (els.pct) els.pct.textContent = exibir + "%";
    if (els.luz) els.luz.textContent = exibir + "%";
    if (els.fill) els.fill.style.width = exibir + "%";
    if (els.barra) els.barra.setAttribute("aria-valuenow", String(exibir));

    emitirAtualizacao(exibir);

    if (estado.completo && estado.percentual >= 99.5) mostrarFinal();
  }

  function atualizarMensagem() {
    if (!els.mensagem) return;

    const n = estado.fios.length;
    let texto;

    if (n === 0) {
      texto = "Nenhum grito lançado ainda. Clique no céu para começar a tecer.";
    } else if (n === 1) {
      texto = "Um galo sozinho não tece uma manhã.";
    } else if (n < TOTAL_FIOS) {
      texto = n + " galos já entregam seus gritos uns aos outros. O céu clareia, mas a manhã ainda não está tecida.";
    } else {
      texto = "A manhã está tecida: cada grito encontrou outro grito.";
    }

    els.mensagem.textContent = texto;
  }

  function atualizarDescricao() {
    if (!els.descricao) return;

    const n = estado.fios.length;
    const pct = Math.round(estado.percentual);
    let texto;

    if (n === 0) {
      texto = "Cena noturna: céu azul-escuro com estrelas, horizonte baixo e nenhum galo no poleiro. Nenhum fio foi lançado.";
    } else if (n < TOTAL_FIOS) {
      texto = "Céu em amanhecer parcial: " + n + " de 8 galos no poleiro e " +
        (n === 1 ? "um fio fraco" : n + " fios entrelaçados") +
        " cruzando o céu. A luz ocupa cerca de " + pct + "% da cena.";
    } else {
      texto = "Oito galos no poleiro. Oito fios de sol formam um toldo entrelaçado; o céu está dourado e o sol surgiu no horizonte. Manhã completa.";
    }

    els.descricao.textContent = texto;
  }

  function mostrarFinal() {
    if (estado.finalMostrado) return;
    estado.finalMostrado = true;
    if (els.final) els.final.hidden = false;
  }

  /* ---------- Laço de animação ---------- */
  function agendar() {
    if (rafId !== null) return;
    if (estado.reduzido || !estado.visivel || document.hidden) return;
    rafId = window.requestAnimationFrame(quadro);
  }

  function quadro(agora) {
    rafId = null;

    if (estado.reduzido || !estado.visivel || document.hidden) return;

    if (estado.ultimoQuadro && agora - estado.ultimoQuadro < 30) {
      agendar();
      return;
    }

    const dt = estado.ultimoQuadro
      ? Math.min(0.08, (agora - estado.ultimoQuadro) / 1000)
      : 0.016;
    estado.ultimoQuadro = agora;

    const diferenca = estado.alvo - estado.percentual;
    if (Math.abs(diferenca) > 0.15) {
      estado.percentual += diferenca * Math.min(1, dt * 4.2);
    } else {
      estado.percentual = estado.alvo;
    }

    atualizarMedidor(false);
    if (estado.fios.length > 0) atualizarDescricao();
    desenhar(agora);
    agendar();
  }

  /* ---------- Ações ---------- */
  function atualizarAriaPalco() {
    if (estado.completo) {
      palco.setAttribute("aria-label", "Manhã completa. Use o botão Reiniciar para tecer novamente.");
      palco.setAttribute("aria-disabled", "true");
    } else {
      palco.setAttribute("aria-label", "Palco interativo. Pressione Espaço ou Enter, ou clique, para lançar o grito de um galo e criar um fio.");
      palco.removeAttribute("aria-disabled");
    }
  }

  function lancarFio(xNormalizado, yNormalizado) {
    if (estado.completo) return;

    const indice = estado.fios.length;
    const agora = performance.now();

    estado.fios.push({
      indice: indice,
      nasceu: agora,
      baseFrac: 0.148 + (indice / (TOTAL_FIOS - 1)) * 0.252,
      fase: Math.random() * Math.PI * 2,
      ondas: 2.1 + Math.random() * 1.7,
      amplitude: estado.altura * (0.0035 + Math.random() * 0.0035),
      sag: 0.012 + Math.random() * 0.01,
      largura: limitar(Math.min(estado.largura, estado.altura) * 0.0062, 2.4, 5.4) * (0.9 + Math.random() * 0.25)
    });

    if (!estado.reduzido) {
      const sementes = [];
      for (let i = 0; i < 7; i++) {
        sementes.push({
          angulo: (Math.PI * 2 * i) / 7 + Math.random() * 0.5,
          velocidade: 0.7 + Math.random() * 0.6
        });
      }
      estado.pulsos.push({
        x: clamp01(xNormalizado),
        y: clamp01(yNormalizado),
        nasceu: agora,
        sementes: sementes
      });
    }

    estado.completo = estado.fios.length >= TOTAL_FIOS;
    estado.alvo = (estado.fios.length / TOTAL_FIOS) * 100;

    if (estado.reduzido) {
      estado.percentual = estado.alvo;
    }

    palco.classList.add("palco--iniciado");
    atualizarAriaPalco();

    if (els.fios) els.fios.textContent = String(estado.fios.length);
    if (els.btnGrito) els.btnGrito.disabled = estado.completo;

    atualizarMensagem();
    atualizarMedidor(true);
    atualizarDescricao();

    if (estado.reduzido) {
      desenhar(0);
    } else {
      agendar();
    }
  }

  function reiniciar() {
    estado.fios = [];
    estado.pulsos = [];
    estado.percentual = 0;
    estado.alvo = 0;
    estado.completo = false;
    estado.finalMostrado = false;
    estado.ultimoPctExibido = -1;

    palco.classList.remove("palco--iniciado");
    if (els.final) els.final.hidden = true;
    if (els.btnGrito) els.btnGrito.disabled = false;
    if (els.fios) els.fios.textContent = "0";

    atualizarAriaPalco();
    atualizarMensagem();
    atualizarMedidor(true);
    atualizarDescricao();

    if (estado.reduzido) {
      desenhar(0);
    } else {
      desenhar(performance.now());
      agendar();
    }
  }

  /* ---------- Eventos ---------- */
  palco.addEventListener("click", function (evento) {
    const retangulo = palco.getBoundingClientRect();
    if (!retangulo.width || !retangulo.height) return;

    const x = (evento.clientX - retangulo.left) / retangulo.width;
    const y = (evento.clientY - retangulo.top) / retangulo.height;

    lancarFio(x, y);
  });

  palco.addEventListener("keydown", function (evento) {
    if (evento.key === " " || evento.key === "Spacebar" || evento.key === "Enter") {
      evento.preventDefault();
      lancarFio(0.5, 0.42);
    }
  });

  if (els.btnGrito) {
    els.btnGrito.addEventListener("click", function (evento) {
      evento.stopPropagation();
      lancarFio(0.36 + Math.random() * 0.28, 0.32 + Math.random() * 0.18);
    });
  }

  if (els.btnReiniciar) {
    els.btnReiniciar.addEventListener("click", reiniciar);
  }

  /* ---------- Preferência por menos movimento ---------- */
  function aoMudarMovimento(evento) {
    estado.reduzido = evento.matches;
    if (estado.reduzido) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      estado.percentual = estado.alvo;
      atualizarMedidor(true);
      desenhar(0);
    } else {
      estado.ultimoQuadro = 0;
      agendar();
    }
  }

  if (PREFERE_POUCO_MOVIMENTO.addEventListener) {
    PREFERE_POUCO_MOVIMENTO.addEventListener("change", aoMudarMovimento);
  } else if (PREFERE_POUCO_MOVIMENTO.addListener) {
    PREFERE_POUCO_MOVIMENTO.addListener(aoMudarMovimento);
  }

  /* ---------- Pausar quando fora da tela ou aba oculta ---------- */
  if ("IntersectionObserver" in window) {
    const observadorPalco = new IntersectionObserver(
      function (entradas) {
        estado.visivel = entradas[0].isIntersecting;
        if (estado.visivel) {
          estado.ultimoQuadro = 0;
          agendar();
        } else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0 }
    );
    observadorPalco.observe(palco);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      estado.ultimoQuadro = 0;
      agendar();
    }
  });

  window.addEventListener("resize", dimensionar);

  if ("ResizeObserver" in window) {
    const observadorTamanho = new ResizeObserver(function () {
      dimensionar();
    });
    observadorTamanho.observe(palco);
  }

  /* ---------- Inicialização ---------- */
  dimensionar();
  atualizarMensagem();
  atualizarDescricao();
  atualizarAriaPalco();
  atualizarMedidor(true);
  desenhar(estado.reduzido ? 0 : performance.now());
  agendar();

  window.addEventListener("load", dimensionar);
})();
