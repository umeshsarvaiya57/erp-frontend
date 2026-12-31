import * as Yup from 'yup';

export const supplierSchema = Yup.object().shape({
  name: Yup.string()
    .required('Supplier name is required')
    .max(50, 'Name must be less than 50 characters'),
  companyName: Yup.string()
    .max(100, 'Company name must be less than 100 characters')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  mobile: Yup.string()
    .matches(/^[0-9]{10}$/, 'Mobile must be a 10 digit number')
    .required('Mobile number is required'),
  email: Yup.string()
    .email('Invalid email address')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  address: Yup.string()
    .max(150, 'Address must be less than 150 characters')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  city: Yup.string()
    .max(50, 'City must be less than 50 characters')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  state: Yup.string()
    .max(50, 'State must be less than 50 characters')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  pincode: Yup.string()
    .matches(/^[0-9]{6}$/, 'Pincode must be a 6 digit number')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
  gstNumber: Yup.string()
    .matches(/^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}[1-9A-Za-z]{1}[Zz][0-9A-Za-z]{1}$/, 'Invalid GSTIN format')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr?.toUpperCase())),
  panNumber: Yup.string()
    .matches(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/, 'Invalid PAN format')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr?.toUpperCase())),
  openingBalance: Yup.number().default(0),
  notes: Yup.string()
    .max(200, 'Notes must be less than 200 characters')
    .nullable()
    .transform((curr, orig) => (orig === '' ? null : curr)),
});

export default supplierSchema;
