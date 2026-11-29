/**
 * Institutional demonstration accounts and metadata
 * Provides quick login shortcuts for institutional evaluation.
 */

export const DEMO_ACCOUNTS = [
  {
    role: 'Faculty',
    roleCode: 'FACULTY',
    name: 'Dr. Bhushan Dhareppanavar',
    email: 'bhushan@college.edu',
    password: 'Password@123',
    department: 'Computer Science & Engineering',
    designation: 'Assistant Professor',
    employeeId: '9045034',
    mustChangePassword: false,
    description: 'Faculty member for self-service leave applications',
  },
  {
    role: 'Head of Department',
    roleCode: 'HOD',
    name: 'Prof. Rajesh Sharma',
    email: 'hod.cse@college.edu',
    password: 'Password@123',
    department: 'Computer Science & Engineering',
    designation: 'Professor & HOD',
    employeeId: '9045010',
    mustChangePassword: false,
    description: 'Department head for leave approvals and faculty leave applications',
  },
  {
    role: 'Principal',
    roleCode: 'PRINCIPAL',
    name: 'Dr. Ramesh Kulkarni',
    email: 'principal@college.edu',
    password: 'Password@123',
    department: 'Administrative Office',
    designation: 'Principal & Professor',
    employeeId: '9045001',
    mustChangePassword: false,
    description: 'Institutional head providing final executive approvals & leave balance supervision',
  },
];

export const EXISTING_EMPLOYEE_IDS = [
  '9045001',
  '9045010',
  '9045020',
  '9045030',
  '9045034',
  '9045040',
  '9045050',
  '9045060',
  '9045070',
];

export const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Electronics & Communication Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical & Electronics Engineering',
  'Basic Sciences & Humanities',
  'Business Administration',
];

export const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Lecturer',
  'Lecturer',
  'Head of Department',
  'Principal',
];

export const ROLES = [
  { label: 'Faculty', value: 'FACULTY' },
  { label: 'Head of Department', value: 'HOD' },
  { label: 'Principal', value: 'PRINCIPAL' },
];
