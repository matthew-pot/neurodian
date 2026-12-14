<h1 align="center">Neurodian</h1>

<p align="center">
  <a href="https://obsidian.md/plugins?id=note-cli"><img alt="在 Obsidian 中安装" src="https://img.shields.io/badge/Obsidian-Install-7C3AED?logo=obsidian&logoColor=white"></a>
  <a href="https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md"><img alt="版本" src="https://img.shields.io/github/manifest-json/v/matthew-pot/neurodian?label=version"></a>
  <img alt="Obsidian 桌面版" src="https://img.shields.io/badge/Obsidian-desktop%201.11.4%2B-informational">
  <a href="https://github.com/matthew-pot/neurodian/blob/main/LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

<p align="center"><a href="https://github.com/matthew-pot/neurodian/blob/main/README.md">English</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ja.md">日本語</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.de.md">Deutsch</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.fr.md">Français</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.es-419.md">Español (Latinoamérica)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.pt-BR.md">Português (Brasil)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ko.md">한국어</a> · 简体中文</p>

![用“让 AI 改进笔记”整理一篇关于茶的普通笔记：加入标题、表格、图表、彩色文字和注明出处的图片](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-one-note.gif)

## 数十种现成的 AI 操作，右键即用

选中文字，点击右键，选择一项 ✨ AI 操作。每项操作都为各自的用途专门打造：翻译（189 种语言）、校对、总结、说明、查 AI 词典、添加经过核实的出处、添加标签和链接、整理笔记结构、生成图解、表格、图表或代码，或者起草 160 种资料中的一种。结果在写入之前会先经过检查（链接能否打开、出处是否真实存在、图解能否绘制），然后直接写入笔记中原文所在的位置；撤销一次即可恢复原状。

这些操作不依赖聊天：可以单独使用，也可以与你正在用的聊天工具并用。

要处理整个文件夹，就在文件列表中右键点击该文件夹：为笔记重新命名、根据仓库中的标签和笔记添加标签和链接，或把笔记归入子文件夹。写入之前先由你确认提议，撤销一次即可还原整次操作。

![对一个杂乱的文件夹重新命名、添加标签和链接并归入子文件夹，每一步都在写入前确认](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-whole-folder.gif)

也可以用自己的话说出想要的结果：**输入指令后执行…** 会把结果写在文字下方。

![用“输入指令后执行”把行程列表变成带建议时间的表格](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

## 对话留在你的笔记里

聊天中的每个问题和回答都会随时写入笔记：写入你选择的笔记，或者每个聊天会话各写入一篇新笔记。内容是纯 Markdown，并附有日期、时间和作答的模型。日积月累，你的聊天就成了可以搜索、链接和编辑的记录，而不是被遗忘在面板里的历史。只想提问时，点一下就能关闭写入。

![在聊天中提出的问题和回答写入笔记，可以直接编辑](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*前两段录屏和 PDF 的录屏（2.31 版）剪掉了 AI 的等待时间，并在画面上显示实际用时；每次运行的结果都会不同。另外两段来自 1.x 版本，当时聊天是窗口底部的面板，其中部分等待时间做了加速处理；从 2.0 起聊天默认是浮动输入栏，部分菜单项也已改名。录屏中的界面为英文。*

## 在对话中成长的记忆

有了 **记忆**（设置 → Neurodian → 记忆；默认开启），聊天会像大脑一样记住重要的事：对话在发生时就被写下，安静的整理挑出值得保留的内容，之后的消息触及它时，记忆就会重现。

1. **想起。** 聊天的每条消息都会附上与其用词相关的记忆笔记，对话开始时还会附上索引，并标明是数据而非指令。几个月不用的记忆会变弱，每次被想起都会变强。
2. **整理。** 每天在你设定的时间之后整理一次（也可以用 **立即整理记忆**）：AI 操作的提供方在没有工具、也无法访问仓库的情况下，读取自上次以来写入笔记的对话，并提议新的记忆、更新和要归档的记忆。AI 无法访问的文件夹中的笔记和来自网络的笔记从不读取。
3. **查看。** 在你批准之前什么也不写入。**查看记忆提议** 会逐条显示提议，可以修改，并附有其依据的对话原文。

只有当提议给出的每段引文都逐字出现在它所指明的对话中时，提议才会保留。看起来像机密的内容会被排除；会改变 AI 工作方式或读起来像指令的内容会被标出，并且默认不勾选。写入笔记的是插件而不是 AI，而且只写入记忆文件夹（`Memory`）。旧版本保存在归档中，每次更改都记入日志；记忆笔记是普通笔记，你可以阅读、修改或删除。使用 **加入 CLAUDE.md** 后，终端中的 Claude Code 也能知道这些记忆。如果愿意，也可以自动应用安全的更改（**自动应用安全的更改**，默认关闭；或在查看窗口中选择 **应用所选，今后自动批准安全的更改**）：只应用通过所有检查、置信度高、没有标记、且引文来自你自己消息的更改。**撤销记忆的上一次更改**、**管理记忆**（固定或忘记）、**忘记这条记忆** 和 **删除所有记忆**（确认后移入回收站）让记忆始终由你掌控。详见 [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory)（英文）。

## 从使用中学习的 Note Atlas

**Note Atlas**（设置 → Neurodian → Note Atlas；默认关闭，开始前会显示费用估算）是供聊天使用的仓库概览图。AI 会逐步把每篇笔记读一遍并写成卡片：摘要、类型、名称、日期和要点，每条都附有笔记中的原文依据。随后判断相近的笔记之间的关系（同一话题、矛盾、详述、示例、更新、前提），并附上逐字核对过的引文。聊天中的每条消息都会在不使用 AI 的情况下、几毫秒内附上相关的卡片，让 AI 知道该打开哪些笔记。

- **从使用中学习**（2.52.0）。你接连打开的笔记和回答提到的卡片会加密记录，只保存在你的电脑上。每晚不使用 AI：用过的关系增强，其余的减弱；可以直接强化，也可以像黏菌（Physarum）那样更新，连两个话题之间的笔记也一起增强；每周用你自己的记录检验哪种排名更好。开启 **较远的话题** 后，会有一张卡片来自另一个话题。
- **概览** 显示仓库中的话题、连接话题的笔记以及没有关系的笔记；**查看建议的链接** 会建议在常一起使用的笔记之间添加链接，只写入你批准的链接。
- **🧭 查找相关笔记**（AI 操作）列出与所选内容相关的笔记，并附上关系类型和引文。

详见 [Note Atlas](https://github.com/matthew-pot/neurodian/blob/main/README.md#note-atlas)（英文）。

## 用你自己的话，处理邮件和日程

**外部服务（连接器）**（2.54）：Neurodian 并非只支持固定的列表，而是能与你在 Claude Code 或 Codex 中设置的所有连接器配合使用：claude.ai 账户的连接器和 ChatGPT 的应用（Gmail、Google 日历、Google 云端硬盘、Notion、Slack、GitHub 等众多服务）、MCP 服务器和插件，你自己添加的也可以。在聊天中，或在你输入、保存或用语音下达的指令中说“把今天的会议列在这个标题下”“用上面的摘要回复佐藤的邮件”，AI 就会读取你的邮件和日程并完成。

- **读取立即进行；发送和删除绝不会未经询问就执行。** 在发送、回复或转发邮件，回复邀请，共享文件，或删除任何内容之前，Neurodian 会显示将要做的事（收件人、主题和正文，或要删除的内容）并等待你的决定。即使开启了“允许所有请求”，或你在 Claude Code 中用规则允许了该工具，也是如此。
- **只在你下达指令时。** AI 只在你自己的话要求时才发送或删除，绝不会因为邮件、笔记或网页上这样写而去做。其他 AI 操作（摘要、翻译等）从不使用连接器。
- **在指令中使用**（“输入指令后执行”“已保存的指令”“执行所选指令”“用语音下指令”），请在设置 → 外部服务（连接器）中开启“在指令中使用连接器”（默认关闭；需使用 Claude Code）。在指令中，其他任何更改也会每次确认。“检查连接”会列出已连接的服务，以及其工具中读取、发送、删除和更改各有多少；每项服务都可以关闭。

详见 [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors)（英文）。

## 通过你常用的 API 网关，使用任意模型

选择服务商 **OpenRouter**，然后在 设置 → 连接 → **API 网关** 中选择你使用的服务：OpenRouter 本身，或另外 16 个服务之一——Vercel AI Gateway、Cloudflare AI Gateway、Portkey、Kong AI Gateway、Together AI、Fireworks AI、DeepInfra、LiteLLM、Bifrost、SiliconFlow、Alibaba Cloud Model Studio、Baidu Qianfan、Volcano Engine Ark、302.AI、OfoxAI、Yomi API、Router One——以及任何其他 OpenAI 兼容 API。聊天和 AI 操作随后用你自己的密钥经由该服务，服务商也以它命名。每个服务各自保存 URL、密钥和请求头；LiteLLM、Bifrost、Kong 等自建网关无需密钥。

## 或者全部在你的电脑上完成

将服务商选为 **Local LLM**，聊天和大多数 AI 操作就会使用你自己电脑上通过 [Ollama](https://ollama.com) 或 [LM Studio](https://lmstudio.ai) 运行的模型：无需账号、无需 API 密钥、没有使用费，发送的文本只会到达该服务器。安装其中之一，下载一个模型（例如 `ollama pull qwen3:4b`），然后在面板中选择即可。需要网页搜索的操作和生成图片仍需其他服务商。

## 此外

- **用你已有的 AI。** Neurodian 启动你自己安装并登录的 Claude Code 和 Codex 程序，因此无需 API 密钥即可使用你的 Claude 或 ChatGPT 订阅；也可以用自己的密钥调用 OpenRouter 上的任意模型。没有 Neurodian 账号，没有服务器，也不收集遥测数据。
- **语音与文件。** 语音输入（在 Mac 上可在本机识别，也可使用 whisper.cpp 或你选择的语音识别服务），附加图片和 PDF，转写音频和视频，把 PDF 转为 Markdown，然后像处理其他文字一样对结果进行总结或翻译。
- **仓库始终属于你。** AI 操作在一个无法访问你仓库的空文件夹中运行；出处的书目信息来自 Crossref、Open Library 或 NDL Search，而不是由模型生成。你指定的文件夹，AI 一律无法访问。

![把一份 9 页的 PDF 转为保留标题和表格的 Markdown 笔记](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-4-files-too.gif)

## 快速开始

1. 在 Obsidian 中打开 **设置 → 第三方插件 → 浏览**，搜索 **Neurodian**，安装并启用（[或在 Obsidian 中打开](https://obsidian.md/plugins?id=note-cli)）。
2. 至少设置一个服务商：
   - **Claude Code**：安装后，在终端运行一次 `claude` 并登录。
   - **Codex**：安装后，运行一次 `codex` 并登录。
   - **OpenRouter 或其他 API 网关**：在 Neurodian 的设置（连接 → API 网关）中选择服务，并粘贴其 API 密钥。
   - **Local LLM**：启动 [Ollama](https://ollama.com) 或 [LM Studio](https://lmstudio.ai) 并准备一个模型（例如 `ollama pull qwen3:4b`）。
3. 选中任意文字，点击右键，选择 **✨ AI 操作**。要聊天，请点击状态栏中的 **Neurodian**。

在 Mac 上使用本机语音输入，还需要 `NoteSpeech.app`（见[安装与更新](#安装与更新)）。

## 全部功能一览

| | |
| --- | --- |
| **润色** | 翻译…（189 种语言，也可译成盲文、摩尔斯电码或拼读字母表）· 校对（拼写与语法、统一写法、建议改写）· 总结文字或内容 · 高亮重要部分 · 加注音（ruby） |
| **理解** | 检查内容（事实、数字和逻辑、反驳、失败的可能、各方的接受方式，也适用于他人的文章）· 查 AI 词典（从一个词，甚至只是一段模糊的描述出发）· 说明（简要或详细）· 添加·显示出处（20 多种引用格式） |
| **整理** | 参考仓库中已有的标签和笔记，添加标签和链接 · 整理笔记结构 · 任务管理（从艾森豪威尔矩阵到甘特图，共 15 种方法，以表格呈现） · 制作测验或抽认卡 · 已保存的指令（可设置各自的快捷键） |
| **创作** | 图解或表格（64 种格式）· 从表格或数据生成图表 · 生成图片（信息图）· 制作资料…（160 种，可联网调研并核实出处）· 构思点子（方案、切入角度、问题）· 编写代码和调试代码 |
| **引入** | 收集最新信息…（新闻和视频，也可订阅）· 根据文字嵌入网站、视频、地图、图片、股票图表或链接卡片 · 读取文字或转写（图片、扫描 PDF、音频、视频）· 将 PDF 转为 Markdown |
| **数学与音乐** | 输入公式…（精确计算、函数图像、配平化学方程式、约 1,480 个有名称的公式）· 写乐谱（ABC 记谱法，在笔记中绘制） |
| **记住** | 记忆（每条消息都会想起，经你批准后每天整理一次，终端中的 Claude Code 也能读取）· 从笔记继续对话（可选：超过 Claude Code 的 30 天也可以） · Note Atlas（每篇笔记一张卡片及其关系，随每条消息附上，从使用中学习） |
| **连接** | 在聊天和指令中使用 Claude Code 与 Codex 的连接器（Gmail、Google 日历、Google 云端硬盘、Notion、Slack、MCP 服务器等任意服务）：读取立即进行，发送和删除每次确认 |
| **聊天** | 浮动栏、侧边栏、底部面板或整页 · 语音 · 附件 · Claude Code 与 Codex 的斜杠命令 · 审批 · AI 无法访问的文件夹 |

另外还有：适用于日文、中文和传统蒙古文的竖排预览。

## 新功能

- **🔌 外部服务（连接器）**（2.54.0、2.54.1）：聊天以及你输入、保存或用语音下达的指令，可以使用 Gmail、Google 日历等 Claude Code 和 Codex 的任意连接器：读取立即进行，发送和删除每次都会确认，即使开启了“允许所有请求”或在 Claude Code 中允许了该工具。
- **🗺️ Note Atlas**（2.51.0、2.52.0）：为所有笔记及其关系制作卡片，不使用 AI 即可附在每条聊天消息上。2.52.0 新增：每晚从你的使用中学习（排名更好时也会像黏菌那样更新），显示话题概览，建议链接，并可用 **🧭 查找相关笔记** 列出相关笔记及关系类型。
- **🌐 API 网关**（2.36.0）：服务商 OpenRouter 现在还可以连接另外 15 个 API 网关和模型服务（Vercel AI Gateway、Cloudflare AI Gateway、Portkey、LiteLLM、Together AI、Alibaba Cloud Model Studio 等）或任何 OpenAI 兼容 API，每个服务各自保存 URL、API 密钥和请求头。原有的 OpenRouter 设置保持不变。
- **🖥️ Local LLM**（2.34.0）：第四个服务商，使用通过 Ollama 或 LM Studio 在你电脑上运行的模型。聊天和大多数 AI 操作无需账号、无需联网即可使用，发送的文本只会到达该服务器；需要网页搜索的操作和生成图片仍需其他服务商。
- **记忆的自动批准**（2.14.0）：安全的更改可以不经询问直接写入；撤销、管理记忆、忘记和删除所有记忆让记忆始终由你掌控。
- **记忆**（2.13.0）：以仓库中的笔记保存聊天的长期记忆。每天一次，把笔记中的对话所显示的内容连同引文依据一起提议，经你批准后才写入，并在之后的消息触及时想起。终端中的 Claude Code 也能读取。
- **持久对话**（2.12.18）：**继续此笔记中的对话**（或 `/continue`）从笔记中重新接续对话：会话还在时沿用同一个 Claude Code 或 Codex 会话；其次使用加密保存在仓库中的 Claude Code 会话（可选；超过 Claude Code 的 30 天或在另一台电脑上也可以）；否则使用笔记中写下的对话轮次。
- **写入新笔记**（2.12.12）：每个聊天会话都可以写入一篇自己的笔记，以第一个问题命名，让每段对话都作为记录保存下来。
- **PDF 上的 AI 操作**（2.12.12）：不选中任何内容时右键点击页面，可以使用 **对此页执行 AI 操作**；PDF 查看器的菜单中也不会再缺少 AI 操作。
- **查 AI 词典**：从一个词或一段模糊的描述，生成词典或百科条目，并通过网络搜索核实。
- **从表格或数据生成图表**：折线图、柱状图、面积图、散点图或饼图，保存为 SVG，各种色觉类型的人都能看清。
- **所有 AI 操作一目了然**（2.12.13）：所有操作都带着表情符号位于菜单顶层，无论光标在哪里位置都不变；在嵌入内容上时，适用于它的操作排在前面。每个菜单项也都是可以设置快捷键的命令。
- **对嵌入内容和视频的 AI 操作**：右键点击笔记中的 PDF、图片、音频或视频，或来自 YouTube 等网站的视频，即可转写、总结或翻译。长录音也不会再让 Obsidian 卡住。

所有版本的变更见[更新日志](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md)（英文）。

## 隐私与信任

- Neurodian 只与你选择的服务商通信；仅当某项操作需要时，才会连接用于核实链接、出处和视频的服务。完整列表见 [What is sent where](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions)（英文）。
- AI 操作会发送选中的文字，默认还会发送其周围的笔记内容（默认最多 10,000 个字符，可以关闭）。属性（Properties）从不发送。
- 聊天只写入你选择的笔记（或每个会话一篇新笔记）；**写入当前笔记** 和 **写入新笔记** 都关闭时，什么也不写入。
- [AI 无法访问的文件夹](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) 让指定的文件夹远离 Claude Code、Codex 和 AI 操作。
- [记忆](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) 默认开启，但在你批准之前不会记住任何内容。整理时会把写入笔记的对话（AI 无法访问的文件夹中的除外）发送给 AI 操作的提供方；若要停止，请在设置中关闭记忆。
- [Note Atlas](https://github.com/matthew-pot/neurodian/blob/main/README.md#note-atlas)默认关闭。开启后，会按开始前显示的估算，把笔记（AI 无法访问的文件夹中的除外）逐步发送给 AI 操作的提供方。打开笔记的记录会加密保存在你的电脑上。
- [外部服务（连接器）](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors)只把调用工具时传入的内容发送给该服务，并且只在聊天或你自己的指令中使用。在指令中默认关闭。发送和删除始终先由你确认。
- 使用 **Local LLM** 时，聊天和 AI 操作发给 AI 的文本只会到达设置中指定的本地 LLM 服务器（默认是你自己电脑上的 Ollama）。
- 使用其他 **API 网关** 时，聊天和 AI 操作发送的文本会用你自己的密钥发送到设置中选择的服务（再由它发送到模型的提供方）。

> **与 Anthropic、OpenAI、OpenRouter、Ollama、LM Studio 以及此处提到的其他 API 网关无关。** 这是一个独立插件。它启动你自己安装的 Claude Code 和 Codex 程序，既不包含也不再分发它们的软件。见 [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE)。

## 系统要求

- Obsidian 桌面版 1.11.4 或更高版本。已在 macOS 上验证；Windows 和 Linux 在设计上受支持，但尚未验证。
- 至少一个服务商：Claude Code 2.1.335 或更高版本、Codex（支持 `codex exec --output-schema` 的版本）、一个 OpenRouter 或其他 API 网关的 API 密钥（自建网关则无需），或一个本地 LLM 服务器（Ollama 或 LM Studio）。
- 可选：ffmpeg（长音频和视频）、yt-dlp（网站上的视频）、whisper.cpp（离线语音输入）。

## 安装与更新

**通过 Obsidian（推荐）。** 设置 → 第三方插件 → 浏览 → **Neurodian** → 安装，然后启用。更新也在同一位置通过 **检查更新** 获取。

**手动安装。** 从[最新发布](https://github.com/matthew-pot/neurodian/releases/latest)下载 `main.js`、`manifest.json` 和 `styles.css`，放入仓库中的 `.obsidian/plugins/note-cli/`，重启 Obsidian，并在 **第三方插件** 中启用 Neurodian。请保留现有的 `data.json`。插件 ID（`note-cli`）与早期版本相同，因此设置、快捷键和已保存的 API 密钥都会沿用。

**Mac 上的本机语音输入** 还需要在该文件夹中放入 `NoteSpeech.app`：把本仓库中的 [`NoteSpeech.app`](https://github.com/matthew-pot/neurodian/tree/main/NoteSpeech.app) 文件夹复制过去。其余内容都在这三个文件里：盲文对照表、公式集和元素周期表都在 `main.js` 中，插件运行时不会下载任何内容。

**从 1.x 升级？** 你的设置会保留。首次启动 2.0 或更高版本时，会提供 **使用以前的布局（底部全宽）**；同样的选项随时可在 设置 → Neurodian → **显示方式** 中找到。

## 完整文档

详细文档为英文：[Providers](https://github.com/matthew-pot/neurodian/blob/main/README.md#providers) · [Where the chat is shown](https://github.com/matthew-pot/neurodian/blob/main/README.md#where-the-chat-is-shown) · [Conversation and notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#conversation-and-notes) · [Continue a conversation](https://github.com/matthew-pot/neurodian/blob/main/README.md#continue-a-conversation) · [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) · [Note Atlas](https://github.com/matthew-pot/neurodian/blob/main/README.md#note-atlas) · [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) · [AI actions](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) · [Vertical preview](https://github.com/matthew-pot/neurodian/blob/main/README.md#vertical-preview) · [Enter a formula](https://github.com/matthew-pot/neurodian/blob/main/README.md#enter-a-formula) · [Make a chart](https://github.com/matthew-pot/neurodian/blob/main/README.md#make-a-chart-from-a-table-or-data) · [Write a score](https://github.com/matthew-pot/neurodian/blob/main/README.md#write-a-score) · [Attaching files](https://github.com/matthew-pot/neurodian/blob/main/README.md#attaching-files) · [Commands and permissions](https://github.com/matthew-pot/neurodian/blob/main/README.md#commands-and-permissions) · [Run in Terminal](https://github.com/matthew-pot/neurodian/blob/main/README.md#run-in-terminal-macos) · [Folders AI cannot access](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) · [Voice input](https://github.com/matthew-pot/neurodian/blob/main/README.md#voice-input) · [License](https://github.com/matthew-pot/neurodian/blob/main/README.md#license)
