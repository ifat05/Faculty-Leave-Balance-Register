const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');

/**
 * Generate a cryptographically secure random temporary password
 */
const generateSecureTemporaryPassword = (length = 12) => {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const bytes = crypto.randomBytes(length);
  let password = 'FLR-';
  for (let i = 0; i < length; i++) {
    password += charset[bytes[i] % charset.length];
  }
  return password;
};

/**
 * @desc    Create a new faculty/staff user account (Admin only)
 * @route   POST /api/users
 * @access  Private (Admin only)
 */
const createUser = async (req, res) => {
  try {
    const { 
      name, 
      employeeId, 
      email, 
      role, 
      department, 
      designation, 
      isActive 
    } = req.body;

    // Validate required fields
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Faculty / Staff full name is required.' });
    }
    if (!employeeId || !employeeId.trim()) {
      return res.status(400).json({ success: false, message: 'Employee ID is required.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Institutional email is required.' });
    }
    if (!department || !department.trim()) {
      return res.status(400).json({ success: false, message: 'Department is required.' });
    }
    if (!designation || !designation.trim()) {
      return res.status(400).json({ success: false, message: 'Designation is required.' });
    }

    const cleanEmployeeId = employeeId.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();
    const selectedRole = role ? role.toUpperCase() : 'FACULTY';

    // Verify role validity
    const allowedRoles = ['FACULTY', 'ADMIN', 'HOD', 'PRINCIPAL'];
    if (!allowedRoles.includes(selectedRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role selected. Allowed roles: ${allowedRoles.join(', ')}`,
      });
    }

    // Check for duplicate employeeId
    const existingEmpId = await User.findOne({ employeeId: cleanEmployeeId });
    if (existingEmpId) {
      return res.status(400).json({
        success: false,
        message: `Employee ID "${cleanEmployeeId}" is already registered.`,
      });
    }

    // Check for duplicate email
    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: `Email "${cleanEmail}" is already registered to another user.`,
      });
    }

    // Generate cryptographically secure temporary password
    const temporaryPassword = generateSecureTemporaryPassword(10);

    // Hash temporary password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(temporaryPassword, salt);

    // Create user record with mustChangePassword = true
    const user = new User({
      name: name.trim(),
      employeeId: cleanEmployeeId,
      email: cleanEmail,
      passwordHash,
      role: selectedRole,
      department: department.trim(),
      designation: designation.trim(),
      isActive: isActive !== false,
      mustChangePassword: true,
      tokenVersion: 0,
    });

    await user.save();

    // Return the created user and the temporary password once so admin can share it securely
    return res.status(201).json({
      success: true,
      message: 'Faculty account created successfully.',
      user: user.toJSON(),
      temporaryPassword, // Provided once to the authorized admin
    });
  } catch (error) {
    console.error('[CreateUser Controller Error]', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `An account with that ${field} already exists.`,
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to create faculty account.',
    });
  }
};

module.exports = {
  createUser,
};
