export const RANKS = ['CDT', 'LCPL', 'CPL', 'SGT', 'CUO', 'SUO', 'JUO'] as const;
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export interface CadetSeedInput {
  unit: string;
  purposeOfIssue: string;
  rank: string;
  bloodGroup: string;
  name: string;
  regimentalNumber: string;
  validFrom: string;
  validTill: string;
  fatherGuardianName: string;
  dateOfBirth: string;
  contactNo: string;
  emergencyContact: string;
  residentialAddress: string;
  photoName: string | null;
  photoUrl: string | null;
  photoPublicId: string | null;
}

export interface CadetRecord extends CadetSeedInput {
  id: string;
  createdAt: string;
}

export type CadetField = keyof CadetSeedInput;

export interface CadetValidationIssue {
  field: CadetField | null;
  message: string;
}

const REQUIRED_FIELDS: CadetField[] = [
  'unit',
  'purposeOfIssue',
  'rank',
  'bloodGroup',
  'name',
  'regimentalNumber',
  'validFrom',
  'validTill',
  'fatherGuardianName',
  'dateOfBirth',
  'contactNo',
  'emergencyContact',
  'residentialAddress',
];

const MAX_LENGTHS: Partial<Record<CadetField, number>> = {
  unit: 200,
  purposeOfIssue: 200,
  name: 120,
  regimentalNumber: 40,
  fatherGuardianName: 120,
  residentialAddress: 500,
  photoName: 255,
  photoUrl: 1000,
  photoPublicId: 255,
};

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isCloudinaryUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'res.cloudinary.com'
      && url.pathname.includes('/image/upload/');
  } catch {
    return false;
  }
}

export function regimentalKey(value: string): string {
  return value.trim().toUpperCase();
}

export function validateCadetInput(
  input: unknown,
): { ok: true; value: CadetSeedInput } | { ok: false; issues: CadetValidationIssue[] } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, issues: [{ field: null, message: 'Cadet data must be an object.' }] };
  }

  const raw = input as Record<string, unknown>;
  const value: CadetSeedInput = {
    unit: asString(raw.unit),
    purposeOfIssue: asString(raw.purposeOfIssue),
    rank: asString(raw.rank).toUpperCase(),
    bloodGroup: asString(raw.bloodGroup).toUpperCase(),
    name: asString(raw.name),
    regimentalNumber: asString(raw.regimentalNumber),
    validFrom: asString(raw.validFrom),
    validTill: asString(raw.validTill),
    fatherGuardianName: asString(raw.fatherGuardianName),
    dateOfBirth: asString(raw.dateOfBirth),
    contactNo: asString(raw.contactNo),
    emergencyContact: asString(raw.emergencyContact),
    residentialAddress: asString(raw.residentialAddress),
    photoName: asString(raw.photoName) || null,
    photoUrl: asString(raw.photoUrl) || null,
    photoPublicId: asString(raw.photoPublicId) || null,
  };

  const issues: CadetValidationIssue[] = [];

  if (value.photoUrl && !isCloudinaryUrl(value.photoUrl)) {
    issues.push({ field: 'photoUrl', message: 'photoUrl must be an HTTPS Cloudinary image URL.' });
  }

  for (const field of REQUIRED_FIELDS) {
    if (!value[field]) issues.push({ field, message: `${field} is required.` });
  }

  if (value.contactNo && !/^\d{10}$/.test(value.contactNo)) {
    issues.push({ field: 'contactNo', message: 'contactNo must be exactly 10 digits.' });
  }
  if (value.emergencyContact && !/^\d{10}$/.test(value.emergencyContact)) {
    issues.push({ field: 'emergencyContact', message: 'emergencyContact must be exactly 10 digits.' });
  }
  if (value.rank && !(RANKS as readonly string[]).includes(value.rank)) {
    issues.push({ field: 'rank', message: `rank must be one of ${RANKS.join(', ')}.` });
  }
  if (value.bloodGroup && !(BLOOD_GROUPS as readonly string[]).includes(value.bloodGroup)) {
    issues.push({ field: 'bloodGroup', message: `bloodGroup must be one of ${BLOOD_GROUPS.join(', ')}.` });
  }

  for (const field of ['validFrom', 'validTill', 'dateOfBirth'] as const) {
    if (value[field] && !isIsoDate(value[field])) {
      issues.push({ field, message: `${field} must be a valid YYYY-MM-DD date.` });
    }
  }
  if (value.validFrom && value.validTill && isIsoDate(value.validFrom) && isIsoDate(value.validTill) && value.validTill < value.validFrom) {
    issues.push({ field: 'validTill', message: 'validTill must be on or after validFrom.' });
  }

  for (const [field, max] of Object.entries(MAX_LENGTHS) as [CadetField, number][]) {
    const current = value[field];
    if (typeof current === 'string' && current.length > max) {
      issues.push({ field, message: `${field} must be at most ${max} characters.` });
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, value };
}
