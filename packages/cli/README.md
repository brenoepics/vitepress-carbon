# vpcar

vpcar is a CLI tool for initializing and managing VitePress Carbon projects. It simplifies the setup process and
provides useful commands to streamline your development workflow.

[![NPM Version](https://img.shields.io/npm/v/vpcar)](https://npmx.dev/package/vpcar)

## Documentation

Check out the [VitePress Carbon Docs](https://carbon.breno.tech) for detailed information on how to use VitePress
Carbon.

## Usage

Use Node.js 22.18.0 or newer for both `init` and `generate`.

To create a new VitePress Carbon project, run:

```sh
npx vpcar init <project-name>
```

This will prompt you to select various options and set up your project accordingly.

## Generate docs from a public GitHub repository

Choose one provider and set its key in the terminal
environment. Keep the key out of your command history and project files.

| `--provider`       | Environment variable | Default model           |
| ------------------ | -------------------- | ----------------------- |
| `openai` (default) | `OPENAI_API_KEY`     | `gpt-4.1-mini`          |
| `anthropic`        | `ANTHROPIC_API_KEY`  | `claude-sonnet-4-6`     |
| `gemini`           | `GEMINI_API_KEY`     | `gemini-3.1-flash-lite` |

```sh
pnpm dlx vpcar generate https://github.com/brenoepics/vitepress-carbon --provider gemini --out carbon-docs
cd carbon-docs
pnpm install
pnpm docs:dev
```

Use the HTTPS repository URL without a branch, path or query. The CLI accepts
a trailing `.git`. Use `--model` to choose a compatible model ID available to your
account. The default destination is `<repository-name>-docs`. The CLI refuses
existing paths, including empty directories.

The CLI creates a standalone Carbon project with local search, navigation and
three drafts in `docs/` covering the overview, setup and reference. Review all
claims and commands against the source before using them. Run `pnpm docs:build`
to build `docs/.vitepress/dist` and `pnpm docs:preview` to inspect the build.

### Data and limits

The CLI reads public repository data through the GitHub API. The selected
provider receives the repository URL, description, up to 100 root entries,
up to 16 KiB of the README and up to 4 KiB of the first matching root file
in this order.

- `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`
- `pom.xml`, `composer.json`, `Gemfile`, `requirements.txt`

At least one of the README and a supported manifest must contain text.
GitHub rate limits apply. A generation makes one request to the selected
provider, which may charge your account. The CLI sends the API key in the
provider request header and leaves it out of the generated files. It never
clones the repository, executes model output or installs dependencies for you.

## Contributing

If you encounter any issues or have suggestions for improvements, feel free
to [open an issue](https://github.com/brenoepics/vitepress-carbon/issues)
or [submit a pull request](https://github.com/brenoepics/vitepress-carbon/pulls). Your contributions and ⭐ are greatly
appreciated!

## Acknowledgements

Special thanks to the Nuxi devs and other dependencies for their inspiration and base code that helped shape this CLI
tool.
