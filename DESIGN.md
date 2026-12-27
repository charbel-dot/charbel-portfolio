# Design

## Idea

The name as a monument, with the room standing in front of it. The hero is one whole field of mint; "Charbel Nasseh"
runs margin to margin across it and a live 3D model of his studio covers the foot of the letters. The room is where the
websites and servers get built, so it is the portfolio's centrepiece: click the monitor (or "Use my terminal") and type
real commands on its glass: the camera takes his seat and the page lays a live terminal onto the screen (no dialog).

The room follows the time in Beirut: the clock shows the real hour, the sun or moon crosses the window, the city lights
come on, and the lamp, neon and string lights take over in the evening.

## The room

A studio in Lebanon: a triple-arched stone window over the city, the mountain and the sea; a cedar-green slatted wall;
oak, brass and terracotta. Every object is a place to go: hover shows its name, a click flies the camera to it and opens a
card beside it (a bottom sheet on phones). The same objects are listed as buttons, so everything works from the keyboard.
The developer types, sips coffee, stretches, and turns to face the visitor; the cat wakes to watch the pointer.
A transparent still of the room shows until the live scene starts, and stays if WebGL is unavailable.
"Pause motion" holds the room still.

## The cursor

One drop that says what a click will do. Loose, it trails the real cursor (which always stays) with a liquid tail. Over a
link or button it snaps round it as a frame; over room objects and contact rows it opens into a label; over the work
screens it is a lens; a press sends a ripple. Ink on light surfaces, mint on dark ones. Give an element `data-cursor="…"`
to label it. The pointer is also a light: it lights the room and the dimmed work screens, and floods the contact rows.
Mouse only; off for touch and reduced motion.

## Sections

What I do: three whole fields side by side (grey, mint, deep green), one per service, joined by a working demo. "Place an
order" sells one bar of soap: the dot carries it to the business system (stock falls, invoice sent) and on to the server
log. It plays once by itself. The detail lives in native disclosure rows under each field.
About: one large statement beside the cedar, edge to edge. Lebanon: the Corniche edge to edge, then live clocks for
Beirut, Riyadh and Dubai. Contact: every row is a link; status sits beside the heading.

## Tokens

| Role | Light | Dark |
| --- | --- | --- |
| Ground `--bg` | `#ffffff` | `#141514` |
| Surface `--surface` | `#f3f3f3` | `#1c1e1d` |
| Ink `--ink` | `#232323` | `#ededed` |
| Muted `--muted` | `#6b6b6b` | `#a3a3a3` |
| Accent `--accent` | `#a1ffcb` | `#a1ffcb` |
| Hero field `--hero-field` | `#a1ffcb` | `#12302a` |
| Hero name `--hero-name` | `#232323` | `#a1ffcb` |
| Text on a hovered control `--on-ink` | `#a1ffcb` | `#141514` |

Mint is used as whole fields only: the hero, the primary button, the "Say hello" band, the rug, the headphones.

## Type

One family, Switzer (400/500/600); IBM Plex Sans Arabic for Arabic. The hero name at 14.1vw (26vw stacked on phones, 13vw / 30vw in Arabic); work titles at 10.6vw.
Steps: small, body, lead, head, display. Section headings run to 5.5rem. No monospace except the working terminal and the server log.

## Rules kept

No eyebrows, gradients, glass, shadows at rest (the terminal dialog is the only shadow), icon cards,
or index numbers. Square image corners; buttons fully round. Equal outer margins everywhere.

## Motion

Signature: the name climbs up from behind the room, and tears in two as the page scrolls away, the way the work titles do.
Switching theme opens a circle from the button; switching language crossfades. Photographs drift slowly while scrolling. Everything respects `prefers-reduced-motion`.
