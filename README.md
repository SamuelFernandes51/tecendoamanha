# Tecendo a manhã — experiência interativa

Site de página única criado para o trabalho **“Modernistas no Feed: se a literatura tivesse Instagram”** (3ª série do Ensino Médio, Língua Portuguesa). O grupo estuda **João Cabral de Melo Neto** e o poema **“Tecendo a manhã”**, do livro **A educação pela pedra (1966)**.

Esta página é a **experiência digital interativa** do projeto. Ela não é o perfil de Instagram: o perfil, o feed, os stories e o reel são feitos separadamente pelo grupo.

## O que tem no site

- **Abertura** com apresentação, aviso escolar e atalhos.
- **Entenda o poema**: contexto seguro do autor, ideia central, traços de estilo e um trecho curto com campo para a edição consultada.
- **Animação “Teça a manhã”**: cada clique, toque ou tecla Espaço/Enter lança o grito de um galo e cria um fio. Os fios se entrelaçam e o céu amanhece. Há medidor, mensagens, botão de reiniciar e uma frase final ao completar a manhã.
- **Quiz** de 6 perguntas com alternativas embaralhadas, feedback imediato, progresso, pontuação e opção de refazer.
- **Tecnologia interpreta a obra**: explicação dos eventos, estado, laço de animação, cores e acessibilidade, com um painel que mostra o estado da animação em tempo real.
- **Créditos** com os campos que o grupo deve preencher.

## Arquivos

```
index.html          página única
css/style.css       estilos (tema amanhecer, responsivo)
js/main.js          navegação, menu, revelações e painel técnico
js/animacao.js      animação em canvas, acessibilidade e estado
js/quiz.js          perguntas, embaralhamento, feedback e resultado
favicon.svg         ícone local
README.md           este arquivo
```

Não há frameworks, bibliotecas, build, npm, CDN, APIs externas, fontes externas, cookies ou coleta de dados.

## Como abrir

1. Baixe ou clone a pasta do projeto.
2. Abra o arquivo `index.html` com dois cliques (ou arraste para o navegador).

Tudo funciona por caminhos relativos. Para testar com um servidor local simples (opcional):

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie **todos os arquivos e pastas** deste projeto (mantendo `css/` e `js/`).
   - O `index.html` precisa ficar na raiz do repositório.
2. No repositório, abra **Settings** (Configurações).
3. No menu lateral, clique em **Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**.
5. Selecione a branch **main** e a pasta **/ (root)**. Clique em **Save**.
6. Aguarde alguns minutos. O endereço aparecerá no topo da página de Pages, no formato:
   `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`
7. Abra o link publicado e teste no celular.
8. Gere o **QR Code** desse link com a ferramenta que o grupo preferir e use na apresentação.

Se o repositório for chamado `SEU-USUARIO.github.io`, o site fica em `https://SEU-USUARIO.github.io/` (sem o nome do repositório).

## Antes de entregar: checklist do grupo

Procure no projeto por `[PREENCHER]` e resolva cada campo:

- [ ] **Referência da edição consultada** do poema (seção “Entenda o poema” e créditos).
- [ ] **Integrantes do grupo**.
- [ ] **Turma**.
- [ ] **Professora**.
- [ ] **Escola**.
- [ ] **Referências / bibliografia** usadas na pesquisa.
- [ ] **Link do site publicado** (após o GitHub Pages).
- [ ] Gerar o **QR Code** do link por outra ferramenta e levar na apresentação.

Também revise o trecho citado:

- [ ] Confirmar a grafia, a pontuação e a página do trecho de **“Tecendo a manhã”** na edição usada pelo grupo.
- [ ] Se a edição tiver outra redação, ajustar o trecho ou usar **`[CONFERIR TRECHO NA EDIÇÃO]`** em vez da citação.

O site **não reproduz o poema inteiro** e não inclui QR Code gerado em JavaScript — o QR deve ser gerado pelo grupo com o link publicado.

## Acessibilidade e cuidados

- HTML semântico, títulos, botões nativos e foco visível.
- Palco da animação acessível por teclado (Tab até o palco; Espaço/Enter lança um fio).
- Descrição textual da cena atualizada conforme a interação.
- A preferência **`prefers-reduced-motion`** é respeitada: a cena fica estática e a luz muda sem animação contínua.
- Nenhum dado pessoal é coletado; não há login, cookies ou envio de informações.
- As citações são atribuídas à obra. Qualquer fala ficcional que venha a ser incluída deve ser marcada como ficcional.
