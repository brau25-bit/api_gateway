import { Request, Response, NextFunction } from "express";

type LogLevel = 'info' | 'warn' | 'error';

interface RequestLog {
    timestamp: string;
    level: LogLevel;
    method: string;
    endpoint: string;
    statusCode: number;
    latencyMs: number;
    ip: string | undefined;
    forwardedFor: string | undefined;
    origin: string | undefined;
    userAgent: string | undefined;
    aborted: boolean;
}

function levelFor(statusCode: number, aborted: boolean): LogLevel {
    if (statusCode >= 500) return 'error';
    if (statusCode >= 400 || aborted) return 'warn';
    return 'info';
}

function write(entry: RequestLog) {
    const line = JSON.stringify(entry);
    if (entry.level === 'error') console.error(line);
    else console.log(line);
}

/**
 * Registra cada solicitud HTTP como una línea JSON:
 * origen (ip, x-forwarded-for, Origin, User-Agent), endpoint, status code y latencia.
 * Debe montarse antes de los routers para medir la latencia completa (incluido el proxy).
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
    const start = process.hrtime.bigint();
    // Se captura aquí porque los routers montados modifican req.url
    const endpoint = req.originalUrl;
    let logged = false;

    const log = (aborted: boolean) => {
        if (logged) return;
        logged = true;

        const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
        const forwarded = req.headers['x-forwarded-for'];

        write({
            timestamp: new Date().toISOString(),
            level: levelFor(res.statusCode, aborted),
            method: req.method,
            endpoint,
            statusCode: res.statusCode,
            latencyMs: Math.round(latencyMs * 100) / 100,
            ip: req.ip ?? req.socket.remoteAddress,
            forwardedFor: Array.isArray(forwarded) ? forwarded.join(', ') : forwarded,
            origin: req.headers.origin,
            userAgent: req.headers['user-agent'],
            aborted
        });
    };

    // 'finish': la respuesta se envió completa
    res.on('finish', () => log(false));
    // 'close' sin 'finish': el cliente cortó la conexión antes de terminar
    res.on('close', () => log(!res.writableFinished));

    next();
}
