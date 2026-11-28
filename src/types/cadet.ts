import type { CadetSeedInput } from '../../shared/cadet';

export type { CadetRecord, CadetSeedInput } from '../../shared/cadet';

export interface CadetFormData extends Omit<CadetSeedInput, 'photoName'> {
  photograph: File | null;
  formPassword: string;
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
  formPassword: '',
};
