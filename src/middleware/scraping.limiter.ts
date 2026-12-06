import rateLimit from "express-rate-limit";

// Límites configurables por entorno. Los valores por defecto son los originales.
const envNumber = (name: string, fallback: number): number => {
    const value = Number(process.env[name]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};

// Multiplica los límites por ruta de scraping (cada petición hace scraping en vivo del sitio de origen).
const SCRAPING_MULTIPLIER = envNumber('SCRAPING_RATE_LIMIT_MULTIPLIER', 1);
// Peticiones por IP en 15 min para la biblioteca (incluye cada imagen de un capítulo).
const API_LIMIT = envNumber('API_RATE_LIMIT', 50);

const search = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: (req) => {
        if(req.path === '/manga/search') return 10 * SCRAPING_MULTIPLIER;

        if(req.path === '/manga') return 15 * SCRAPING_MULTIPLIER;

        if(req.path === '/manga/chapter') return 5 * SCRAPING_MULTIPLIER;

        return 10 * SCRAPING_MULTIPLIER;
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ipv6Subnet: 56
});

const api = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: API_LIMIT,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ipv6Subnet: 56
})

export { search, api }
