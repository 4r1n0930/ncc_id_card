import { BLOOD_GROUPS, RANKS } from '../shared/cadet';
import type { CadetSeedInput } from '../types/cadet';

export const CSV_HEADERS = [
  'unit',
  'purpose_of_issue',
  'rank',
  'blood_group',
  'name',
  'regimental_number',
  'valid_from',
  'valid_till',
  'father_guardian_name',
  'date_of_birth',
  'contact_no',
  'emergency_contact',
  'residential_address',
  'photo_name',
  'photo_url',
  'photo_public_id',
] as const;

type CsvField =
  | 'unit'
  | 'purposeOfIssue'
  | 'rank'
  | 'bloodGroup'
  | 'name'
  | 'regimentalNumber'
  | 'validFrom'
  | 'validTill'
  | 'fatherGuardianName'
  | 'dateOfBirth'
  | 'contactNo'
  | 'emergencyContact'
  | 'residentialAddress'
  | 'photoName'
  | 'photoUrl'
  | 'photoPublicId';

const HEADER_ALIASES: Record<string, CsvField> = {
  unit: 'unit',
  purposeofissue: 'purposeOfIssue',
  purpose: 'purposeOfIssue',
  rank: 'rank',
  bloodgroup: 'bloodGroup',
  blood: 'bloodGroup',
  name: 'name',
  fullname: 'name',
  cadetname: 'name',
  regimentalnumber: 'regimentalNumber',
  regimentalno: 'regimentalNumber',
  enrollmentnumber: 'regimentalNumber',
  enrollmentno: 'regimentalNumber',
  validfrom: 'validFrom',
  validtill: 'validTill',
  validto: 'validTill',
  fatherguardianname: 'fatherGuardianName',
  fathername: 'fatherGuardianName',
  guardianname: 'fatherGuardianName',
  dateofbirth: 'dateOfBirth',
  dob: 'dateOfBirth',
  contactno: 'contactNo',
  contact: 'contactNo',
  mobile: 'contactNo',
  mobilenumber: 'contactNo',
  emergencycontact: 'emergencyContact',
  emergency: 'emergencyContact',
  residentialaddress: 'residentialAddress',
  address: 'residentialAddress',
  photofilename: 'photoName',
  photoname: 'photoName',
  photourl: 'photoUrl',
  photopublicid: 'photoPublicId',
};

const REQUIRED_FIELDS: CsvField[] = [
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

export const CSV_TEMPLATE = `${CSV_HEADERS.join(',')}\n`;

export interface CsvParseError {
  row: number;
  message: string;
}

export interface CsvParseResult {
  records: CadetSeedInput[];
  errors: CsvParseError[];
}

function normalizeHeader(value: string) {
  return value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function parseCsv(text: string): string[][] {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    if (inQuotes) {
      if (char === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  row.push(field);
  rows.push(row);
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

function normalizeDate(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (slash) {
    return `${slash[3]}-${slash[1].padStart(2, '0')}-${slash[2].padStart(2, '0')}`;
  }
  return trimmed;
}

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function parseCadetCsv(text: string): CsvParseResult {
  const rows = parseCsv(text);
  if (rows.length === 0) {
    return { records: [], errors: [{ row: 1, message: 'CSV file is empty.' }] };
  }

  const mapped = rows[0].map((header) => HEADER_ALIASES[normalizeHeader(header)] ?? null);
  const missingColumns = REQUIRED_FIELDS.filter((field) => !mapped.includes(field));
  if (missingColumns.length > 0) {
    return {
      records: [],
      errors: [{ row: 1, message: `Missing required column(s): ${missingColumns.join(', ')}` }],
    };
  }
  if (rows.length === 1) {
    return { records: [], errors: [{ row: 2, message: 'No data rows found.' }] };
  }

  const records: CadetSeedInput[] = [];
  const errors: CsvParseError[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    const values = new Map<CsvField, string>();
    mapped.forEach((field, index) => {
      if (field) values.set(field, (cells[index] ?? '').trim());
    });

    const rowNumber = i + 1;
    const missingValues = REQUIRED_FIELDS.filter((field) => !(values.get(field) ?? '').trim());
    if (missingValues.length > 0) {
      errors.push({ row: rowNumber, message: `Missing value(s): ${missingValues.join(', ')}` });
      continue;
    }

    const contactNo = values.get('contactNo') ?? '';
    const emergencyContact = values.get('emergencyContact') ?? '';
    if (!/^\d{10}$/.test(contactNo)) {
      errors.push({ row: rowNumber, message: 'contact_no must be 10 digits' });
      continue;
    }
    if (!/^\d{10}$/.test(emergencyContact)) {
      errors.push({ row: rowNumber, message: 'emergency_contact must be 10 digits' });
      continue;
    }

    const rank = (values.get('rank') ?? '').trim().toUpperCase();
    const bloodGroup = (values.get('bloodGroup') ?? '').trim().toUpperCase();
    if (!(RANKS as readonly string[]).includes(rank)) {
      errors.push({ row: rowNumber, message: `rank must be one of ${RANKS.join(', ')}` });
      continue;
    }
    if (!(BLOOD_GROUPS as readonly string[]).includes(bloodGroup)) {
      errors.push({ row: rowNumber, message: `blood_group must be one of ${BLOOD_GROUPS.join(', ')}` });
      continue;
    }

    const validFrom = normalizeDate(values.get('validFrom') ?? '');
    const validTill = normalizeDate(values.get('validTill') ?? '');
    const dateOfBirth = normalizeDate(values.get('dateOfBirth') ?? '');
    if (!isIsoDate(validFrom)) {
      errors.push({ row: rowNumber, message: 'valid_from must be YYYY-MM-DD or MM/DD/YYYY' });
      continue;
    }
    if (!isIsoDate(validTill)) {
      errors.push({ row: rowNumber, message: 'valid_till must be YYYY-MM-DD or MM/DD/YYYY' });
      continue;
    }
    if (!isIsoDate(dateOfBirth)) {
      errors.push({ row: rowNumber, message: 'date_of_birth must be YYYY-MM-DD or MM/DD/YYYY' });
      continue;
    }
    if (validTill < validFrom) {
      errors.push({ row: rowNumber, message: 'valid_till must be on/after valid_from' });
      continue;
    }

    records.push({
      unit: values.get('unit') ?? '',
      purposeOfIssue: values.get('purposeOfIssue') ?? '',
      rank,
      bloodGroup,
      name: values.get('name') ?? '',
      regimentalNumber: values.get('regimentalNumber') ?? '',
      validFrom,
      validTill,
      fatherGuardianName: values.get('fatherGuardianName') ?? '',
      dateOfBirth,
      contactNo,
      emergencyContact,
      residentialAddress: values.get('residentialAddress') ?? '',
      photoName: (values.get('photoName') ?? '').trim() || null,
      photoUrl: (values.get('photoUrl') ?? '').trim() || null,
      photoPublicId: (values.get('photoPublicId') ?? '').trim() || null,
    });
  }

  return { records, errors };
}
