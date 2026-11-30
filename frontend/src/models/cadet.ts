import type { CadetFormData, CadetRecord, UploadedPhoto } from '../types/cadet';

export type CadetModel = Omit<CadetFormData, 'photograph'> & {
  photoName: string | null;
  photoUrl: string | null;
  photoPublicId: string | null;
};

export function toCadetModel(data: CadetFormData, photo: UploadedPhoto | null): CadetModel {
  return {
    unit: data.unit,
    purposeOfIssue: data.purposeOfIssue,
    rank: data.rank,
    bloodGroup: data.bloodGroup,
    name: data.name,
    regimentalNumber: data.regimentalNumber,
    validFrom: data.validFrom,
    validTill: data.validTill,
    fatherGuardianName: data.fatherGuardianName,
    dateOfBirth: data.dateOfBirth,
    contactNo: data.contactNo,
    emergencyContact: data.emergencyContact,
    residentialAddress: data.residentialAddress,
    photoName: photo?.name ?? null,
    photoUrl: photo?.url ?? null,
    photoPublicId: photo?.publicId ?? null,
  };
}

export function fromCadetRecord(record: CadetRecord): CadetModel {
  return {
    unit: record.unit,
    purposeOfIssue: record.purposeOfIssue,
    rank: record.rank,
    bloodGroup: record.bloodGroup,
    name: record.name,
    regimentalNumber: record.regimentalNumber,
    validFrom: record.validFrom,
    validTill: record.validTill,
    fatherGuardianName: record.fatherGuardianName,
    dateOfBirth: record.dateOfBirth,
    contactNo: record.contactNo,
    emergencyContact: record.emergencyContact,
    residentialAddress: record.residentialAddress,
    photoName: record.photoName,
    photoUrl: record.photoUrl,
    photoPublicId: record.photoPublicId,
  };
}
