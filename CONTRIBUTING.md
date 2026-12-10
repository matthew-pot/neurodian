# Contributing to Neurodian

Thanks for your interest in improving Neurodian (formerly Claude Note CLI). Bug reports and suggestions are welcome.

## Reporting a bug

Please [open an issue](https://github.com/matthew-pot/neurodian/issues) and include:

- What you did, what you expected, and what happened instead.
- The plugin version, your Obsidian version and your operating system.
- The provider you used (Claude Code, Codex or OpenRouter) and, for Claude Code or Codex, its version (`claude --version` or `codex --version` in a terminal).
- Whether you use a subscription sign-in or an API key, if the problem is about starting a conversation or signing in.
- The message you sent and the answer or error message you got, if you can share them.

Please don't share notes, command output or file paths that contain private information, and never paste an API key or anything from Claude Code's credential files into an issue.

## Reporting a security issue

If you find a way around the plugin's protections (for example, a way for Claude Code or Codex to skip an approval, have a remembered approval apply to a different request, or read the API keys the plugin stores), please don't describe it in a public issue. Open an issue that only says you have a security report and how to reach you, and the details can be shared privately.

## Suggesting a feature

Open an issue describing the problem you want to solve and how you use the plugin. Suggestions that keep the plugin's approach (every tool use goes through an approval unless you allowed it, and answers written to notes cannot run code in your vault) are the easiest to accept.

## Code

This repository holds the built plugin. `main.js` is not minified, so you can read it, but it is generated, so pull requests that edit `main.js` directly can't be merged as they are. If you want to propose a code change, open an issue describing it; a patch or a pull request is welcome as a reference.

The AI actions and Enter a formula… have tests: `node --test test/*.test.js` (Node 20 or later, nothing to install; GitHub Actions runs them on every push and pull request). Set `CODEMIRROR_PATH` to a `node_modules` folder with `@codemirror/state` and `@codemirror/view` to include the editor tests.

The interface is translated into 14 languages (English is used for all others). Corrections to a translation are welcome as issues: name the language, the text as shown and your suggested text.

## Releases

Releases are made by the maintainer. Publishing a GitHub release attaches `main.js`, `manifest.json` and `styles.css` from the tagged commit. Since 2.31.1 the `main.js` attached is packed: `tools/pack-release.js` compresses `main.js` of the tagged commit with Brotli (about half its size) and adds a few lines that unpack it when Obsidian loads the plugin. It unpacks to the same bytes, and its first lines give the SHA-256 of `main.js` and the command to get it back; `main.js` in the repository stays readable and is what the tests run. Everything the plugin needs is in these files: the braille tables (written by `tools/embed-braille.js`) and the formula collection (written by `tools/build-formulas.js`, which checks every formula with numbers and fetches names from Wikidata) are inside `main.js`, and the plugin downloads nothing at run time. The workflow also creates artifact attestations for them automatically.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
