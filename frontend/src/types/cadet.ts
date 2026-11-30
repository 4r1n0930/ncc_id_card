import type { CadetSeedInput } from '../shared/cadet';

export type { CadetRecord, CadetSeedInput } from '../shared/cadet';

export interface CadetFormData extends Omit<CadetSeedInput, 'photoName' | 'photoUrl' | 'photoPublicId'> {
  photograph: File | null;
}

export interface UploadedPhoto {
  url: string;
  publicId: string;
  name: string;
}

export const defaultCadetForm: CadetFormData = {
  unit: '2 MP ARMOURED SQUADRON NCC INDORE',
  purposeOfIssue: 'FOR IMA ATTACHMENT CAMP DEHRADUN',
  rank: '',
  bloodGroup: '',
  name: '',
  regimentalNumber: '',
  validFrom: '',
  validTill: '',
  fatherGuardianName: '',
  dateOfBirth: '',
  contactNo: '',
  emergencyContact: '',
  residentialAddress: '',
  photograph: null,
};
