# Through the Stone

*An interactive garden to Coraline's Other World.*

**[SITE](https://fransborges.github.io/the_garden/garden/)**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-00473A?style=flat-square)
![WebGL](https://img.shields.io/badge/WebGL-990000?style=flat-square&logo=webgl&logoColor=white)
![Version](https://img.shields.io/badge/version-1.0.0-3B663B?style=flat-square)

Through the Stone é uma experiência de arte digital interativa inspirada no jardim do Outro Mundo do filme *Coraline* (2009). O projeto combina programação criativa, arte generativa, geometria tridimensional e ASCII colorido para criar um ambiente noturno que o visitante pode explorar através de uma pedra mágica.

A proposta não é reproduzir um jogo, mas criar uma pequena experiência de descoberta: por trás de um cenário escuro e desfocado, existe um jardim vivo, repleto de cores, flores e segredos.


## Índice

- [A experiência](#a-experiência)
- [Funcionalidades](#funcionalidades)
- [Direção artística](#direção-artística)
- [Tecnologias](#tecnologias)
- [Como funciona](#como-funciona)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Execução local](#execução-local)
- [Deploy](#deploy)
- [Acessibilidade e performance](#acessibilidade-e-performance)
- [Referências e créditos](#referências-e-créditos)

## A experiência

Ao abrir a página, o visitante encontra o jardim escurecido e desfocado, uma pedra verde tridimensional e uma breve instrução: **Arraste a pedra pela tela**.

Após o primeiro movimento, a abertura da pedra permite enxergar o cenário com nitidez. O restante da paisagem permanece oculto pelo desfoque. A revelação completa acontece apenas quando o visitante seleciona **Reveal**.

A interface foi pensada para que a animação seja a protagonista: sem título visível, menus ou pontuações, apenas três controles e uma instrução temporária.

| Controle | Ação |
| --- | --- |
| Arrastar com mouse ou toque | Explorar o jardim através da pedra. |
| Reveal / Hide | Revelar o jardim inteiro ou retornar ao modo de exploração. |
| Pause / Resume | Pausar ou retomar as animações ambientais. |
| Restart | Reiniciar a experiência e restaurar o estado inicial. |
| Setas do teclado | Movimentar a pedra quando o canvas está em foco. |
| Espaço | Alternar pausa e retomada com o canvas em foco. |


## Funcionalidades

- Jardim circular gerado proceduralmente, com diferentes espécies de flores, lírios, samambaias e folhagens.
- Vegetação e lua renderizadas em caracteres ASCII coloridos, com brilho e variações de intensidade.
- Árvore vermelha com movimento de vento e pétalas flutuantes.
- Pedra mágica com malha 3D, iluminação de superfície, espessura e inclinação durante o arraste.
- Máscara de revelação que acompanha a abertura da pedra.
- Estrelas que intensificam seu brilho e lua que se desloca suavemente com a aproximação da pedra.
- Vaga-lumes com trajetórias e pulsos luminosos independentes.
- Easter eggs inspirados no filme, incluindo o gato preto, os ratinhos circenses e uma libélula azul.
- Layout responsivo, com suporte a mouse, toque e teclado.
- Execução sem frameworks, bibliotecas externas ou etapa de build.

## Direção artística

O projeto explora o contraste entre o mistério do mundo noturno e a intensidade das cores do jardim mágico. Em vez de aplicar um filtro pixelado à tela inteira, a renderização ASCII é utilizada seletivamente sobre a vegetação e a lua. A pedra mantém uma superfície lisa e polida, enquanto os personagens preservam suas silhuetas e detalhes originais.

### Paleta de cores

| Cor | Hex | Aplicação |
| --- | --- | --- |
| Verde profundo | `#00473A` | Pedra mágica |
| Vermelho | `#D91A24` | Flores |
| Vermelho-coral | `#C91E21` | Árvore |
| Ocre | `#BD7C37` | Flores douradas e detalhes |
| Verde-folha | `#3B663B` | Vegetação |
| Azul-petróleo | `#04262E` | Céu noturno |
| Preto | `#050001` | Pinheiros |
| Roxo-uva | `#7B2CBF` | Flores violetas |
| Rosa-flamingo | `#F28AB2` | Lírios e pétalas |
| Açafrão | `#F9C74F` | Vaga-lumes e brilhos |

## Tecnologias

| Tecnologia / técnica | Responsabilidade |
| --- | --- |
| HTML5 e CSS3 | Estrutura, controles e layout responsivo. |
| JavaScript (Vanilla) | Estados, geração procedural, interações e animação. |
| Canvas 2D | Composição final, caracteres ASCII, personagens, efeitos e máscaras. |
| WebGL e GLSL | Renderização das nuvens de pontos da vegetação quando disponível. |
| Geometria paramétrica | Construção matemática de pétalas, folhas e caules. |
| Rasterização por software | Projeção, iluminação e profundidade da malha 3D da pedra. |
| Pointer Events | Interação unificada por mouse e toque. |
| `requestAnimationFrame` | Loop de animação sincronizado com o navegador. |

## Como funciona

### 1. Geometria procedural e Point Cloud Art

As plantas são construídas a partir de superfícies paramétricas. Pontos e segmentos de linha são distribuídos sobre essas superfícies para representar pétalas, folhas, caules e filamentos. A geração usa um estado pseudoaleatório inicializado por sementes, permitindo reproduzir as geometrias.

O renderizador tenta utilizar WebGL para a vegetação. Caso o contexto gráfico esteja indisponível ou seja perdido, o projeto recorre ao Canvas 2D, utilizando projeções das geometrias armazenadas em cache.

### 2. Colored ASCII Art

A árvore e a vegetação são desenhadas em um canvas intermediário. A imagem é reduzida para uma grade de amostragem, e os valores RGBA são lidos com `getImageData()`.

A intensidade máxima dos canais RGB, combinada à cobertura alfa, determina a escolha de um caractere de uma escala de densidade:

```text
.:;-=+*ox#%&@
```

Cada caractere mantém uma cor derivada da amostra original. Uma camada suavemente desfocada sob os caracteres acrescenta luminosidade. A lua utiliza uma conversão ASCII localizada, com caracteres menores para preservar seu contorno e suas crateras.

### 3. A pedra e a máscara de revelação

A pedra utiliza uma malha tridimensional em formato de anel triangular arredondado. A projeção, as normais de superfície e o teste de profundidade são calculados por um rasterizador em JavaScript.

O orifício da malha produz uma máscara que permite compor a versão nítida do jardim sobre o cenário desfocado. A inclinação da pedra muda de acordo com o movimento do usuário.


## Acessibilidade e performance

O projeto inclui navegação por teclado, indicação visual de foco, instruções para leitores de tela, estados acessíveis nos botões e respeito à preferência `prefers-reduced-motion`.

Para reduzir o custo de renderização, utiliza cache de projeções das plantas e de quadros da pedra, ajuste da resolução interna do canvas, redução do nível de detalhe para plantas menores e reaproveitamento de geometrias. As animações não são atualizadas enquanto a página está oculta.

### Validação e limitações

A versão final foi experimentada em Chromium em resoluções de 390 × 844 e 1280 × 800, com o renderizador Canvas 2D. A validação de desempenho em aparelhos físicos, em outros navegadores e com WebGL ativo permanece pendente.

A pedra e as geometrias botânicas são tridimensionais, mas o jardim não é um ambiente 3D completamente navegável. O gato e os ratinhos são desenhados em Canvas 2D com sombreamento e aparência volumétrica. A conversão ASCII é realizada em Canvas 2D, não em um shader dedicado.

## Referências e créditos

- **[Coraline (2009)](https://www.laika.com/our-films/coraline)** - inspiração para a ambientação, paleta, pedra mágica e personagens.
- **[ulip-point-lines](https://github.com/cloneyou/ulip-point-lines)** - referência de estudo para flores procedurais e renderização de pontos e linhas.
- **[asciiFlowers / ASCII Lilies](https://github.com/chernobayv/asciiFlowers)** - referência de estudo para a conversão de imagens em caracteres ASCII coloridos.
- **Habbo e Gather** - referências secundárias para a exploração de estéticas digitais retrô.

Through the Stone é um projeto de fã independente e não oficial, desenvolvido para experimentação artística e aprendizado de programação criativa. Não possui afiliação com os titulares dos direitos de *Coraline*. Os personagens e demais elementos reconhecíveis pertencem aos respectivos titulares.

Os projetos de referência são creditados como inspiração técnica; não se presume autorização para copiar, redistribuir ou relicenciar seus códigos e materiais. Nenhuma licença de distribuição para este projeto é declarada neste README.

---

*Some things can only be seen through the stone.*
