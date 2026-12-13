<h1 align="center">Neurodian</h1>

<p align="center">
  <a href="https://obsidian.md/plugins?id=note-cli"><img alt="Installer dans Obsidian" src="https://img.shields.io/badge/Obsidian-Install-7C3AED?logo=obsidian&logoColor=white"></a>
  <a href="https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md"><img alt="Version" src="https://img.shields.io/github/manifest-json/v/matthew-pot/neurodian?label=version"></a>
  <img alt="Obsidian pour ordinateur" src="https://img.shields.io/badge/Obsidian-desktop%201.11.4%2B-informational">
  <a href="https://github.com/matthew-pot/neurodian/blob/main/LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

<p align="center"><a href="https://github.com/matthew-pot/neurodian/blob/main/README.md">English</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ja.md">日本語</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.de.md">Deutsch</a> · Français · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.es-419.md">Español (Latinoamérica)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.pt-BR.md">Português (Brasil)</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.ko.md">한국어</a> · <a href="https://github.com/matthew-pot/neurodian/blob/main/README.zh-CN.md">简体中文</a></p>

![Une simple note sur le thé retravaillée par « Confier l’amélioration de la note à l’IA » : titres, tableau, graphique, texte en couleur et image avec sa source](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-one-note.gif)

## Des dizaines d’actions IA prêtes à l’emploi, à un clic droit

Sélectionnez du texte, faites un clic droit et choisissez une ✨ action IA, chacune conçue pour sa tâche : traduire (189 langues), corriger, résumer, expliquer, chercher dans le dictionnaire IA, ajouter des sources vérifiées, ajouter des tags et des liens, structurer la note, créer un diagramme, un tableau, un graphique ou du code, ou rédiger un document parmi 160 types. Les résultats sont vérifiés avant d’être écrits (les liens répondent, les sources existent, les diagrammes se dessinent) et vont directement dans la note, là où se trouve le texte ; une seule annulation rétablit tout.

Les actions n’ont pas besoin du chat : utilisez-les seules, ou à côté du chat que vous utilisez déjà.

Pour un dossier entier, faites un clic droit dessus dans l’explorateur de fichiers : renommer les notes, ajouter des tags et des liens tirés de votre coffre, ou ranger les notes dans des sous-dossiers. Vous vérifiez les propositions avant que rien ne soit écrit, et une seule annulation défait toute l’opération.

![Un dossier en désordre : titres refaits, tags et liens ajoutés, rangement en sous-dossiers, chaque étape vérifiée avant d’être écrite](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-whole-folder.gif)

Ou dites ce que vous voulez avec vos propres mots : **Exécuter avec une instruction…** écrit le résultat sous le texte.

![Une liste d’étapes transformée en tableau avec des horaires suggérés par « Exécuter avec une instruction »](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-2-run-with-instruction.gif)

## Vos conversations restent dans vos notes

Chaque question et chaque réponse s’écrivent dans une note au fil du chat : dans la note de votre choix, ou chaque fil de discussion dans une nouvelle note à lui, en Markdown simple, avec la date, l’heure et le modèle qui a répondu. Au fil des semaines, vos conversations deviennent un journal que vous pouvez rechercher, lier et modifier, et non un historique oublié dans un panneau. Un clic coupe l’écriture quand vous voulez seulement poser une question.

![Une question posée dans le chat et la réponse écrite dans la note, prête à être modifiée](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-1-chat-to-note.gif)

*Dans les deux premiers enregistrements et celui du PDF (version 2.31), l’attente de l’IA est coupée et la durée réelle est affichée à l’écran ; les résultats changent d’une fois à l’autre. Les deux autres ont été faits avec la version 1.x, où le chat était un panneau en bas de la fenêtre, et une partie de l’attente y est accélérée ; depuis la 2.0, le chat est par défaut une barre de saisie flottante, et certains éléments de menu ont changé de nom. L’interface y est en anglais.*

## Une mémoire qui grandit avec vos conversations

Avec **Mémoire** (Paramètres → Neurodian → Mémoire ; activée par défaut), le chat retient ce qui compte, comme le fait un cerveau : la conversation est écrite au moment où elle a lieu, une consolidation discrète choisit ce qui mérite d’être gardé, et un souvenir revient quand un message ultérieur le touche.

1. **Se souvenir.** Chaque message du chat reçoit les notes de mémoire que ses mots concernent et, au début d’une conversation, l’index, marqués comme des données et non comme des instructions. Un souvenir s’affaiblit s’il reste des mois sans servir et se renforce chaque fois qu’il est rappelé.
2. **Consolider.** Une fois par jour après l’heure choisie (ou avec **Consolider la mémoire maintenant**), le fournisseur des actions IA lit, sans outils ni accès au coffre, les conversations écrites dans des notes depuis la dernière fois et propose de nouveaux souvenirs, des mises à jour et des souvenirs à archiver. Les notes des dossiers interdits à l’IA et les notes venant du web ne sont jamais lues.
3. **Examiner.** Rien n’est écrit avant votre accord. **Examiner les propositions de mémoire** montre chaque proposition à modifier, avec les citations des conversations sur lesquelles elle repose.

Une proposition n’est gardée que si chacune de ses citations figure mot pour mot dans la conversation qu’elle nomme. Ce qui ressemble à un secret est écarté ; ce qui changerait le fonctionnement de l’IA ou se lit comme une instruction est signalé et laissé décoché. C’est le plugin, et non l’IA, qui écrit les notes, et seulement dans le dossier de la mémoire (`Memory`). Les versions précédentes vont dans l’archive et chaque changement dans le journal ; les notes de mémoire sont des notes ordinaires que vous pouvez lire, modifier ou supprimer. Avec **Ajouter à CLAUDE.md**, Claude Code dans le terminal connaît aussi la mémoire. Si vous le souhaitez, les changements sûrs s’appliquent automatiquement (**Appliquer automatiquement les changements sûrs**, désactivé par défaut ; ou **Appliquer la sélection, puis les changements sûrs automatiquement** dans la fenêtre d’examen) : seulement ce qui passe toutes les vérifications, avec une confiance élevée, sans signalement et avec des citations de vos propres messages. **Annuler le dernier changement de la mémoire**, **Gérer les souvenirs** (épingler ou oublier), **Oublier ce souvenir** et **Supprimer tous les souvenirs** (vers la corbeille, après confirmation) gardent la mémoire entre vos mains. Plus de détails dans [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) (en anglais).

## Un atlas de vos notes qui apprend de l’usage

L’**Atlas des notes** (Réglages → Neurodian → Atlas des notes ; désactivé par défaut, avec une estimation du coût avant de commencer) est une carte du coffre pour le chat. Peu à peu, l’IA lit chaque note une fois et écrit une fiche : résumé, genre, noms, dates et points principaux, chacun avec les mots exacts de la note. Elle juge ensuite comment les notes proches se relient (même sujet, contradiction, développement, exemple, mise à jour, prérequis), toujours avec une citation vérifiée mot pour mot. Chaque message du chat reçoit, sans IA et en quelques millisecondes, les fiches qui le concernent, pour que l’IA sache quelles notes ouvrir.

- **Il apprend de l’usage** (2.52.0). Les notes ouvertes l’une après l’autre et les fiches qu’une réponse nomme sont enregistrées, chiffrées, sur votre ordinateur seulement. Chaque nuit, sans IA, les relations utilisées se renforcent et les autres s’estompent : directement ou comme un myxomycète (Physarum), qui renforce aussi les notes entre deux sujets ; chaque semaine, votre propre enregistrement montre laquelle classe le mieux. Avec **Un sujet éloigné**, une fiche vient d’un autre sujet.
- **Vue d’ensemble** montre les sujets du coffre, les notes qui les relient et les notes sans relation ; **Examiner les liens suggérés** propose des liens entre des notes souvent utilisées ensemble et n’écrit que ceux que vous approuvez.
- **🧭 Trouver des notes liées** (action IA) liste les notes liées à la sélection, avec le genre de relation et une citation.

Plus d’informations dans [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) (en anglais).

## Vos mails et votre agenda, avec vos propres mots

**Connecteurs** (2.54) : Neurodian fonctionne avec tous les connecteurs que vous avez configurés dans Claude Code ou Codex, pas avec une liste figée : les connecteurs de votre compte claude.ai et les apps de ChatGPT (Gmail, Google Agenda, Google Drive, Notion, Slack, GitHub et bien d’autres), les serveurs MCP et les plugins, y compris ceux que vous ajoutez vous-même. Demandez dans le chat, ou dans une instruction tapée, enregistrée ou dictée, « liste les réunions d’aujourd’hui sous ce titre » ou « réponds au mail de Sato avec le résumé ci-dessus », et l’IA lit vos mails et votre agenda et s’en charge.

- **La lecture est immédiate ; l’envoi et la suppression ne se font jamais sans vous.** Avant d’envoyer, de répondre à ou de transférer un mail, de répondre à une invitation, de partager un fichier ou de supprimer quoi que ce soit, Neurodian montre ce qui sera fait (destinataires, objet et texte, ou ce qui est supprimé) et attend votre décision, même avec **Autoriser toutes les demandes** activé ou une règle à vous dans Claude Code qui autorise l’outil.
- **Uniquement sur votre instruction.** L’IA n’envoie ou ne supprime que lorsque vos propres mots le demandent, jamais parce qu’un mail, une note ou une page le dit. Les autres actions IA (Résumer, Traduire, etc.) n’utilisent jamais de connecteurs.
- **Dans les instructions** (**Exécuter avec une instruction…**, **Instructions enregistrées**, **Exécuter l’instruction sélectionnée**, **Donner une consigne à la voix**), activez **Utiliser les connecteurs dans les instructions** dans Réglages → Connecteurs (désactivé par défaut ; avec Claude Code). Toute autre modification y est aussi confirmée. **Vérifier les connexions** liste les services connectés et combien de leurs outils lisent, envoient, suppriment ou modifient ; chacun peut être désactivé.

Plus d’informations dans [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) (en anglais).

## N’importe quel modèle, par la passerelle d’API que vous utilisez

Choisissez le fournisseur **OpenRouter**, puis votre service dans Réglages → Connexion → **Passerelle d’API** : OpenRouter lui-même ou l’un de 16 autres, Vercel AI Gateway, Cloudflare AI Gateway, Portkey, Kong AI Gateway, Together AI, Fireworks AI, DeepInfra, LiteLLM, Bifrost, SiliconFlow, Alibaba Cloud Model Studio, Baidu Qianfan, Volcano Engine Ark, 302.AI, OfoxAI, Yomi API et Router One, ou toute autre API compatible OpenAI. Le chat et les actions IA passent alors par lui avec votre propre clé, et le fournisseur prend son nom. Chaque service garde son URL, sa clé et ses en-têtes ; les passerelles que vous hébergez, comme LiteLLM, Bifrost et Kong, n’ont pas besoin de clé.

## Ou tout sur votre ordinateur

Choisissez **Local LLM** comme fournisseur : la conversation et la plupart des actions IA tournent alors sur un modèle de votre propre ordinateur, avec [Ollama](https://ollama.com) ou [LM Studio](https://lmstudio.ai). Ni compte, ni clé API, ni frais d’utilisation, et le texte envoyé ne va qu’à ce serveur. Installez l’un des deux, téléchargez un modèle (par exemple `ollama pull qwen3:4b`) et choisissez-le dans le panneau. Les actions qui cherchent sur le web et la création d’images demandent toujours un autre fournisseur.

## Et aussi

- **L’IA que vous avez déjà.** Neurodian lance les programmes Claude Code et Codex que vous avez installés et auxquels vous êtes connecté : votre abonnement Claude ou ChatGPT est utilisé sans clé API, ou n’importe quel modèle sur OpenRouter avec votre propre clé. Ni compte Neurodian, ni serveur, ni télémétrie.
- **Voix et fichiers.** Dictez (sur l’appareil sur Mac, avec whisper.cpp ou le service de reconnaissance vocale de votre choix), joignez des images et des PDF, transcrivez de l’audio et de la vidéo, convertissez un PDF en Markdown, puis résumez ou traduisez le résultat comme n’importe quel texte.
- **Votre coffre reste le vôtre.** Les actions IA s’exécutent dans un dossier vide, sans accès à votre coffre, et les références des sources viennent de Crossref, Open Library ou NDL Search, pas du modèle. Les dossiers que vous désignez restent hors de portée de l’IA.

![Un PDF de neuf pages transformé en note Markdown, avec ses titres et ses tableaux](https://raw.githubusercontent.com/matthew-pot/neurodian/main/assets/neurodian-4-files-too.gif)

## Démarrage rapide

1. Dans Obsidian, ouvrez **Paramètres → Plugins communautaires → Parcourir**, cherchez **Neurodian**, puis installez-le et activez-le ([ou ouvrez-le dans Obsidian](https://obsidian.md/plugins?id=note-cli)).
2. Configurez au moins un fournisseur :
   - **Claude Code** : installez-le, lancez `claude` une fois dans un terminal et connectez-vous.
   - **Codex** : installez-le et lancez `codex` une fois pour vous connecter.
   - **OpenRouter ou une autre passerelle d’API** : choisissez le service dans les paramètres de Neurodian (Connexion → Passerelle d’API) et collez sa clé API.
   - **Local LLM** : lancez [Ollama](https://ollama.com) ou [LM Studio](https://lmstudio.ai) avec un modèle (par exemple `ollama pull qwen3:4b`).
3. Sélectionnez un texte, faites un clic droit et choisissez **✨ Actions IA**. Pour discuter, cliquez sur **Neurodian** dans la barre d’état.

Sur Mac, la saisie vocale sur l’appareil demande aussi `NoteSpeech.app` (voir [Installation et mise à jour](#installation-et-mise-à-jour)).

## Toutes les fonctionnalités en un coup d’œil

| | |
| --- | --- |
| **Peaufiner** | Traduire… (189 langues, aussi en braille, en code Morse ou en alphabet d’épellation) · Corriger (orthographe et grammaire, graphie cohérente, proposition de réécriture) · Résumer un texte ou un contenu · Surligner l’essentiel · Ajouter des lectures (ruby) |
| **Comprendre** | Vérifier le contenu (faits, chiffres et logique, contre-arguments, risques d’échec, réception par chaque partie), y compris les textes d’autrui · Chercher dans le dictionnaire IA (à partir d’un mot ou d’une simple description vague) · Expliquer, brièvement ou en détail · Ajouter ou afficher des sources, dans plus de 20 styles de citation |
| **Organiser** | Ajouter des tags et des liens tirés de votre coffre · Structurer la note · Gérer les tâches (14 méthodes, de la matrice d’Eisenhower au diagramme de Gantt, en tableaux) · Créer un quiz ou des cartes mémoire · Instructions enregistrées, chacune avec son raccourci |
| **Créer** | Diagramme ou tableau (64 formats) · Créer un graphique à partir d’un tableau ou de données · Créer une image (infographie) · Créer un document… (160 types, avec recherche web et sources vérifiées) · Trouver des idées (propositions, autres angles, questions) · Écrire du code et Déboguer le code |
| **Faire entrer** | Rassembler les dernières informations… (actualités et vidéos, avec abonnement possible) · Intégrer un site web, une vidéo, une carte, une image, un graphique boursier ou une carte de lien à partir de mots · Lire le texte ou transcrire (images, PDF numérisés, audio, vidéo) · Convertir un PDF en Markdown |
| **Maths et musique** | Saisir une formule… (calcul exact, graphes, équilibrage d’équations chimiques, environ 1 480 formules nommées) · Écrire une partition (notation ABC, dessinée dans la note) |
| **Retenir** | Mémoire (rappelée à chaque message, consolidée une fois par jour avec votre accord, lisible aussi par Claude Code dans le terminal) · Continuer une conversation depuis sa note (en option, même au-delà des 30 jours de Claude Code) · Atlas des notes (une fiche par note et leurs relations, jointes à chaque message, apprend de l’usage) |
| **Connecter** | Connecteurs de Claude Code et Codex (Gmail, Google Agenda, Google Drive, Notion, Slack, serveurs MCP et tout autre), depuis le chat et vos instructions : lecture immédiate, envoi et suppression confirmés à chaque fois |
| **Chat** | Barre flottante, barre latérale, volet du bas ou pleine page · voix · pièces jointes · commandes slash de Claude Code et de Codex · autorisations · Dossiers interdits à l’IA |

Aussi : un aperçu vertical pour l’écriture japonaise, chinoise et mongole.

## Nouveautés

- **🔌 Connecteurs** (2.54.0, 2.54.1) : le chat et vos instructions (tapées, enregistrées ou dictées) peuvent utiliser Gmail, Google Agenda et tout autre connecteur de Claude Code et Codex : la lecture est immédiate, et l’envoi et la suppression sont confirmés à chaque fois, même avec « Autoriser toutes les demandes » ou une règle de Claude Code qui autorise l’outil.
- **🗺️ Atlas des notes** (2.51.0, 2.52.0) : des fiches de toutes les notes et de leurs relations, jointes à chaque message du chat sans IA. Nouveau en 2.52.0 : il apprend chaque nuit de votre usage (aussi comme un myxomycète quand cela classe mieux), montre une vue d’ensemble des sujets, propose des liens, et **🧭 Trouver des notes liées** liste les notes liées avec le genre de relation.
- **🌐 Passerelles d’API** (2.36.0) : le fournisseur OpenRouter se connecte désormais aussi à 15 autres passerelles d’API et hébergeurs de modèles (Vercel AI Gateway, Cloudflare AI Gateway, Portkey, LiteLLM, Together AI, Alibaba Cloud Model Studio et d’autres) ou à toute API compatible OpenAI, chacun avec son URL, sa clé API et ses en-têtes. Vos réglages OpenRouter restent tels quels.
- **🖥️ Local LLM** (2.34.0) : un quatrième fournisseur, pour un modèle qui tourne sur votre ordinateur avec Ollama ou LM Studio. La conversation et la plupart des actions IA fonctionnent alors sans compte ni connexion internet, et le texte envoyé ne va qu’à ce serveur ; les actions qui cherchent sur le web et la création d’images demandent toujours un autre fournisseur.
- **Approbation automatique de la mémoire** (2.14.0) : les changements sûrs peuvent être écrits sans demander ; Annuler, Gérer les souvenirs, Oublier et Supprimer tous les souvenirs gardent la mémoire entre vos mains.
- **Mémoire** (2.13.0) : une mémoire à long terme pour le chat, conservée sous forme de notes dans le coffre. Une fois par jour, ce que les conversations de vos notes ont montré est proposé avec des citations pour preuve, écrit seulement après votre accord, et rappelé quand un message ultérieur le touche. Claude Code dans le terminal peut aussi la lire.
- **Conversations durables** (2.12.18) : **Continuer la conversation de cette note** (ou `/continue`) reprend une conversation depuis sa note : avec la même session Claude Code ou Codex tant qu’elle existe, avec une session Claude Code conservée chiffrée dans le coffre (en option ; même au-delà des 30 jours de Claude Code et sur un autre ordinateur), ou sinon avec les échanges écrits dans la note.
- **Écrire dans une nouvelle note** (2.12.12) : chaque fil de discussion peut aller dans sa propre note, nommée d’après sa première question, pour que chaque conversation soit gardée comme un journal.
- **Actions IA dans les PDF** (2.12.12) : un clic droit sur une page sans sélection propose **Action IA sur cette page**, et les actions ne manquent plus dans le menu de la visionneuse PDF.
- **Chercher dans le dictionnaire IA** : une entrée de dictionnaire ou d’encyclopédie à partir d’un mot ou d’une description vague, vérifiée par une recherche web.
- **Créer un graphique à partir d’un tableau ou de données** : courbes, barres, aires, nuage de points ou camembert, enregistré en SVG et lisible pour toutes les formes de vision des couleurs.
- **Toutes les actions IA en un coup d’œil** (2.12.13) : toutes les actions sont au premier niveau du menu, chacune avec un emoji, à la même place où que soit le curseur ; sur un élément intégré, celles qui s’y appliquent viennent en premier. Chaque élément est aussi une commande à laquelle vous pouvez attribuer un raccourci.
- **Actions IA sur les éléments intégrés et les vidéos** : faites un clic droit sur un PDF, une image, un audio ou une vidéo dans une note, ou sur une vidéo de YouTube et d’autres sites, pour la transcrire, la résumer ou la traduire. Les longs enregistrements ne bloquent plus Obsidian.

Toutes les versions figurent dans le [journal des modifications](https://github.com/matthew-pot/neurodian/blob/main/CHANGELOG.md) (en anglais).

## Confidentialité et confiance

- Neurodian communique avec le fournisseur de votre choix et, seulement quand une action en a besoin, avec des services qui vérifient les liens, les sources et les vidéos. La liste complète se trouve sous [What is sent where](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) (en anglais).
- Les actions IA envoient le texte sélectionné et, par défaut, la note autour (10 000 caractères par défaut ; désactivable). Les propriétés ne sont jamais envoyées.
- Le chat n’écrit que dans la note que vous choisissez (ou dans une nouvelle note par fil), et rien du tout quand **Écrire dans la note actuelle** et **Écrire dans une nouvelle note** sont tous deux désactivés.
- Les [Dossiers interdits à l’IA](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) tiennent les dossiers choisis à l’écart de Claude Code, de Codex et des actions IA.
- La [Mémoire](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) est activée par défaut, et rien n’est retenu avant votre accord. La consolidation envoie les conversations écrites dans des notes (pas celles des dossiers interdits à l’IA) au fournisseur des actions IA ; désactivez la Mémoire dans les paramètres pour l’arrêter.
- L’[Atlas des notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) est désactivé par défaut. Activé, il envoie les notes (pas celles des dossiers sans accès IA) peu à peu au fournisseur des actions IA, comme l’indique l’estimation affichée avant. L’enregistrement des notes ouvertes reste chiffré sur votre ordinateur.
- Les [connecteurs](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) n’envoient au service que ce avec quoi un outil est appelé, et seulement depuis le chat ou vos propres instructions. Dans les instructions, ils sont désactivés par défaut. L’envoi et la suppression sont toujours d’abord confirmés par vous.
- Avec **Local LLM**, le texte que la conversation et les actions IA envoient à l’IA ne va qu’au serveur LLM local réglé dans les paramètres (par défaut Ollama sur votre propre ordinateur).
- Avec une autre **passerelle d’API**, le texte qu’envoient le chat et les actions IA va, avec votre propre clé, au service choisi dans les réglages (et de là au fournisseur du modèle).

> **Sans lien avec Anthropic, OpenAI, OpenRouter, Ollama, LM Studio ni les autres passerelles d’API citées ici.** Ce plugin est indépendant. Il lance les programmes Claude Code et Codex que vous installez vous-même, sans inclure ni redistribuer leur logiciel. Voir [NOTICE](https://github.com/matthew-pot/neurodian/blob/main/NOTICE).

## Configuration requise

- Obsidian pour ordinateur 1.11.4 ou ultérieur. Vérifié sous macOS ; Windows et Linux sont prévus mais pas encore vérifiés.
- Au moins un fournisseur : Claude Code 2.1.335 ou ultérieur, Codex (une version avec `codex exec --output-schema`), une clé API pour OpenRouter ou une autre passerelle d’API (aucune pour une passerelle que vous hébergez) ou un serveur LLM local (Ollama ou LM Studio).
- Facultatif : ffmpeg (audio et vidéo longs), yt-dlp (vidéos de sites web), whisper.cpp (saisie vocale hors ligne).

## Installation et mise à jour

**Depuis Obsidian (recommandé).** Paramètres → Plugins communautaires → Parcourir → **Neurodian** → Installer, puis Activer. Les mises à jour arrivent au même endroit, par la recherche de mises à jour.

**À la main.** Téléchargez `main.js`, `manifest.json` et `styles.css` depuis la [dernière version](https://github.com/matthew-pot/neurodian/releases/latest) dans `.obsidian/plugins/note-cli/` de votre coffre, redémarrez Obsidian et activez Neurodian dans **Plugins communautaires**. Gardez votre `data.json` existant. L’identifiant du plugin (`note-cli`) est le même que dans les versions précédentes : réglages, raccourcis et clés API enregistrées sont conservés.

**La saisie vocale sur l’appareil (Mac)** demande aussi `NoteSpeech.app` dans ce dossier : copiez-y le dossier [`NoteSpeech.app`](https://github.com/matthew-pot/neurodian/tree/main/NoteSpeech.app) de ce dépôt. Tout le reste tient dans les trois fichiers : les tables braille, le recueil de formules et le tableau périodique sont dans `main.js`, et le plugin ne télécharge rien quand il s’exécute.

**Vous venez de la 1.x ?** Vos réglages sont conservés. Le premier démarrage de la 2.0 ou d’une version ultérieure propose **Revenir à l’ancienne disposition (pleine largeur en bas)** ; le même choix se trouve à tout moment dans Paramètres → Neurodian → **Affichage**.

## Documentation complète

La documentation détaillée est en anglais : [Providers](https://github.com/matthew-pot/neurodian/blob/main/README.md#providers) · [Where the chat is shown](https://github.com/matthew-pot/neurodian/blob/main/README.md#where-the-chat-is-shown) · [Conversation and notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#conversation-and-notes) · [Continue a conversation](https://github.com/matthew-pot/neurodian/blob/main/README.md#continue-a-conversation) · [Memory](https://github.com/matthew-pot/neurodian/blob/main/README.md#memory) · [Atlas of notes](https://github.com/matthew-pot/neurodian/blob/main/README.md#atlas-of-notes) · [Connectors](https://github.com/matthew-pot/neurodian/blob/main/README.md#connectors) · [AI actions](https://github.com/matthew-pot/neurodian/blob/main/README.md#ai-actions) · [Vertical preview](https://github.com/matthew-pot/neurodian/blob/main/README.md#vertical-preview) · [Enter a formula](https://github.com/matthew-pot/neurodian/blob/main/README.md#enter-a-formula) · [Make a chart](https://github.com/matthew-pot/neurodian/blob/main/README.md#make-a-chart-from-a-table-or-data) · [Write a score](https://github.com/matthew-pot/neurodian/blob/main/README.md#write-a-score) · [Attaching files](https://github.com/matthew-pot/neurodian/blob/main/README.md#attaching-files) · [Commands and permissions](https://github.com/matthew-pot/neurodian/blob/main/README.md#commands-and-permissions) · [Run in Terminal](https://github.com/matthew-pot/neurodian/blob/main/README.md#run-in-terminal-macos) · [Folders AI cannot access](https://github.com/matthew-pot/neurodian/blob/main/README.md#folders-ai-cannot-access) · [Voice input](https://github.com/matthew-pot/neurodian/blob/main/README.md#voice-input) · [License](https://github.com/matthew-pot/neurodian/blob/main/README.md#license)
