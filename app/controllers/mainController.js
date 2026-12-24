const Quotes = require('../models/quotes');
const { Sequelize } = require('sequelize');
const piquette = require('../piquette');
const seo = require('../seo');

const mainController = {
    error404(_, res) {
        res.status(404).render('404', { meta: null });
    },

    // Express 5 sends errors thrown in async handlers here.
    error500(error, req, res, _next) {
        console.log(error);
        if (req.path.startsWith('/api/')) {
            return res.status(500).json({ error: 'Server error' });
        }
        res.status(500).render('404', { meta: null, serverError: true });
    },

    logUrl(req, _, next) {
        console.log(req.url);
        next();
    },

    async randomQuote(_, res) {
        try {
            const quote = await Quotes.findOne({
                order: [Sequelize.fn('RAND')],
            });
            res.json(quote);
        } catch (error) {
            console.log(error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    async slackRandomQuote(req, res) {
        const custom = (req.body?.text || '').trim();
        if (custom.length > 0) {
            const quote = await Quotes.findOne({
                where: { id: 29 },
            });
            const perso = quote.content.split('Jack').join(custom);
            const name = piquette.slackName(custom);
            const link = seo.absoluteUrl(piquette.piquettePath(name));
            res.json({
                response_type: 'in_channel',
                text: perso,
                attachments: [
                    {
                        fallback: perso,
                        title: 'Prendre sa revanche au jokari',
                        title_link: link,
                        image_url: seo.absoluteUrl(`${piquette.piquettePath(name || piquette.DEFAULT_NAME)}/image.jpg`),
                        text: `- ${quote.author}, ${quote.film}`,
                    },
                ],
            });
        } else {
            const quote = await Quotes.findOne({
                order: [Sequelize.fn('RAND')],
            });
            res.json({
                response_type: 'in_channel',
                text: quote.content,
                attachments: [
                    {
                        text: `- ${quote.author}, ${quote.film}`,
                    },
                ],
            });
        }
    },

    async quoteAll(_, res) {
        try {
            const quotes = await Quotes.findAll();
            res.json(quotes);
        } catch (error) {
            console.log(error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    async quoteId(req, res) {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Bad request' });
        }
        try {
            const quote = await Quotes.findOne({
                where: { id: id },
            });
            if (!quote) return res.status(404).json({ error: 'Not found' });
            res.json(quote);
        } catch (error) {
            console.log(error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    async persoName(req, res) {
        const name = req.params.name;
        if (!name) {
            return res.status(400).json({ error: 'Bad request' });
        }
        try {
            const quote = await Quotes.findOne({
                where: { id: 29 },
            });
            const perso = quote.content.split('Jack').join(name);
            res.json({ perso });
        } catch (error) {
            console.log(error);
            res.status(500).json({ error: 'Server error' });
        }
    },

    async easterEgg(_, res) {
        res.status(418).json({ error: "I'm a teapot" });
    },
};

module.exports = mainController;
