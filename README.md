# Obsidian-style Graph for Logseq

A smooth, interactive **global and local graph view** for **Logseq DB graphs**, inspired by Obsidian's graph view.

![Global graph with settings panel](screenshots/global-dark.png)

> 🇧🇷 [Leia em português](#português)

## Features

- **Smooth physics**: pages spread out from the center and settle naturally. Drag nodes around and the graph reacts.
- **Neighbor highlighting**: hover a page to light up its connections and fade out the rest.
- **Zoom-based labels**: page names fade in as you zoom, so big graphs stay readable.
- **Global and local modes**: see everything, or only a page and its neighbors (depth 1–5).
- **Docked local graph**: open the local graph next to your note. It follows you as you navigate.
- **Filters**: search by name or `tag:name`, and show or hide tags, journals, orphans, properties and Logseq internal pages.
- **Color groups**: color pages by name or tag (`tag:book`, `tag:project`, …). Tags and journals get their own colors.
- **Tunable forces**: center, repel, link force and link distance, with a "Restore defaults" button.
- **Timeline animation**: watch your graph grow in the order pages were created.
- **Theme aware**: uses your Logseq theme colors (light or dark).
- **Live updates**: the open graph updates as you create and link pages.
- **Replaces the native graph** (optional): "Graph view" and the sidebar "Page graph" open this graph instead.
- **English and Portuguese**: follows your Logseq language.

![Hovering a page highlights its neighbors](screenshots/hover-dark.png)

![Light theme](screenshots/global-light.png)

## Requirements

- Logseq **DB version** (database graphs). File-based (Markdown) graphs are not supported.

## Installation

**From the Marketplace:** in Logseq, open **Plugins → Marketplace**, search for **"Obsidian-style Graph"** and click **Install**.

**Manually:**
1. Download the latest `logseq-obsidian-graph-vX.Y.Z.zip` from [Releases](https://github.com/biel0091/logseq-obsidian-graph/releases) and unzip it.
2. In Logseq, enable **Settings → Advanced → Developer mode**.
3. Open **Plugins → Load unpacked plugin** and select the unzipped folder.

## Usage

Open the graph by any of these:
- the graph icon in the top toolbar
- `g o`: global graph
- `g l`: local graph of the current page, docked next to the note
- the command palette: *Obsidian-style Graph: global / local*
- Logseq's own **Graph view**, if "Open instead of the native graph" is on (default)

| Action | What it does |
|---|---|
| Click a node | Open the page |
| Shift/Ctrl + click | Open the page in the right sidebar |
| Right-click a node | Show its local graph |
| Drag a node | Move it |
| Scroll / drag background | Zoom / pan |
| `F` | Fit the whole graph on screen |
| `R` | Reload data |
| `/` or `Ctrl+F` | Search |
| `Esc` | Close |

All settings (filters, groups, display, forces) are in the ⚙ panel and are saved automatically.

## Support

If this plugin is useful to you, you can buy me a coffee. It keeps the project going ☕

[![Support me on Ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/bielzero091)

A ⭐ on GitHub also helps a lot. Bug reports and ideas are welcome in [Issues](https://github.com/biel0091/logseq-obsidian-graph/issues).

## Credits

- Graph rendering: [force-graph](https://github.com/vasturiano/force-graph) by Vasco Asturiano (MIT)
- Inspired by the graph view of [Obsidian](https://obsidian.md). This project is not affiliated with Obsidian or Logseq.
- See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

[MIT](LICENSE)

---

## Português

Um **grafo global e local** suave e interativo para **grafos DB do Logseq**, inspirado na visualização de grafo do Obsidian.

**Recursos**
- Física suave: as páginas se espalham a partir do centro e se acomodam. Dá pra arrastar os nós.
- Destaque de vizinhos: passe o mouse numa página para destacar as ligações dela.
- Rótulos por zoom: os nomes aparecem conforme você aproxima.
- Modos global e local (profundidade 1–5), com o grafo local encaixado ao lado da nota, acompanhando a navegação.
- Filtros: busca por nome ou `tag:nome`, e mostrar/ocultar tags, diários, órfãs, propriedades e páginas internas.
- Grupos de cor por nome ou tag. Tags e diários têm cores próprias.
- Forças ajustáveis (central, repulsão, ligações, distância).
- Animação de linha do tempo, cores do tema do Logseq, atualização ao vivo.
- Substitui o grafo nativo (opcional).
- Interface em português e inglês, conforme o idioma do Logseq.

**Requisito:** Logseq versão **DB** (grafos de banco de dados).

**Instalação:** no Logseq, **Plugins → Marketplace**, procure **"Obsidian-style Graph"** e clique em **Install**.

**Apoie:** se o plugin te ajuda, você pode me pagar um café em [ko-fi.com/bielzero091](https://ko-fi.com/bielzero091) ☕

**Atalhos:** `g o` grafo global · `g l` grafo local da página atual · clique abre a página · Shift/Ctrl+clique abre na barra lateral · botão direito mostra o grafo local · `F` enquadra · `R` recarrega · `/` busca · `Esc` fecha.
