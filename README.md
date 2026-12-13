# Sumi: a post-quantum voting system for Zcash

This site explains Sumi, a post-quantum, censorship-resistant voting system for Zcash coin holders, one screen at a time.

## How the site is built

The site has three sections: the vote today, the new vote, and where it stands. Each section holds concepts (the roles, the ballot, encryption, casting, the board, and others). Each concept is a short sequence of screens with a living figure. A concept also opens deeper views: first the exact functions, formats and messages, then the technical details.

- The forward control (or the right arrow, the space bar, or a swipe) goes on. At the end of a deeper view it returns to the story at the next concept.
- The back control (or the left arrow) goes back. The back button of the browser retraces the path.
- The header shows the path of the current screen. The seal opens a menu with every concept and its deeper views.
- A figure plays by itself. A click pauses it, resumes it, or plays it again at the end.
- Each screen has its own address, for example `#/ballot/1` or `#/ballot/format/2`.

The site is plain HTML, CSS and JavaScript. It has no build step and no server code. It loads nothing from other hosts, and it uses only the fonts of the system.

## Files

- `index.html`: the page.
- `sumi.css`: the style.
- `graph.js`: the content as data: the sections, the concepts and their screens, the deeper views and the glossary. Change the text here.
- `diagrams.js`: the figures of the deeper views, drawn as inline SVG.
- `plays.js`: the living figures and their player.
- `app.js`: the screens, the navigation and the definitions in place.
- `.nojekyll`: tells GitHub Pages to serve the files as they are.

## Preview locally

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Publish with GitHub Pages

1. Push this folder to a GitHub repository, at the root or in a `docs/` folder.
2. In the repository, open Settings, then Pages.
3. Under "Build and deployment", select "Deploy from a branch".
4. Select the branch and the folder (`/ (root)` or `/docs`), then save.

The site then appears at `https://<user>.github.io/<repository>/`. All paths are relative, so the site works under that subfolder.
