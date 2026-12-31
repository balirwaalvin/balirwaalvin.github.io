# balirwaalvin.github.io

My portfolio. The home page is a 3D feature phone that you can dial: press `*256#`, then call.

![The home page](assets/og.png)

## What's in it

- **The phone** (`js/phone3d.js`, `js/ussd.js`): modelled in code with three.js. Click its keys or type. It has a USSD menu in English and Luganda, real key tones, and Snake. Without WebGL, a plain keypad does the same job.
- **PDM Tracking System**: eight stages of a loan, with screens from the project.
- **The loan rules** (`js/loan.js`): the workflow from the PDM system, ported so that visitors can try to break it.
- **A qubit** (`js/qubit.js`): a Bloch sphere with six gates and measurement.
- **Offline sync, a project list that filters by tool, and a dot-matrix portrait** (`js/main.js`).

## Run it

There is no build step. Serve the folder and open http://localhost:8000:

```bash
npm start
```

Test the logic (Node 22 or later, nothing to install):

```bash
npm test
```

## Edit it

| To change | Edit |
| --- | --- |
| Text, links and projects | `index.html` (each project is one `<details>`; its `data-tools` feeds the filter) |
| The phone's menus | `js/ussd.js` |
| PDM stages and captions | `shots` in `js/main.js` |
| Colours and layout | the variables at the top of `css/site.css` |

GitHub Pages serves the `main` branch as it is.

## Credits

[three.js](https://threejs.org) (MIT, in `vendor/`). Fonts: Anybody, Instrument Sans and VT323 (SIL Open Font Licence).
