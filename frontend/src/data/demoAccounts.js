/**
 * Demonstration accounts and institutional metadata
 * For demonstration and frontend evaluation purposes only.
 */

export const DEMO_ACCOUNTS = [
  {
    role: 'Faculty',
    roleCode: 'FACULTY',
    name: 'Dr. Sarah Jenkins',
    email: 'faculty@college.edu',
    password: 'Password@123',
    department: 'Computer Science & Engineering',
    designation: 'Associate Professor',
    employeeId: 'EMP-1001',
    description: 'Regular teaching faculty member submitting leave requests',
  },
  {
    role: 'Administrator',
    roleCode: 'ADMIN',
    name: 'Robert Vance',
    email: 'admin@college.edu',
    password: 'Password@123',
    department: 'Administrative Office',
    designation: 'System Administrator',
    employeeId: 'EMP-1002',
    description: 'System administrator managing user accounts and system configuration',
  },
  {
    role: 'Head of Department',
    roleCode: 'HOD',
    name: 'Prof. Michael Chang',
    email: 'hod.cse@college.edu',
    password: 'Password@123',
    department: 'Computer Science & Engineering',
    designation: 'Head of Department',
    employeeId: 'EMP-1003',
    description: 'First-level leave reviewer and department supervisor',
  },
  {
    role: 'Principal',
    roleCode: 'PRINCIPAL',
    name: 'Dr. Eleanor Davies',
    email: 'principal@college.edu',
    password: 'Password@123',
    department: 'Executive Administration',
    designation: 'Principal',
    employeeId: 'EMP-1004',
    description: 'Institutional head providing final leave approvals',
  },
];

export const EXISTING_EMPLOYEE_IDS = ['EMP-1001', 'EMP-1002', 'EMP-1003', 'EMP-1004'];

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
  'System Administrator',
];

export const ROLES = [
  { label: 'Faculty', value: 'FACULTY' },
  { label: 'Administrator', value: 'ADMIN' },
  { label: 'Head of Department', value: 'HOD' },
  { label: 'Principal', value: 'PRINCIPAL' },
];
