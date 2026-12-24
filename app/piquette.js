const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const sharp = require('sharp');

const ASSETS = path.join(__dirname, 'assets');
const DEFAULT_NAME = 'Jack';
const MAX_LENGTH = 24;

// Keeps letters, digits and a few signs: the name ends up in a URL, a page and an image.
// Same rule as cleanName() in public/js/piquette.js.
function cleanName(value) {
    const name = String(value || '')
        .replace(/[^\p{L}\p{M}\p{N} .'’&_-]/gu, '')
        .replace(/\s+/g, ' ')
        .replace(/^[ .]+/, '');
    return Array.from(name).slice(0, MAX_LENGTH).join('').trim();
}

function piquettePath(name) {
    return name ? `/piquette/${encodeURIComponent(name)}` : '/piquette';
}

// Slack sends "@Bob", or "<@U123|bob>" when the command escapes users.
// "<@U123>" carries no readable name, so the link stays generic.
function slackName(text) {
    const mention = text.match(/^<@[^|>]+(?:\|([^>]*))?>$/);
    return cleanName(mention ? mention[1] : text);
}

const file = fs.readFileSync(path.join(ASSETS, 'BebasNeue-Regular.ttf'));
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

// One line of text as an SVG path, shrunk to fit the width and hung from its top. Drawing the glyphs
// ourselves gives the same image whatever fonts the server has.
function textPath(text, { x, top, size, width }) {
    const fitted = Math.min(size, (size * width) / font.getAdvanceWidth(text, size));
    // Bebas Neue capitals are 0.7 em high.
    return font.getPath(text, x, top + fitted * 0.7, fitted).toPathData(1);
}

// Share image: the photo and the score are already in piquette-og.jpg, only the name changes.
async function shareImage(name) {
    // Bebas Neue only has latin letters: other names are left out rather than drawn as boxes.
    const readable = Array.from(name.normalize('NFC')).every((char) => font.charToGlyphIndex(char) > 0);
    const line = readable ? `${name.normalize('NFC')} !!!` : 'mon vieux !!!';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" fill="#fff">
        <path d="${textPath("C'est la piquette", { x: 664, top: 355, size: 100, width: 490 })}" />
        <path d="${textPath(line, { x: 664, top: 450, size: 160, width: 490 })}" />
    </svg>`;

    return sharp(path.join(ASSETS, 'piquette-og.jpg'))
        .composite([{ input: Buffer.from(svg) }])
        .jpeg({ quality: 82 })
        .toBuffer();
}

module.exports = { DEFAULT_NAME, MAX_LENGTH, cleanName, piquettePath, slackName, shareImage };
