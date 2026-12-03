import fs from 'node:fs';
import path from 'node:path';
import { env } from '@config/env.config';

export enum LogLevel {
  DEBUG = 10,
  INFO = 20,
  WARN = 30,
  ERROR = 40,
  SILENT = 100,
}

export interface LogEntry {
  readonly timestamp: Date;
  readonly level: LogLevel;
  readonly scope: string;
  readonly message: string;
  readonly meta?: unknown;
}

/**
 * Abstraction: the Logger only knows this contract. Where a line ends up
 * (console, file, memory, a log aggregator ...) is a transport detail.
 */
export interface LogTransport {
  write(entry: LogEntry): void;
}

const SENSITIVE_KEY = /pass(word)?|secret|token|cookie|authorization|otp|value/i;

/** Masks values of sensitive-looking keys so credentials never reach logs or reports. */
export function redact(value: unknown, depth = 0): unknown {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value === null || typeof value !== 'object' || depth > 4) return value;
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      SENSITIVE_KEY.test(key) ? '***' : redact(inner, depth + 1),
    ]),
  );
}

export function formatEntry(entry: LogEntry): string {
  const level = LogLevel[entry.level].padEnd(5);
  const meta = entry.meta === undefined ? '' : ` ${JSON.stringify(redact(entry.meta))}`;
  return `${entry.timestamp.toISOString()} [${level}] [${entry.scope}] ${entry.message}${meta}`;
}

/** Colourised console output (honours the NO_COLOR convention). */
export class ConsoleTransport implements LogTransport {
  private static readonly COLOURS: Record<number, string> = {
    [LogLevel.DEBUG]: '\x1b[90m',
    [LogLevel.INFO]: '\x1b[36m',
    [LogLevel.WARN]: '\x1b[33m',
    [LogLevel.ERROR]: '\x1b[31m',
  };
  private readonly useColour = !process.env.NO_COLOR;

  write(entry: LogEntry): void {
    const line = formatEntry(entry);
    const colour = ConsoleTransport.COLOURS[entry.level];
    const output = this.useColour && colour ? `${colour}${line}\x1b[0m` : line;
    if (entry.level >= LogLevel.ERROR) console.error(output);
    else console.log(output);
  }
}

/** Appends every line to a file; safe to share between parallel workers. */
export class FileTransport implements LogTransport {
  constructor(private readonly filePath: string) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  write(entry: LogEntry): void {
    fs.appendFileSync(this.filePath, `${formatEntry(entry)}\n`, 'utf8');
  }
}

/** Buffers lines in memory so a test's log can be attached to its report entry. */
export class MemoryTransport implements LogTransport {
  private readonly lines: string[] = [];

  write(entry: LogEntry): void {
    this.lines.push(formatEntry(entry));
  }

  dump(): string {
    return this.lines.join('\n');
  }
}

export class Logger {
  constructor(
    private readonly scope: string,
    private readonly minLevel: LogLevel,
    private readonly transports: readonly LogTransport[],
  ) {}

  /** Derives a logger that shares transports but narrows the scope, e.g. `test › HomePage`. */
  child(scope: string): Logger {
    return new Logger(`${this.scope} › ${scope}`, this.minLevel, this.transports);
  }

  debug(message: string, meta?: unknown): void {
    this.log(LogLevel.DEBUG, message, meta);
  }

  info(message: string, meta?: unknown): void {
    this.log(LogLevel.INFO, message, meta);
  }

  warn(message: string, meta?: unknown): void {
    this.log(LogLevel.WARN, message, meta);
  }

  error(message: string, meta?: unknown): void {
    this.log(LogLevel.ERROR, message, meta);
  }

  private log(level: LogLevel, message: string, meta?: unknown): void {
    if (level < this.minLevel) return;
    const entry: LogEntry = { timestamp: new Date(), level, scope: this.scope, message, meta };
    for (const transport of this.transports) transport.write(entry);
  }
}

const LOG_FILE = path.resolve(process.cwd(), 'logs', 'execution.log');

/** Factory: console + shared log file, plus any extra transports the caller supplies. */
export function createLogger(scope: string, extraTransports: LogTransport[] = []): Logger {
  return new Logger(scope, LogLevel[env.logLevel], [
    new ConsoleTransport(),
    new FileTransport(LOG_FILE),
    ...extraTransports,
  ]);
}
