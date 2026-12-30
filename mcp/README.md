# AppShots MCP server

Ask your AI app to "make my App Store screenshots" and get finished files at the right sizes. Free, open source and no account. It runs on your computer and uploads nothing.

It puts your screenshots in a device frame with a headline and background, for the App Store and Google Play. It's the same renderer as the [AppShots website](https://theproductarchitect.github.io/appshots/).

## Install

You need Node.js 20.15 or later.

**Claude Code**

```bash
claude mcp add appshots -- npx -y @venugopinath/appshots-mcp
```

**Claude Desktop, Cursor and other apps**: add this to the app's MCP settings.

```json
{
  "mcpServers": {
    "appshots": {
      "command": "npx",
      "args": ["-y", "@venugopinath/appshots-mcp"]
    }
  }
}
```

## Try it

> Make App Store screenshots from the images in ~/Desktop/shots. Write a short headline for each and save them in ~/Desktop/store.

You need portrait screenshots of your app to start with. If your AI app can run your project in a simulator, it can take those too.

## Tools

| Tool | What it does |
|---|---|
| `make_screenshots` | Saves PNG files at exact store sizes, and shows the AI app a preview so it can check the result |
| `list_sizes` | Lists the sizes it can make and which ones the stores require |

You can choose the sizes, colours, a background picture, a logo, the text colour, and the position and zoom of the device. It makes the required sizes by default, and never replaces existing files unless asked. It doesn't make app icons.

## Privacy

It reads only the image files it's given and writes only to the folder it's given. It makes no network calls. Your AI app sees the preview, so that image goes wherever your AI app sends its messages.

## Contribute

The code is in [`mcp/`](https://github.com/TheProductArchitect/appshots/tree/main/mcp). See the [contributing guide](https://github.com/TheProductArchitect/appshots/blob/main/CONTRIBUTING.md).

Made by [Venu Gopinath Nukavarapu](https://venugopinath.me). MIT license.
