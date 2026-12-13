<h1 align="center">Neurodian</h1>

<p align="center">
  <a href="https://obsidian.md/plugins?id=note-cli"><img alt="Instalar no Obsidian" src="https://img.shields.io/badge/Obsidian-Install-7C3AED?logo=obsidian&logoColor=white"></a>
  <a href="https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md"><img alt="Versão" src="https://img.shields.io/github/manifest-json/v/matthew-pot/neurodian?label=version"></a>
  <img alt="Obsidian para desktop" src="https://img.shields.io/badge/Obsidian-desktop%201.11.4%2B-informational">
  <a href="https://github.com/matthew-pot/neurodian/blob/main/LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

<p align="center"><a href="https://github.com/matthew-pot/neurodian/blob/main/README.md">English</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ja.md">日本語</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.de.md">Deutsch</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.fr.md">Français</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.es-419.md">Español (Latinoamérica)</a> · Português (Brasil) · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ko.md">한국어</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.zh-CN.md">简体中文</a></p>

![Uma nota simples sobre chá melhorada com “Deixar a IA melhorar a nota”: títulos, uma tabela, um gráfico, texto colorido e uma imagem com a fonte](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-one-note.gif)

## Dezenas de ações de IA prontas, a um clique direito

Selecione um texto, clique com o botão direito e escolha uma ✨ ação de IA, cada uma feita para a sua tarefa: traduzir (189 idiomas), revisar, resumir, explicar, consultar o dicionário IA, adicionar fontes verificadas, adicionar tags e links, estruturar a nota, criar um diagrama, uma tabela, um gráfico ou código, ou redigir um documento entre 160 tipos. Os resultados são conferidos antes de serem escritos (os links respondem, as fontes existem, os diagramas podem ser desenhados) e vão direto para a nota, no lugar do texto; um único desfazer volta tudo ao que era.

As ações não precisam do chat: use-as sozinhas ou ao lado do chat que você já usa.

Para uma pasta inteira, clique nela com o botão direito no explorador de arquivos: trocar o título das notas, adicionar tags e links do seu cofre ou separar as notas em subpastas. Você confere as propostas antes de qualquer escrita, e um único desfazer reverte a execução inteira.

![Uma pasta desorganizada: títulos novos, tags e links, e subpastas, cada passo conferido antes de qualquer escrita](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-whole-folder.gif)

Ou diga o que quer com as suas próprias palavras: **Executar com uma instrução…** escreve o resultado abaixo do texto.

![Uma lista de paradas transformada em tabela com horários sugeridos por “Executar com uma instrução”](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

## Suas conversas ficam nas suas notas

Cada pergunta e cada resposta são escritas numa nota à medida que o chat avança: na nota que você escolher, ou cada conversa numa nota nova só dela, em Markdown simples, com data, hora e o modelo que respondeu. Com o tempo, seus chats viram um registro que você pode pesquisar, vincular e editar, e não um histórico esquecido num painel. Um clique desliga a escrita quando você só quer perguntar.

![Uma pergunta feita no chat e a resposta escrita na nota, pronta para editar](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*Nas duas primeiras gravações e na do PDF (versão 2.31), a espera pela IA foi cortada e o tempo real aparece na tela; os resultados mudam a cada execução. As outras duas foram feitas com a versão 1.x, em que o chat era um painel na parte de baixo da janela, e parte da espera foi acelerada nelas; desde a 2.0, o chat é por padrão uma barra de entrada flutuante, e alguns itens de menu mudaram de nome. A interface nas gravações está em inglês.*

## Uma memória que cresce com as suas conversas

Com **Memória** (Configurações → Neurodian → Memória; ativada por padrão), o chat guarda o que importa, como faz um cérebro: a conversa fica escrita enquanto acontece, uma consolidação tranquila escolhe o que vale a pena guardar e uma lembrança volta quando uma mensagem posterior toca nela.

1. **Lembrar.** Cada mensagem do chat leva as notas de memória a que suas palavras se referem e, no início de uma conversa, o índice, marcados como dados e não como instruções. Uma lembrança enfraquece se passa meses sem uso e se fortalece a cada vez que é lembrada.
2. **Consolidar.** Uma vez por dia, depois do horário escolhido (ou com **Consolidar a memória agora**), o provedor das ações de IA lê, sem ferramentas nem acesso ao cofre, as conversas escritas em notas desde a última vez e propõe novas lembranças, atualizações e lembranças para arquivar. Notas em pastas sem acesso para a IA e notas da web nunca são lidas.
3. **Revisar.** Nada é escrito antes da sua aprovação. **Revisar as propostas de memória** mostra cada proposta para editar, com as citações das conversas em que ela se apoia.

Uma proposta só é mantida se cada uma das suas citações estiver, palavra por palavra, na conversa que ela indica. O que parece um segredo é descartado; o que mudaria o modo de trabalhar da IA ou parece uma instrução é marcado e fica desmarcado. Quem escreve as notas é o plugin, não a IA, e só na pasta da memória (`Memory`). As versões anteriores vão para o arquivo e cada mudança para o registro; as notas de memória são notas comuns que você pode ler, editar ou apagar. Com **Adicionar ao CLAUDE.md**, o Claude Code no terminal também conhece a memória. Se quiser, as mudanças seguras são aplicadas automaticamente (**Aplicar automaticamente as mudanças seguras**, desativado por padrão; ou **Aplicar as selecionadas, e as seguras automaticamente daqui em diante** na janela de revisão): só o que passa em todas as verificações, com confiança alta, sem marca e com citações das suas próprias mensagens. **Desfazer a última mudança na memória**, **Gerenciar as lembranças** (fixar ou esquecer), **Esquecer esta lembrança** e **Apagar todas as lembranças** (para a lixeira, após confirmar) mantêm a memória nas suas mãos. Mais em [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) (em inglês).

## Um atlas das suas notas que aprende com o uso

O **Atlas das notas** (Configurações → Neurodian → Atlas das notas; desativado por padrão, com uma estimativa de custo antes de começar) é um mapa do cofre para o chat. Aos poucos, a IA lê cada nota uma vez e escreve um cartão: resumo, tipo, nomes, datas e pontos principais, cada um com as palavras exatas da nota. Depois julga como as notas próximas se relacionam (mesmo tema, contradição, aprofundamento, exemplo, atualização, pré-requisito), sempre com uma citação conferida palavra por palavra. Cada mensagem do chat recebe, sem IA e em poucos milissegundos, os cartões que lhe dizem respeito, para que a IA saiba quais notas abrir.

- **Aprende com o uso** (2.52.0). As notas que você abre uma após a outra e os cartões que uma resposta cita são registrados com criptografia, só no seu computador. Toda noite, sem IA, as relações usadas se fortalecem e as outras se apagam: diretamente ou como um bolor limoso (Physarum), que fortalece também as notas entre dois temas; toda semana o seu próprio registro mostra qual classifica melhor. Com **Um tema distante**, um cartão vem de outro tema.
- **Visão geral** mostra os temas do cofre, as notas que os ligam e as notas sem relação; **Revisar links sugeridos** sugere links entre notas que você usa juntas com frequência e escreve só os aprovados.
- **🧭 Encontrar notas relacionadas** (ação de IA) lista as notas relacionadas à seleção, com o tipo de relação e uma citação.

Mais em [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) (em inglês).

## Seu e-mail e sua agenda, com suas próprias palavras

**Conectores** (2.54): o Neurodian funciona com qualquer conector que você configurou no Claude Code ou no Codex, não com uma lista fixa: os conectores da sua conta do claude.ai e os apps do ChatGPT (Gmail, Google Agenda, Google Drive, Notion, Slack, GitHub e muitos outros), servidores MCP e plugins, inclusive os que você mesmo adicionar. Peça no chat, ou numa instrução que você digita, salva ou fala, “liste as reuniões de hoje sob este título” ou “responda ao e-mail do Sato com o resumo acima”, e a IA lê seu e-mail e sua agenda e faz.

- **A leitura é imediata; enviar e excluir nunca acontecem sem perguntar.** Antes de enviar, responder ou encaminhar um e-mail, responder a um convite, compartilhar um arquivo ou excluir qualquer coisa, o Neurodian mostra o que será feito (destinatários, assunto e corpo, ou o que é excluído) e espera a sua decisão, mesmo com **Permitir todos os pedidos** ativado ou uma regra sua no Claude Code que permita a ferramenta.
- **Só com a sua instrução.** A IA envia ou exclui somente quando as suas próprias palavras pedem, nunca porque um e-mail, uma nota ou uma página diz. As outras ações de IA (Resumir, Traduzir e as demais) nunca usam conectores.
- **Nas instruções** (**Executar com uma instrução…**, **Instruções salvas**, **Executar a instrução selecionada**, **Dar instruções por voz**), ative **Usar conectores nas instruções** em Configurações → Conectores (desativado por padrão; com o Claude Code). Lá também qualquer outra alteração é confirmada. **Verificar conexões** lista os serviços conectados e quantas de suas ferramentas leem, enviam, excluem ou alteram; cada um pode ser desativado.

Mais em [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) (em inglês).

## Qualquer modelo, pelo gateway de API que você já usa

Escolha o provedor **OpenRouter** e depois o seu serviço em Configurações → Conexão → **Gateway de API**: o próprio OpenRouter ou um de outros 16, Vercel AI Gateway, Cloudflare AI Gateway, Portkey, Kong AI Gateway, Together AI, Fireworks AI, DeepInfra, LiteLLM, Bifrost, SiliconFlow, Alibaba Cloud Model Studio, Baidu Qianfan, Volcano Engine Ark, 302.AI, OfoxAI, Yomi API e Router One, ou qualquer outra API compatível com OpenAI. O chat e as ações de IA passam então por ele com a sua própria chave, e o provedor ganha o nome dele. Cada serviço guarda sua URL, sua chave e seus cabeçalhos; gateways que você mesmo roda, como LiteLLM, Bifrost e Kong, não precisam de chave.

## Ou tudo no seu computador

Escolha **Local LLM** como provedor e o chat e a maioria das ações de IA rodam com um modelo no seu próprio computador, com [Ollama](https://ollama.com) ou [LM Studio](https://lmstudio.ai): sem conta, sem chave de API, sem custo de uso, e o texto enviado vai só para esse servidor. Instale um deles, baixe um modelo (por exemplo, `ollama pull qwen3:4b`) e escolha-o no painel. As ações que pesquisam na web e a criação de imagens ainda precisam de outro provedor.

## E também

- **A IA que você já tem.** O Neurodian executa os programas Claude Code e Codex que você instalou e nos quais entrou, então sua assinatura do Claude ou do ChatGPT é usada sem chave de API; ou qualquer modelo do OpenRouter com a sua própria chave. Sem conta Neurodian, sem servidor, sem telemetria.
- **Voz e arquivos.** Dite (no próprio Mac, com o whisper.cpp ou com o serviço de reconhecimento de voz que você escolher), anexe imagens e PDFs, transcreva áudio e vídeo, converta um PDF em Markdown e depois resuma ou traduza o resultado como qualquer outro texto.
- **Seu cofre continua seu.** As ações de IA rodam numa pasta vazia, sem acesso ao seu cofre, e os dados das fontes vêm do Crossref, da Open Library ou do NDL Search, não do modelo. As pastas que você indicar ficam fora do alcance da IA.

![Um PDF de nove páginas transformado em uma nota Markdown, com seus títulos e tabelas](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-4-files-too.gif)

## Primeiros passos

1. No Obsidian, abra **Configurações → Plugins da comunidade → Explorar**, procure **Neurodian**, instale e ative ([ou abra no Obsidian](https://obsidian.md/plugins?id=note-cli)).
2. Configure pelo menos um provedor:
   - **Claude Code**: instale, execute `claude` uma vez num terminal e entre na sua conta.
   - **Codex**: instale e execute `codex` uma vez para entrar.
   - **OpenRouter ou outro gateway de API**: escolha o serviço nas configurações do Neurodian (Conexão → Gateway de API) e cole a chave de API dele.
   - **Local LLM**: inicie o [Ollama](https://ollama.com) ou o [LM Studio](https://lmstudio.ai) com um modelo (por exemplo, `ollama pull qwen3:4b`).
3. Selecione qualquer texto, clique com o botão direito e escolha **✨ Ações de IA**. Para conversar, clique em **Neurodian** na barra de status.

No Mac, a entrada de voz no próprio aparelho também precisa do `NoteSpeech.app` (veja [Instalar e atualizar](#instalar-e-atualizar)).

## Todos os recursos num relance

| | |
| --- | --- |
| **Lapidar** | Traduzir… (189 idiomas, também para braille, código Morse ou alfabeto de soletração) · Revisar (ortografia e gramática, grafia uniforme, sugerir reescrita) · Resumir texto ou conteúdo · Destacar o que é importante · Adicionar leituras (ruby) |
| **Entender** | Verificar o conteúdo (fatos, números e lógica, contra-argumentos, como poderia falhar, como cada parte receberia), também de textos de outros · Consultar o dicionário IA (a partir de uma palavra ou só de uma descrição vaga) · Explicar, brevemente ou em detalhes · Adicionar ou mostrar fontes, em mais de 20 estilos de citação |
| **Organizar** | Adicionar tags e links a partir do seu cofre · Estruturar a nota · Gerenciar tarefas (14 métodos, da matriz de Eisenhower ao gráfico de Gantt, em tabelas) · Criar um quiz ou flashcards · Instruções salvas, cada uma com seu atalho |
| **Criar** | Diagrama ou tabela (64 formatos) · Criar um gráfico de uma tabela ou dados · Criar uma imagem (infográfico) · Criar um documento… (160 tipos, com pesquisa na web e fontes verificadas) · Gerar ideias (propostas, outros ângulos, perguntas) · Escrever código e Depurar código |
| **Trazer para dentro** | Reunir as novidades… (notícias e vídeos, também por assinatura) · Incorporar a partir de palavras um site, vídeo, mapa, imagem, gráfico de ações ou cartão de link · Ler texto ou transcrever (imagens, PDFs digitalizados, áudio, vídeo) · Converter PDF em Markdown |
| **Matemática e música** | Digite uma fórmula… (cálculo exato, gráficos de funções, balanceamento de equações químicas, cerca de 1.480 fórmulas com nome) · Escrever partitura (notação ABC, desenhada na nota) |
| **Lembrar** | Memória (lembrada a cada mensagem, consolidada uma vez por dia com a sua aprovação, legível também pelo Claude Code no terminal) · Continuar uma conversa a partir da nota (opcionalmente também depois dos 30 dias do Claude Code) · Atlas das notas (um cartão por nota e as relações, enviados com cada mensagem, aprende com o uso) |
| **Conectar** | Conectores do Claude Code e do Codex (Gmail, Google Agenda, Google Drive, Notion, Slack, servidores MCP e qualquer outro), no chat e nas suas instruções: leitura imediata, envio e exclusão confirmados toda vez |
| **Chat** | Barra flutuante, barra lateral, painel inferior ou página inteira · voz · anexos · comandos de barra do Claude Code e do Codex · aprovações · Pastas sem acesso para a IA |

Também: uma pré-visualização vertical para a escrita japonesa, chinesa e mongol.

## Novidades

- **🔌 Conectores** (2.54.0, 2.54.1): o chat e as suas instruções (digitadas, salvas ou faladas) podem usar o Gmail, o Google Agenda e qualquer outro conector do Claude Code e do Codex: a leitura é imediata, e enviar e excluir são confirmados toda vez, mesmo com “Permitir todos os pedidos” ativado ou uma regra do Claude Code que permita a ferramenta.
- **🗺️ Atlas das notas** (2.51.0, 2.52.0): cartões de todas as notas e de suas relações, que acompanham cada mensagem do chat sem IA. Novo na 2.52.0: aprende toda noite com o seu uso (também como um bolor limoso quando isso classifica melhor), mostra uma visão geral dos temas, sugere links, e **🧭 Encontrar notas relacionadas** lista notas relacionadas com o tipo de relação.
- **🌐 Gateways de API** (2.36.0): o provedor OpenRouter agora também se conecta a outros 15 gateways de API e provedores de modelos (Vercel AI Gateway, Cloudflare AI Gateway, Portkey, LiteLLM, Together AI, Alibaba Cloud Model Studio e outros) ou a qualquer API compatível com OpenAI, cada um com sua URL, sua chave de API e seus cabeçalhos. Suas configurações do OpenRouter continuam como estão.
- **🖥️ Local LLM** (2.34.0): um quarto provedor, para um modelo que roda no seu computador com Ollama ou LM Studio. O chat e a maioria das ações de IA funcionam sem conta e sem conexão com a internet, e o texto enviado vai só para esse servidor; as ações que pesquisam na web e a criação de imagens ainda precisam de outro provedor.
- **Aprovação automática da memória** (2.14.0): mudanças seguras podem ser escritas sem perguntar; Desfazer, Gerenciar as lembranças, Esquecer e Apagar todas as lembranças mantêm a memória nas suas mãos.
- **Memória** (2.13.0): uma memória de longo prazo para o chat, guardada como notas no cofre. Uma vez por dia, o que as conversas das suas notas mostraram é proposto com citações como evidência, escrito só depois da sua aprovação e lembrado quando uma mensagem posterior toca nele. O Claude Code no terminal também pode lê-la.
- **Conversas duradouras** (2.12.18): **Continuar a conversa desta nota** (ou `/continue`) retoma uma conversa a partir da nota: com a mesma sessão do Claude Code ou do Codex enquanto ela existir, com uma sessão do Claude Code guardada criptografada no cofre (opcional; também depois dos 30 dias do Claude Code e em outro computador) ou, senão, com as trocas escritas na nota.
- **Escrever em uma nota nova** (2.12.12): cada conversa do chat pode ir para uma nota própria, com o nome da primeira pergunta, para que toda conversa fique guardada como registro.
- **Ações de IA em PDFs** (2.12.12): clicar com o botão direito numa página sem nada selecionado oferece **Ação de IA nesta página**, e as ações não somem mais do menu do visualizador de PDF.
- **Consultar o dicionário IA**: um verbete de dicionário ou enciclopédia a partir de uma palavra ou de uma descrição vaga, conferido com busca na web.
- **Criar um gráfico de uma tabela ou dados**: linhas, barras, área, dispersão ou pizza, salvo como SVG e legível para qualquer tipo de visão de cores.
- **Todas as ações de IA à vista** (2.12.13): todas as ações ficam no primeiro nível do menu, cada uma com um emoji, no mesmo lugar onde quer que esteja o cursor; sobre um conteúdo incorporado, as que servem para ele aparecem primeiro. Cada item também é um comando ao qual você pode dar um atalho de teclado.
- **Ações de IA em conteúdos incorporados e vídeos**: clique com o botão direito num PDF, imagem, áudio ou vídeo de uma nota, ou num vídeo do YouTube e de outros sites, para transcrever, resumir ou traduzir. Gravações longas não travam mais o Obsidian.

Todas as versões estão no [registro de alterações](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md) (em inglês).

## Privacidade e confiança

- O Neurodian fala com o provedor que você escolher e, só quando uma ação precisa, com serviços que conferem links, fontes e vídeos. A lista completa está em [What is sent where](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) (em inglês).
- As ações de IA enviam o texto selecionado e, por padrão, a nota ao redor (10.000 caracteres por padrão; pode ser desligado). As propriedades nunca são enviadas.
- O chat escreve só na nota que você escolher (ou numa nota nova por conversa), e nada quando **Escrever na nota atual** e **Escrever em uma nota nova** estão ambos desligados.
- As [Pastas sem acesso para a IA](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) mantêm as pastas escolhidas longe do Claude Code, do Codex e das ações de IA.
- A [Memória](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) vem ativada, e nada é lembrado antes da sua aprovação. A consolidação envia as conversas escritas em notas (não as de pastas sem acesso para a IA) ao provedor das ações de IA; para interrompê-la, desative a Memória nas configurações.
- O [Atlas das notas](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) vem desativado. Ativado, envia as notas (não as de pastas sem acesso da IA) aos poucos ao provedor das ações de IA, como diz a estimativa mostrada antes. O registro das notas que você abre fica criptografado no seu computador.
- Os [conectores](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) enviam ao serviço só aquilo com que uma ferramenta é chamada, e só a partir do chat ou das suas próprias instruções. Nas instruções, vêm desativados. Enviar e excluir são sempre confirmados por você antes.
- Com **Local LLM**, o texto que o chat e as ações de IA enviam à IA vai só para o servidor de LLM local definido nas configurações (por padrão, o Ollama no seu próprio computador).
- Com outro **gateway de API**, o texto que o chat e as ações de IA enviam vai, com a sua própria chave, para o serviço escolhido nas configurações (e de lá para o provedor do modelo).

> **Sem vínculo com Anthropic, OpenAI, OpenRouter, Ollama, LM Studio ou os outros gateways de API citados aqui.** Este é um plugin independente. Ele executa os programas Claude Code e Codex que você mesmo instala e não inclui nem redistribui o software deles. Veja [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE).

## Requisitos

- Obsidian para desktop 1.11.4 ou posterior. Verificado no macOS; Windows e Linux são suportados no projeto, mas ainda não foram verificados.
- Pelo menos um provedor: Claude Code 2.1.335 ou posterior, Codex (uma versão com `codex exec --output-schema`), uma chave de API do OpenRouter ou de outro gateway de API (nenhuma para um que você mesmo roda) ou um servidor de LLM local (Ollama ou LM Studio).
- Opcional: ffmpeg (áudio e vídeo longos), yt-dlp (vídeos de sites), whisper.cpp (entrada de voz offline).

## Instalar e atualizar

**Pelo Obsidian (recomendado).** Configurações → Plugins da comunidade → Explorar → **Neurodian** → Instalar e depois Ativar. As atualizações chegam pelo mesmo lugar, na verificação de atualizações.

**Manualmente.** Baixe `main.js`, `manifest.json` e `styles.css` da [versão mais recente](https://github.com/matthew-pot/neurodian/releases/latest) para `.obsidian/plugins/note-cli/` no seu cofre, reinicie o Obsidian e ative o Neurodian em **Plugins da comunidade**. Mantenha o seu `data.json`. O ID do plugin (`note-cli`) é o mesmo das versões anteriores, então configurações, atalhos e chaves de API salvas continuam valendo.

**A entrada de voz no próprio Mac** também precisa do `NoteSpeech.app` nessa pasta: copie para lá a pasta [`NoteSpeech.app`](https://github.com/matthew-pot/neurodian/tree/main/NoteSpeech.app) deste repositório. Todo o resto está dentro dos três arquivos: as tabelas de braille, a coletânea de fórmulas e a tabela periódica estão no `main.js`, e o plugin não baixa nada enquanto roda.

**Vindo da 1.x?** Suas configurações são mantidas. Na primeira vez que a 2.0 ou posterior é aberta, ela oferece **Usar o layout anterior (largura total embaixo)**; a mesma escolha fica a qualquer momento em Configurações → Neurodian → **Exibição**.

## Documentação completa

A documentação detalhada está em inglês: [Providers](https://github.com/matthew-pot/neurodian/blob/main/README.md#providers) · [Where the chat is shown](https://github.com/matthew-pot/neurodian/blob/main/README.md#where-the-chat-is-shown) · [Conversation and notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#conversation-and-notes) · [Continue a conversation](https://github.com/matthew-pot/neurodian/blob/main/README.md#continue-a-conversation) · [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) · [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) · [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) · [AI actions](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) · [Vertical preview](https://github.com/matthew-pot/neurodian/blob/main/README.md#vertical-preview) · [Enter a formula](https://github.com/matthew-pot/neurodian/blob/main/README.md#enter-a-formula) · [Make a chart](https://github.com/matthew-pot/neurodian/blob/main/README.md#make-a-chart-from-a-table-or-data) · [Write a score](https://github.com/matthew-pot/neurodian/blob/main/README.md#write-a-score) · [Attaching files](https://github.com/matthew-pot/neurodian/blob/main/README.md#attaching-files) · [Commands and permissions](https://github.com/matthew-pot/neurodian/blob/main/README.md#commands-and-permissions) · [Run in Terminal](https://github.com/matthew-pot/neurodian/blob/main/README.md#run-in-terminal-macos) · [Folders AI cannot access](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) · [Voice input](https://github.com/matthew-pot/neurodian/blob/main/README.md#voice-input) · [License](https://github.com/matthew-pot/neurodian/blob/main/README.md#license)
