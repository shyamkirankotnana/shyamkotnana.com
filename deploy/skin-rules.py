#!/usr/bin/env python3
"""Writes the tool-by-tool part of tools/theme/skin.css.

The tools were built in a colourful, tilted arcade look. skin.css turns their colour variables into black,
white and grey. Two things cannot be done with variables alone, so this script reads each tool's own
stylesheet and writes rules for them:

  1. Tilts. Every small rotation (8 degrees or less) is switched off, keeping any move or scale that sits
     in the same transform.
  2. Accent fills. Whatever was filled with the bright pink (main buttons, active chips, selected states)
     becomes a solid block in the opposite tone of the surface it sits on: white on black, black on white.
     To know the surface, every rule that paints a light or a dark background also sets three variables
     (--sk-acc-bg, --sk-acc-fg, --sk-acc-bd) that the accent rules read.
  3. Accent text. Words that were written in a bright colour take the full text colour of the surface they
     sit on (--sk-on, set the same way): black on light, white on dark.

Usage, from the repo root, after a tool has been rebuilt:

    python3 deploy/skin-rules.py tools > /tmp/rules.css

then replace the block between the two "generated" markers in tools/theme/skin.css with the output.
"""
import glob, re, sys

tools = sys.argv[1].rstrip('/')
LIGHT = r'var\(--(cream|paper|mango|lagoon|sky)[a-z0-9-]*\)|#fff\b|#ffffff\b|white\b'
DARK = r'var\(--(ink|night|grape|sky-gradient|sunset-sky)\)|#000\b|#170b26|#2b0f4c'
BAND = r'(^|[\s>+~,])(section|main|body)\b|\.(section|band|hero|story)\b'
BRIGHT = r'var\(--(flamingo|lagoon|mango|sky|sunset)\)'
STATE = r'(\.is-(on|active|selected|current|checked|open|picked)\b|\.(active|selected|current|on)\b|:checked|\[aria-(pressed|selected|checked|current)="?true"?\])'


def rules(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    css = re.sub(r'@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}', '', css)
    for sel, body in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        sel = ' '.join(sel.split())
        if sel.startswith('@') or re.match(r'^(\d+%|from|to)\b', sel):
            continue
        yield sel, body


def prop(body, name):
    m = re.search(r'(?:^|;)\s*' + name + r'\s*:\s*([^;]+)', body)
    return m.group(1).replace('!important', '').strip() if m else None


def scoped(slug, sels):
    return ', '.join(f'html[data-tool="{slug}"] {s.strip()}' for sel in sels for s in sel.split(','))


out = []
for slug in sorted({p[len(tools):].strip('/').split('/')[0] for p in glob.glob(tools + '/*/assets/*.css') + glob.glob(tools + '/*/styles.css')}):
    css = ''.join(open(p).read() for p in sorted(glob.glob(f'{tools}/{slug}/assets/*.css') + glob.glob(f'{tools}/{slug}/styles.css')))
    tilt, light, dark, bands, accent, text, ink_text, cream_text = {}, [], [], [], [], [], [], []
    for sel, body in rules(css):
        # pseudo-elements cannot take part: one of them inside a selector list would switch the whole rule off
        pseudo = bool(re.search(r'::|:(before|after|first-letter|first-line|-webkit-|-moz-)', sel))
        # 1. tilts
        if not pseudo:
            for name in ('transform', 'rotate'):
                val = prop(body, name)
                if not val:
                    continue
                if name == 'rotate':
                    m = re.match(r'^(-?[\d.]+)deg$', val)
                    if m and 0 < abs(float(m.group(1))) <= 8:
                        tilt.setdefault(('rotate', 'none'), []).append(sel)
                    continue
                rots = re.findall(r'rotate\(\s*(-?[\d.]+)deg\s*\)', val)
                if rots and all(0 < abs(float(r)) <= 8 for r in rots):
                    rest = re.sub(r'rotate\(\s*-?[\d.]+deg\s*\)', '', val).strip()
                    tilt.setdefault(('transform', rest or 'none'), []).append(sel)
        # 2. surfaces and accent fills
        bg = prop(body, 'background-color') or prop(body, 'background')
        col = prop(body, 'color')
        first = bg.split(' ')[0] if bg else ''
        is_state = bool(re.search(STATE, sel))
        is_band = bool(re.search(BAND, sel)) and not is_state
        bright_fill = bool(bg) and not pseudo and bool(re.fullmatch(BRIGHT, first))
        is_accent = bright_fill and not is_band and (first == 'var(--flamingo)' or is_state)
        if is_accent:
            accent.append(sel)
        elif bright_fill and is_band:
            bands.append(sel)  # a whole section in a bright colour becomes a black band
        elif bg and not pseudo and re.search(DARK, bg, flags=re.I):
            dark.append(sel)
        elif bg and not pseudo and re.fullmatch(LIGHT, first, flags=re.I):
            light.append(sel)
        # 3. accent text (a rule that paints its own dark or light background gets the matching text directly)
        if col and not is_accent and re.fullmatch(BRIGHT, col):
            own_dark = bool(bg) and bool(re.search(DARK, bg, flags=re.I))
            own_light = bool(bg) and bool(re.fullmatch(LIGHT, first, flags=re.I))
            (cream_text if own_dark else ink_text if own_light else text).append(sel)
        # 4. plain black or white text keeps its place in the order of rules (see below)
        if col and not is_accent and not pseudo:
            if col == 'var(--ink)':
                ink_text.append(sel)
            elif re.fullmatch(r'var\(--(cream|paper)\)|#fff|#ffffff|white', col, flags=re.I):
                cream_text.append(sel)
    out.append(f'/* {slug} */')
    for (name, val), sels in tilt.items():
        out.append(f'{scoped(slug, sels)} {{ {name}: {val} !important; }}')
    ON_LIGHT = '--sk-acc-bg: #0a0a0a; --sk-acc-fg: #f3f2ee; --sk-acc-bd: #0a0a0a; --sk-on: #0a0a0a;'
    ON_DARK = '--sk-acc-bg: #f3f2ee; --sk-acc-fg: #0a0a0a; --sk-acc-bd: #f3f2ee; --sk-on: #f3f2ee;'
    # The surface tells its children which tone they sit on ("> *"), not itself: a pink button that is also a
    # cream "key" must read the tone of the band around it, not its own.
    kids = lambda sels: ', '.join(f'html[data-tool="{slug}"] {x.strip()} > *' for sel in sels for x in sel.split(','))
    if light:
        out.append(f'{kids(light)} {{ {ON_LIGHT} }}')
        out.append(f'{scoped(slug, light)} {{ color: #0a0a0a !important; }}')
    if dark:
        out.append(f'{kids(dark)} {{ {ON_DARK} }}')
    # Light surfaces force black text above. So that a more specific rule of the tool still wins over that
    # (a white label on a black button inside a light card), the tool's own black and white text colours
    # are repeated here with the same weight.
    if ink_text:
        out.append(f'{scoped(slug, ink_text)} {{ color: #0a0a0a !important; }}')
    if cream_text:
        out.append(f'{scoped(slug, cream_text)} {{ color: #f3f2ee !important; }}')
    if bands:
        out.append(f'{kids(bands)} {{ {ON_DARK} }}')
        out.append(f'{scoped(slug, bands)} {{ background: #0a0a0a !important; color: #f3f2ee !important; }}')
    if text:
        out.append(f'{scoped(slug, text)} {{ color: var(--sk-on) !important; }}')
    if accent:
        # [data-tool] is repeated to outweigh every other rule in this file: an accent block always wins.
        strong = f'html[data-tool="{slug}"][data-tool][data-tool][data-tool]'
        blocks = ', '.join(f'{strong} {x.strip()}' for sel in accent for x in sel.split(','))
        out.append(f'{blocks} {{ background: var(--sk-acc-bg) !important; color: var(--sk-acc-fg) !important; border-color: var(--sk-acc-bd) !important; }}')
        inner = ', '.join(f'{strong} {x.strip()} *' for sel in accent for x in sel.split(','))
        out.append(f'{inner} {{ color: inherit !important; }}')
    print(f'{slug}: {sum(len(v) for v in tilt.values())} tilts, {len(light)} light and {len(dark)} dark surfaces, {len(bands)} bands, {len(accent)} accent fills, {len(text)} accent texts', file=sys.stderr)
print('\n'.join(out))
