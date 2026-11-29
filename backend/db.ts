import { MongoClient, type Collection, type WithId } from 'mongodb';
import { regimentalKey, type CadetRecord, type CadetSeedInput } from './shared/cadet.js';

export type CadetDocument = CadetSeedInput & {
  regimentalNumberKey: string;
  createdAt: Date;
};

let client: MongoClient | null = null;
let cadets: Collection<CadetDocument> | null = null;

export function mongodbUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add your MongoDB Atlas connection string to .env.');
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGODB_URI must be a MongoDB connection string (mongodb+srv://... for Atlas).');
  }
  return uri;
}

export async function connectToMongo(): Promise<Collection<CadetDocument>> {
  const uri = mongodbUri();
  const dbName = process.env.MONGODB_DB?.trim() || 'ncc_cadets';

  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db(dbName);
    cadets = db.collection<CadetDocument>('cadets');
    await cadets.createIndex(
      { regimentalNumberKey: 1 },
      { unique: true, name: 'uniq_regimental_number_key' },
    );
    await cadets.createIndex({ createdAt: -1 }, { name: 'created_at_desc' });
    return cadets;
  } catch (error) {
    await client.close().catch(() => undefined);
    client = null;
    cadets = null;
    throw error;
  }
}

export function cadetsCollection(): Collection<CadetDocument> {
  if (!cadets) throw new Error('MongoDB is not connected.');
  return cadets;
}

export async function pingMongo(): Promise<void> {
  if (!client) throw new Error('MongoDB is not connected.');
  await client.db().admin().ping();
}

export async function closeMongo(): Promise<void> {
  if (!client) return;
  await client.close();
  client = null;
  cadets = null;
}

export function makeCadetDocument(input: CadetSeedInput): CadetDocument {
  return {
    ...input,
    regimentalNumberKey: regimentalKey(input.regimentalNumber),
    createdAt: new Date(),
  };
}

export function toCadetRecord(doc: WithId<CadetDocument>): CadetRecord {
  return {
    id: doc._id.toHexString(),
    unit: doc.unit,
    purposeOfIssue: doc.purposeOfIssue,
    rank: doc.rank,
    bloodGroup: doc.bloodGroup,
    name: doc.name,
    regimentalNumber: doc.regimentalNumber,
    validFrom: doc.validFrom,
    validTill: doc.validTill,
    fatherGuardianName: doc.fatherGuardianName,
    dateOfBirth: doc.dateOfBirth,
    contactNo: doc.contactNo,
    emergencyContact: doc.emergencyContact,
    residentialAddress: doc.residentialAddress,
    photoName: doc.photoName,
    createdAt: doc.createdAt.toISOString(),
  };
}
