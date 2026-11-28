import type { CadetRecord } from '../types/cadet';

const DETAILS: { label: string; value: (record: CadetRecord) => string }[] = [
  { label: 'Name', value: (record) => record.name },
  { label: 'Regimental Number', value: (record) => record.regimentalNumber },
  { label: 'Rank', value: (record) => record.rank },
  { label: 'Blood Group', value: (record) => record.bloodGroup },
  { label: 'Unit', value: (record) => record.unit },
  { label: 'Purpose of Issue', value: (record) => record.purposeOfIssue },
  { label: 'Valid From', value: (record) => record.validFrom },
  { label: 'Valid Till', value: (record) => record.validTill },
  { label: "Father's / Guardian's Name", value: (record) => record.fatherGuardianName },
  { label: 'Date of Birth', value: (record) => record.dateOfBirth },
  { label: 'Contact No.', value: (record) => record.contactNo },
  { label: 'Emergency Contact', value: (record) => record.emergencyContact },
  { label: 'Residential Address', value: (record) => record.residentialAddress },
  { label: 'Photo', value: (record) => record.photoName ?? 'None' },
];

export default function CadetDetails({ record, code, loading, onScanAgain }: {
  record: CadetRecord | null;
  code: string;
  loading: boolean;
  onScanAgain: () => void;
}) {
  return (
    <div className="card">
      <header className="header">
        <h1>{loading ? 'Looking up cadet...' : record ? record.name : 'No matching cadet'}</h1>
        <p>Scanned QR access code: {code}</p>
      </header>
      <div className="form">
        {loading ? (
          <p className="hint">Fetching cadet details...</p>
        ) : !record ? (
          <div className="alert alert-error">No cadet found for this regimental number.</div>
        ) : (
          <div className="details-grid">
            {DETAILS.map(({ label, value }) => (
              <div className="detail-item" key={label}>
                <span className="detail-label">{label}</span>
                <span className="detail-value">{value(record) || '—'}</span>
              </div>
            ))}
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onScanAgain}>
            Scan Again
          </button>
        </div>
      </div>
    </div>
  );
}
