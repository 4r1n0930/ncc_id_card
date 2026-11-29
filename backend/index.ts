import 'dotenv/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { MongoBulkWriteError } from 'mongodb';
import { loadConfig } from './config.js';
import { decryptAccessCode, encryptAccessCode } from './accessCode.js';
import {
  cadetsCollection,
  closeMongo,
  connectToMongo,
  makeCadetDocument,
  pingMongo,
  toCadetRecord,
} from './db.js';
import {
  regimentalKey,
  validateCadetInput,
  type CadetSeedInput,
} from './shared/cadet.js';

const config = (() => {
  try {
    return loadConfig();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
})();

function tokenDigest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function requireApiToken(req: Request, res: Response, next: NextFunction): void {
  const provided = req.get('x-api-token');
  if (!provided || !timingSafeEqual(tokenDigest(provided), tokenDigest(config.apiToken))) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  next();
}

const app = express();
app.disable('x-powered-by');
app.use(cors({
  origin: config.clientOrigins.length > 0 ? config.clientOrigins : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-api-token'],
}));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    const path = req.path.startsWith('/api/access/') ? '/api/access/:code' : req.path;
    console.log(JSON.stringify({
      event: 'request',
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Date.now() - started,
    }));
  });
  next();
});

function isDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ((error as { code?: unknown }).code === 11000) return true;
  const writeErrors = (error as { writeErrors?: { code?: number }[] }).writeErrors;
  return Array.isArray(writeErrors) && writeErrors.some((writeError) => writeError.code === 11000);
}

function insertedCountFromBulkError(error: unknown): number {
  if (error instanceof MongoBulkWriteError) {
    return error.result?.insertedCount ?? 0;
  }
  return (error as { result?: { insertedCount?: number } }).result?.insertedCount ?? 0;
}

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'ncc-id-card-api', health: '/api/health' });
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/ready', async (_req, res) => {
  try {
    await pingMongo();
    res.json({ ok: true, database: 'mongodb' });
  } catch (error) {
    console.error(JSON.stringify({
      event: 'readiness_error',
      message: error instanceof Error ? error.message : String(error),
    }));
    res.status(503).json({ ok: false, database: 'mongodb' });
  }
});

app.get('/api/access/:code', async (req, res) => {
  const value = decryptAccessCode(req.params.code);
  if (!value) {
    res.status(400).json({ error: 'Invalid QR code.' });
    return;
  }
  const doc = await cadetsCollection().findOne({
    regimentalNumberKey: regimentalKey(value),
  });
  if (!doc) {
    res.status(404).json({ error: 'Cadet not found.' });
    return;
  }
  res.json({ cadet: toCadetRecord(doc) });
});

app.get('/api/cadets', requireApiToken, async (req, res) => {
  const requested = Number(req.query.limit);
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), 500)
    : 200;

  const docs = await cadetsCollection()
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  res.json({ cadets: docs.map(toCadetRecord) });
});

app.get('/api/cadets/:key', requireApiToken, async (req, res) => {
  const doc = await cadetsCollection().findOne({
    regimentalNumberKey: regimentalKey(String(req.params.key)),
  });
  if (!doc) {
    res.status(404).json({ error: 'Cadet not found.' });
    return;
  }
  res.json({ cadet: toCadetRecord(doc) });
});

app.get('/api/cadets/:key/access-code', requireApiToken, async (req, res) => {
  const doc = await cadetsCollection().findOne(
    { regimentalNumberKey: regimentalKey(String(req.params.key)) },
    { projection: { regimentalNumber: 1 } },
  );
  if (!doc) {
    res.status(404).json({ error: 'Cadet not found.' });
    return;
  }
  res.json({ code: encryptAccessCode(doc.regimentalNumber) });
});

app.post('/api/access-codes', requireApiToken, async (req, res) => {
  const body = req.body as { keys?: unknown };
  if (!Array.isArray(body.keys) || body.keys.some((key) => typeof key !== 'string')) {
    res.status(400).json({ error: 'keys must be an array of regimental numbers.' });
    return;
  }

  const keys = [...new Set(body.keys.map((key) => regimentalKey(key)))].slice(0, 1000);
  const docs = keys.length > 0
    ? await cadetsCollection()
        .find(
          { regimentalNumberKey: { $in: keys } },
          { projection: { regimentalNumber: 1 } },
        )
        .toArray()
    : [];

  const codes: Record<string, string> = {};
  for (const doc of docs) {
    codes[regimentalKey(doc.regimentalNumber)] = encryptAccessCode(doc.regimentalNumber);
  }
  res.json({ codes });
});

app.post('/api/cadets', requireApiToken, async (req, res) => {
  const validation = validateCadetInput(req.body);
  if (!validation.ok) {
    res.status(400).json({ error: 'Invalid cadet data.', issues: validation.issues });
    return;
  }

  const doc = makeCadetDocument(validation.value);
  try {
    const result = await cadetsCollection().insertOne(doc);
    res.status(201).json({ cadet: toCadetRecord({ ...doc, _id: result.insertedId }) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ error: 'A cadet with this regimental number already exists.' });
      return;
    }
    throw error;
  }
});

app.put('/api/cadets/:key', requireApiToken, async (req, res) => {
  const validation = validateCadetInput(req.body);
  if (!validation.ok) {
    res.status(400).json({ error: 'Invalid cadet data.', issues: validation.issues });
    return;
  }

  const collection = cadetsCollection();
  try {
    const result = await collection.updateOne(
      { regimentalNumberKey: regimentalKey(String(req.params.key)) },
      {
        $set: {
          ...validation.value,
          regimentalNumberKey: regimentalKey(validation.value.regimentalNumber),
        },
      },
    );
    if (result.matchedCount === 0) {
      res.status(404).json({ error: 'Cadet not found.' });
      return;
    }
    const updated = await collection.findOne({
      regimentalNumberKey: regimentalKey(validation.value.regimentalNumber),
    });
    if (!updated) {
      res.status(404).json({ error: 'Cadet not found.' });
      return;
    }
    res.json({ cadet: toCadetRecord(updated) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ error: 'A cadet with this regimental number already exists.' });
      return;
    }
    throw error;
  }
});

app.delete('/api/cadets/:key', requireApiToken, async (req, res) => {
  const result = await cadetsCollection().deleteOne({
    regimentalNumberKey: regimentalKey(String(req.params.key)),
  });
  if (result.deletedCount === 0) {
    res.status(404).json({ error: 'Cadet not found.' });
    return;
  }
  res.json({ deleted: result.deletedCount });
});

app.post('/api/cadets/import', requireApiToken, async (req, res) => {
  const body = req.body as { cadets?: unknown; replace?: unknown };
  if (!Array.isArray(body.cadets)) {
    res.status(400).json({ error: 'cadets must be an array.' });
    return;
  }
  if (body.cadets.length === 0) {
    res.status(400).json({ error: 'No cadet rows were provided.' });
    return;
  }
  if (body.cadets.length > 1000) {
    res.status(400).json({ error: 'A single import is limited to 1000 rows.' });
    return;
  }

  const issues: { index: number; field: string | null; message: string }[] = [];
  const inputs: CadetSeedInput[] = [];
  body.cadets.forEach((row, index) => {
    const validation = validateCadetInput(row);
    if (validation.ok) {
      inputs.push(validation.value);
    } else {
      for (const issue of validation.issues) {
        issues.push({ index, field: issue.field, message: issue.message });
      }
    }
  });

  if (issues.length > 0) {
    res.status(400).json({ error: 'Some cadet rows are invalid.', issues });
    return;
  }

  const collection = cadetsCollection();
  const seen = new Set<string>();
  const uniqueInputs: CadetSeedInput[] = [];
  let skipped = 0;

  for (const input of inputs) {
    const key = regimentalKey(input.regimentalNumber);
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    uniqueInputs.push(input);
  }

  if (body.replace === true) {
    await collection.deleteMany({});
  }

  const existingKeys = new Set<string>();
  if (uniqueInputs.length > 0) {
    const existing = await collection
      .find(
        {
          regimentalNumberKey: {
            $in: uniqueInputs.map((input) => regimentalKey(input.regimentalNumber)),
          },
        },
        { projection: { regimentalNumberKey: 1 } },
      )
      .toArray();
    for (const doc of existing) existingKeys.add(doc.regimentalNumberKey);
  }

  const toInsert = uniqueInputs.filter(
    (input) => !existingKeys.has(regimentalKey(input.regimentalNumber)),
  );
  skipped += uniqueInputs.length - toInsert.length;

  let inserted = 0;
  if (toInsert.length > 0) {
    try {
      const result = await collection.insertMany(toInsert.map(makeCadetDocument), {
        ordered: false,
      });
      inserted = result.insertedCount;
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        inserted = insertedCountFromBulkError(error);
      } else {
        throw error;
      }
    }
  }

  res.status(201).json({
    inserted,
    skipped: skipped + (toInsert.length - inserted),
  });
});

app.delete('/api/cadets', requireApiToken, async (_req, res) => {
  const result = await cadetsCollection().deleteMany({});
  res.json({ deleted: result.deletedCount });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof SyntaxError && (error as { status?: number }).status === 400) {
    res.status(400).json({ error: 'Invalid JSON body.' });
    return;
  }
  console.error(JSON.stringify({
    event: 'api_error',
    message: error instanceof Error ? error.message : String(error),
  }));
  res.status(500).json({ error: 'Internal server error.' });
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  process.exit(1);
});
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

async function main() {
  try {
    await connectToMongo();
  } catch (error) {
    console.error('Could not connect to MongoDB Atlas.');
    console.error('Check MONGODB_URI in .env, your Atlas credentials, and network access.');
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }

  const server = app.listen(config.port, config.host, () => {
    console.log(JSON.stringify({
      event: 'listening',
      host: config.host,
      port: config.port,
      database: config.dbName,
    }));
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down...`);

    const forceExit = setTimeout(() => {
      console.error('Shutdown timed out; forcing exit.');
      server.closeAllConnections?.();
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    server.close(() => {
      clearTimeout(forceExit);
      void closeMongo()
        .then(() => process.exit(0))
        .catch((error) => {
          console.error('Error closing MongoDB:', error);
          process.exit(1);
        });
    });
    server.closeIdleConnections?.();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void main();
