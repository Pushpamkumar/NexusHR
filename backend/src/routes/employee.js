const express = require('express');
const { prisma } = require('../config/db');
const { EmployeeProfile } = require('../models');
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const redisClient = require('../config/redis');
const { body, validationResult } = require('express-validator');

const router = express.Router();

/**
 * GET /employee/org-chart
 * Fetch hierarchical org chart structure (for D3/React Flow rendering)
 */
router.get('/org-chart', authenticateJWT, async (req, res) => {
  try {
    const profiles = await EmployeeProfile.find(
      { status: { $ne: 'TERMINATED' } },
      'employeeId firstName lastName department managerId'
    );

    // Retrieve emails from PostgreSQL to match profile representation
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, email: true, role: true }
    });

    const userMap = users.reduce((acc, u) => {
      acc[u.id] = u;
      return acc;
    }, {});

    const nodes = profiles.map(p => ({
      id: p.employeeId,
      name: `${p.firstName} ${p.lastName}`,
      department: p.department,
      managerId: p.managerId,
      email: userMap[p.employeeId]?.email || '',
      role: userMap[p.employeeId]?.role || ''
    }));

    return res.status(200).json(nodes);
  } catch (error) {
    console.error('Org chart fetch error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching org chart.' });
  }
});

/**
 * GET /employee/profile/:employeeId
 * Get comprehensive profile details
 */
router.get('/profile/:employeeId', authenticateJWT, async (req, res) => {
  const { employeeId } = req.params;

  // Security: Employees can only view their own profile, unless they are HR/Admin/Manager
  if (req.user.role === 'EMPLOYEE' && req.user.id !== employeeId) {
    return res.status(403).json({ message: 'Access denied to this profile.' });
  }

  try {
    const profile = await EmployeeProfile.findOne({ employeeId });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found.' });
    }

    const user = await prisma.user.findUnique({
      where: { id: employeeId },
      select: { email: true, role: true, isActive: true }
    });

    return res.status(200).json({
      ...profile.toObject(),
      email: user?.email,
      role: user?.role,
      isActive: user?.isActive
    });
  } catch (error) {
    console.error('Profile fetch error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching profile.' });
  }
});

/**
 * PUT /employee/profile/:employeeId
 * Field-level locked profile updating
 */
router.put('/profile/:employeeId', authenticateJWT, async (req, res) => {
  const { employeeId } = req.params;
  const isSelf = req.user.id === employeeId;
  const isAdminOrHR = ['MANAGEMENT_ADMIN', 'HR_RECRUITER'].includes(req.user.role);

  if (!isSelf && !isAdminOrHR) {
    return res.status(403).json({ message: 'Unauthorized profile update request.' });
  }

  try {
    const profile = await EmployeeProfile.findOne({ employeeId });
    if (!profile) {
      return res.status(404).json({ message: 'Employee profile not found.' });
    }

    const updates = req.body;
    const finalUpdates = {};

    // Segment fields to implement Field-level locking
    const personalFields = ['phone', 'personalEmail', 'emergencyContacts', 'bankDetails'];
    const employmentFields = ['department', 'managerId', 'status', 'joiningDate', 'terminationDate', 'lockedFields'];

    // Apply personal updates
    personalFields.forEach(field => {
      if (updates[field] !== undefined) {
        // If field is marked locked (e.g. verified Bank Details), only Admin/HR can update it
        if (profile.lockedFields.includes(field) && !isAdminOrHR) {
          console.warn(`Attempt by employee to edit locked field: ${field}`);
        } else {
          finalUpdates[field] = updates[field];
        }
      }
    });

    // Apply employment updates (Only allowed for Admin / HR)
    if (isAdminOrHR) {
      employmentFields.forEach(field => {
        if (updates[field] !== undefined) {
          finalUpdates[field] = updates[field];
        }
      });
      // Admin/HR can also update first/last name
      if (updates.firstName) finalUpdates.firstName = updates.firstName;
      if (updates.lastName) finalUpdates.lastName = updates.lastName;
    }

    const updatedProfile = await EmployeeProfile.findOneAndUpdate(
      { employeeId },
      { $set: finalUpdates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      message: 'Profile updated successfully.',
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Profile update error:', error.message);
    return res.status(500).json({ message: `Failed to update profile: ${error.message}` });
  }
});

/**
 * POST /employee/onboard
 * Admin/HR triggers employee onboarding
 */
router.post(
  '/onboard',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'),
  [
    body('email').isEmail().normalizeEmail(),
    body('role').isIn(['SENIOR_MANAGER', 'HR_RECRUITER', 'EMPLOYEE']),
    body('firstName').exists(),
    body('lastName').exists(),
    body('department').exists(),
    body('managerId').exists(),
    body('joiningDate').isISO8601(),
    body('bankDetails.accountNumber').exists(),
    body('bankDetails.ifscCode').exists(),
    body('bankDetails.bankName').exists()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      email,
      role,
      firstName,
      lastName,
      gender,
      dateOfBirth,
      phone,
      personalEmail,
      department,
      managerId,
      joiningDate,
      bankDetails,
      pan,
      ssn
    } = req.body;

    try {
      // 1. Check user exists
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ message: 'Email is already in use.' });
      }

      // 2. Verify Manager ID exists in PostgreSQL
      const managerExists = await prisma.user.findUnique({ where: { id: managerId } });
      if (!managerExists) {
        return res.status(400).json({ message: 'Assigned Manager ID does not exist.' });
      }

      // 3. Create User in PostgreSQL
      const newUser = await prisma.user.create({
        data: {
          email,
          role,
          authProvider: 'email',
          isActive: true
        }
      });

      // 4. Create Employee Profile in MongoDB
      const newProfile = await EmployeeProfile.create({
        employeeId: newUser.id,
        firstName,
        lastName,
        gender: gender || 'Not Specified',
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : new Date(),
        phone: phone || 'N/A',
        personalEmail: personalEmail || email,
        department,
        managerId,
        status: 'ONBOARDING',
        joiningDate: new Date(joiningDate),
        bankDetails,
        pan,
        ssn
      });

      return res.status(201).json({
        message: 'Employee onboarded successfully.',
        employee: {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          profile: newProfile
        }
      });
    } catch (error) {
      console.error('Employee onboarding error:', error.message);
      return res.status(500).json({ message: `Onboarding failed: ${error.message}` });
    }
  }
);

/**
 * POST /employee/terminate
 * Immediate termination & Redis blacklist push
 */
router.post(
  '/terminate',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN'),
  [
    body('employeeId').exists(),
    body('terminationDate').isISO8601()
  ],
  async (req, res) => {
    const { employeeId, terminationDate } = req.body;

    try {
      const user = await prisma.user.findUnique({ where: { id: employeeId } });
      if (!user) {
        return res.status(404).json({ message: 'Employee not found.' });
      }

      // 1. Mark inactive in PostgreSQL
      await prisma.user.update({
        where: { id: employeeId },
        data: { isActive: false }
      });

      // 2. Add to deleted_users Redis set (locks out session immediately)
      await redisClient.sAdd('deleted_users', employeeId);
      
      // Delete cached info and session token
      await redisClient.del(`session:${employeeId}`);
      await redisClient.del(`user_status:${employeeId}`);

      // 3. Update MongoDB Profile status to TERMINATED
      const profile = await EmployeeProfile.findOneAndUpdate(
        { employeeId },
        {
          $set: {
            status: 'TERMINATED',
            terminationDate: new Date(terminationDate),
            'exitChecklist.isTriggered': true,
            'exitChecklist.triggeredAt': new Date(),
            // Setup exit tasks
            'exitChecklist.items': [
              { item: 'Return Laptop and Security Token', assignedTo: 'MANAGER', status: 'PENDING' },
              { item: 'Revoke VPN and Email Access', assignedTo: 'HR', status: 'PENDING' },
              { item: 'Full & Final Payout processing', assignedTo: 'FINANCE', status: 'PENDING' }
            ]
          }
        },
        { new: true }
      );

      return res.status(200).json({
        message: 'Employee terminated successfully. Sessions revoked and exit checklist triggered.',
        exitChecklist: profile?.exitChecklist
      });
    } catch (error) {
      console.error('Termination processing error:', error.message);
      return res.status(500).json({ message: 'Internal server error processing termination.' });
    }
  }
);

/**
 * POST /employee/bulk-import
 * CSV bulk parser
 */
router.post(
  '/bulk-import',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'),
  async (req, res) => {
    const { csvData } = req.body; // Expects raw CSV string in body
    if (!csvData) {
      return res.status(400).json({ message: 'CSV data string is required.' });
    }

    const lines = csvData.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length <= 1) {
      return res.status(400).json({ message: 'CSV is empty or missing headers.' });
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const report = {
      totalRows: lines.length - 1,
      successCount: 0,
      failedRows: []
    };

    // Index mappings
    const emailIdx = headers.indexOf('email');
    const roleIdx = headers.indexOf('role');
    const firstIdx = headers.indexOf('firstname');
    const lastIdx = headers.indexOf('lastname');
    const deptIdx = headers.indexOf('department');
    const managerIdx = headers.indexOf('managerid');
    const joinIdx = headers.indexOf('joiningdate');
    const phoneIdx = headers.indexOf('phone');
    const dobIdx = headers.indexOf('dob');
    const bankAccIdx = headers.indexOf('bankaccount');
    const bankIfscIdx = headers.indexOf('bankifsc');
    const bankNameIdx = headers.indexOf('bankname');
    const panIdx = headers.indexOf('pan');
    const ssnIdx = headers.indexOf('ssn');

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, '')); // Basic double quote stripping

      if (cols.length < headers.length) {
        report.failedRows.push({ row: i, line, error: 'Column mismatch with header size.' });
        continue;
      }

      const email = cols[emailIdx];
      const role = cols[roleIdx]?.toUpperCase();
      const firstName = cols[firstIdx];
      const lastName = cols[lastIdx];
      const department = cols[deptIdx];
      const managerId = cols[managerIdx];
      const joiningDate = cols[joinIdx];
      const phone = cols[phoneIdx];
      const dob = cols[dobIdx];
      const bankAccount = cols[bankAccIdx];
      const bankIfsc = cols[bankIfscIdx];
      const bankName = cols[bankNameIdx];
      const pan = cols[panIdx] || undefined;
      const ssn = cols[ssnIdx] || undefined;

      // Validation
      if (!email || !firstName || !lastName || !department || !managerId || !joiningDate || !bankAccount || !bankIfsc || !bankName) {
        report.failedRows.push({ row: i, line, error: 'Missing mandatory fields.' });
        continue;
      }

      try {
        // Check duplicate email
        const userExists = await prisma.user.findUnique({ where: { email } });
        if (userExists) {
          report.failedRows.push({ row: i, line, error: `Email ${email} is already taken.` });
          continue;
        }

        // Validate manager in Postgres
        const mgrExists = await prisma.user.findUnique({ where: { id: managerId } });
        if (!mgrExists) {
          report.failedRows.push({ row: i, line, error: `Manager ID ${managerId} not found.` });
          continue;
        }

        // Create User
        const user = await prisma.user.create({
          data: {
            email,
            role: ['EMPLOYEE', 'SENIOR_MANAGER', 'HR_RECRUITER'].includes(role) ? role : 'EMPLOYEE',
            authProvider: 'email',
            isActive: true
          }
        });

        // Create MongoDB Profile
        await EmployeeProfile.create({
          employeeId: user.id,
          firstName,
          lastName,
          gender: 'Not Specified',
          dateOfBirth: dob ? new Date(dob) : new Date(),
          phone: phone || 'N/A',
          personalEmail: email,
          department,
          managerId,
          status: 'ACTIVE',
          joiningDate: new Date(joiningDate),
          bankDetails: {
            accountNumber: bankAccount,
            ifscCode: bankIfsc,
            bankName: bankName
          },
          pan,
          ssn
        });

        report.successCount++;
      } catch (err) {
        report.failedRows.push({ row: i, line, error: err.message });
      }
    }

    return res.status(207).json({
      message: 'Bulk CSV import processing completed.',
      report
    });
  }
);

module.exports = router;
