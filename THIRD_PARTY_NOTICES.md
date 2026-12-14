# Third-party notices

## liblouis

The braille encoding of the Translate… action uses **liblouis 3.40.0**
(https://github.com/liblouis/liblouis, release
https://github.com/liblouis/liblouis/releases/tag/v3.40.0), copyright the
liblouis developers (see the AUTHORS file of liblouis).

liblouis and its braille tables are free software: you can redistribute and
modify them under the terms of the GNU Lesser General Public License, version
2.1 or (at your option) any later version. A copy of the license is in
[licenses/LGPL-2.1.txt](licenses/LGPL-2.1.txt). liblouis is distributed in the
hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

How it is included: the unmodified liblouis source of the release above was
compiled to WebAssembly by
[tools/build-liblouis.sh](tools/build-liblouis.sh), and
[tools/embed-braille.js](tools/embed-braille.js) writes the compiled code and
the braille tables listed below (unmodified, gzipped, base64) into main.js,
between the `<liblouis>` markers. (Neurodian 2.0 and 2.1 downloaded the tables
from this repository the first time braille was used; 2.2 includes them again,
and downloads nothing at run time.) To use another or a modified liblouis, build
it with the first script, run the second, and place main.js in the plugin
folder. main.js uses liblouis only through its exported functions.

Tables included: IPA-unicode-range.uti, Pl-Pl-g1.utb, afr-za-g1.ctb, ar-ar-g1-core.uti, ar-ar-g1.utb, ar-ar-math.uti, ar.tbl, bel.utb, bg.utb, braille-patterns.cti, ca-chardefs.cti, ca-g1.ctb, ca.tbl, countries.cti, cs-chardefs.cti, cs-g1.ctb, cs-translation.cti, cs.tbl, cyrillicLetterDef6Dots.uti, cyrillicTableLatinCompatibility.uti, da-dk-6miscChars.cti, da-dk-g16.ctb, da-dk-octobraille.dis, de-accents.cti, de-chardefs6.cti, de-eurobrl6.dis, de-g0-core.uti, de-g0.utb, devanagari.cti, digits6Dots.uti, digits6DotsPlusDot6.uti, digits8Dots.uti, el.ctb, en-chardefs.cti, en-in-g1.ctb, en-ueb-chardefs.uti, en-ueb-g1.ctb, en-ueb-g2.ctb, en-ueb-math.ctb, en-us-compbrl.uti, en-us-emphasis.uti, en-us-g1.ctb, en-us-g2.ctb, eo-g1.ctb, eo.tbl, es-chardefs.cti, es-g1.ctb, et-6dot.utb, fa-ir-g1.utb, fi.utb, fr-bfu-comp6-puncs-math.uti, fr-bfu-comp6.utb, fr-bfu-comp68.cti, ga-g1.utb, gurumuki.cti, he-IL.utb, hi-in-g1.utb, hi.tbl, hr-chardefs.cti, hr-digits.uti, hr-g1.ctb, hr-g1.tbl, hr-translation.cti, ht-frenchcompatibility.uti, ht-g1.utb, hu-backtranslate-correction.dis, hu-backtranslate-word-corrections.cti, hu-chardefs.cti, hu-exceptionwords.cti, hu-hu-g1.ctb, hu-hu-g1_braille_input.cti, is-chardefs6.cti, is.tbl, it-it-comp6.utb, ka-in-g1.utb, ka.utb, kannada.cti, kmr.tbl, kn.tbl, ko-2006-g2.ctb, ko-2006.cti, ko-chars.cti, ko-g2-rules.cti, ky-g1.utb, latinLetterDef6Dots.uti, latinLowercase.uti, latinUppercaseComp6.uti, lg-ug-g1.utb, litdigits6Dots.uti, litdigits6DotsPlusDot6.uti, loweredDigits6Dots.uti, lt-6dot.utb, malayalam.cti, ml-in-g1.utb, ml.tbl, mn-MN-common.cti, mn-MN-g1.utb, mr-in-g1.utb, mr.tbl, mt.ctb, mt.tbl, nl-NL-g0.utb, nl-chardefs.uti, nl-print.dis, no-no-chardefs6.uti, no-no-cyrillic6dot.uti, no-no-g0.utb, no-no-latinLetterDef6Dots_diacritics.uti, no-no.dis, nso-za-g1.utb, ny-mw.utb, pa.tbl, pl.tbl, pt-pt-g1.utb, pu-in-g1.utb, quotation-marks.uti, ro-g0.utb, ru-litbrl.ctb, ru-math.uti, ru-unicode.dis, rw-rw-g1.utb, sk-g1.ctb, sot-za-g1.ctb, spaces.uti, sr-Cyrl.ctb, sr-common.cti, sr-cyrletters.cti, sr-g1.ctb, sr-latletters.cti, sv-6common.uti, sv-g0.utb, sv-phon.uti, sw-ke-g1.utb, text_nabcc.dis, tr-g1.ctb, tsn-za-g1.ctb, uk.utb, unicode.dis, ur-pk-g1.utb, ve-za-g1.utb, vi-charsdef.uti, vi-lettersdef.uti, vi-puncsdef.uti, vi-vn-g0.utb, xh-za-g1.utb, zu-za-g1.utb.

## Formula collection: Wikidata

The names, aliases and symbol meanings of the formula collection of Enter a
formula… (main.js, between the `<formulas>` markers, written by
[tools/build-formulas.js](tools/build-formulas.js)) come from
[Wikidata](https://www.wikidata.org/), whose structured data is available under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The formulas
themselves are written in this repository and checked with numbers when the
collection is built; each entry keeps its Wikidata item ID.

## Standard atomic weights: IUPAC

The molar masses of Enter a formula… use the abridged standard atomic weights
of the IUPAC Commission on Isotopic Abundances and Atomic Weights (CIAAW),
as published at [ciaaw.org](https://www.ciaaw.org/). Elements without a
standard atomic weight have no molar mass (shown as “—”).

## MathLive

The formula field of Enter a formula… is **MathLive 0.111.4**
(https://github.com/arnog/mathlive, npm package `mathlive@0.111.4`),
copyright (c) 2017 - present Arno Gourdol, licensed under the MIT License: see
[licenses/MathLive-MIT.txt](licenses/MathLive-MIT.txt).

How it is included: [tools/embed-mathlive.js](tools/embed-mathlive.js) writes
the unmodified `mathlive.min.js` of the package into main.js, between the
`<mathlive>` markers, compressed with Brotli and written in base64, with its
SHA-256 (since 2.51.0; unpacking gives the file of the package byte for byte).
A function unpacks it only when the panel first opens, checks its SHA-256,
and runs it only when it is that of the package; this is the only code
main.js runs from a string. The plugin
gives MathLive its Russian strings through `MathfieldElement.strings`; they are
not written into the library. The tool also writes its KaTeX fonts (woff2,
base64) into styles.css, between the `<mathlive-fonts>` markers. MathLive is configured to fetch no fonts and no
sounds (`fontsDirectory` and `soundsDirectory` are null).

MathLive's package contains the KaTeX fonts (KaTeX, https://github.com/KaTeX/KaTeX,
MIT License, copyright Khan Academy and other contributors) and the mhchem parser
by Martin Hensel (https://github.com/mhchem/mhchemParser, Apache License 2.0),
which keep their own licenses.

## abcjs (shapes of music signs)

The shapes of the music signs that Write a score or chords draws (clefs, note
heads, rests, flags, accidentals, dots and the digits of time signatures, 37
outlines) are taken from **abcjs 6.7.3** (https://github.com/paulrosen/abcjs,
npm package `abcjs@6.7.3`), copyright (c) 2009-2026 Paul Rosen and Gregory Dyke,
licensed under the MIT License: see [licenses/abcjs-MIT.txt](licenses/abcjs-MIT.txt).

How they are included: [tools/build-score-glyphs.js](tools/build-score-glyphs.js)
reads the outlines from the package's `src/write/creation/glyphs.js` as data and
writes them into main.js as SVG path strings, between the `<score-glyphs>`
markers. No code of abcjs is included; the layout of the score is Neurodian's own.

## Element names: Wikidata

The element names of the periodic table in Enter a formula… (main.js, between
the `<elements>` markers, written by
[tools/build-elements.js](tools/build-elements.js)) come from
[Wikidata](https://www.wikidata.org/), available under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## date-holidays (holidays of Make a schedule)

The holidays of Make a schedule are computed by **date-holidays-parser 4.0.1**
(https://github.com/commenthol/date-holidays-parser, ISC License, copyright (c)
2015-present commenthol) from the rules of **date-holidays 4.0.1**
(https://github.com/commenthol/date-holidays, `data/holidays.json`, version
2026-12-05). The holiday data is available under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), as it relies
on Wikipedia articles; its attribution is inside the data (`license`), which is
included unmodified. The calculation uses caldate (ISC), astronomia, date-easter,
date-chinese, jalaali-js, date-bengali-revised, @hnw/date-tibetan and deepmerge
(MIT). Their license texts are in
[licenses/date-holidays.txt](licenses/date-holidays.txt).

How they are included: [tools/embed-holidays.js](tools/embed-holidays.js)
bundles the unmodified packages with esbuild (minified; of astronomia, only the
modules the calendars use) and writes the code into main.js between the
`<holidays>` markers, as code that is not run from a string; it writes the
rules, compressed with Brotli and in base64, beside it. The rules are only read
as JSON. Newer rules of the same major version may be downloaded from jsDelivr
or unpkg (every 30 days, or with Update now; never with Do not update
automatically), and are used only when they pass the checks of the plugin.
