const express = require('express');
const { prisma } = require('../config/db');
const { EmployeeProfile } = require('../models');
const { generatePayslipPDF } = require('../utils/pdfGenerator');
const payrollQueue = require('../queues/payrollQueue');
const redisClient = require('../config/redis');
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { PassThrough } = require('stream');

const router = express.Router();

/**
 * POST /payroll/process
 * Kick off batch payroll calculation via Bull
 */
router.post(
  '/process',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN'),
  [
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt(),
    body('fiscalYear').exists()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { month, year, fiscalYear, department } = req.body;

    try {
      // 1. Gather employee IDs
      const query = { status: { $ne: 'TERMINATED' } };
      if (department) {
        query.department = department;
      }
      
      const profiles = await EmployeeProfile.find(query, 'employeeId');
      const employeeIds = profiles.map(p => p.employeeId);

      if (employeeIds.length === 0) {
        return res.status(400).json({ message: 'No eligible active employees found for this run.' });
      }

      // Check if any of these already have payroll for this period (to avoid duplicate processing)
      const existingPayrolls = await prisma.payroll.findMany({
        where: {
          month,
          year,
          employeeId: { in: employeeIds }
        },
        select: { employeeId: true }
      });

      const processedIds = new Set(existingPayrolls.map(p => p.employeeId));
      const idsToProcess = employeeIds.filter(id => !processedIds.has(id));

      if (idsToProcess.length === 0) {
        return res.status(400).json({
          message: 'All employees in this selection have already been processed for this period.'
        });
      }

      // 2. Mock salary configuration map (in prod, load this from DB/Config)
      const salaryConfigMap = {};
      idsToProcess.forEach(id => {
        salaryConfigMap[id] = {
          basicSalary: 30000,
          hra: 12000,
          da: 6000,
          allowances: 12000,
          lopDays: 0 // Mock LOP days
        };
      });

      // 3. Enqueue to Bull
      const job = await payrollQueue.add({
        month,
        year,
        fiscalYear,
        employeeIds: idsToProcess,
        salaryConfigMap
      });

      // Initialize Redis status placeholder
      await redisClient.setEx(`payroll_run:${job.id}`, 24 * 60 * 60, JSON.stringify({
        jobId: job.id,
        month,
        year,
        status: 'PROCESSING',
        progress: 0,
        totalCount: idsToProcess.length,
        successCount: 0,
        failureCount: 0,
        errors: [],
        timestamp: new Date().toISOString()
      }));

      return res.status(202).json({
        message: 'Payroll batch processing successfully initiated.',
        jobId: job.id,
        totalEnqueued: idsToProcess.length
      });

    } catch (error) {
      console.error('Payroll batch init error:', error.message);
      return res.status(500).json({ message: 'Internal server error initializing payroll.' });
    }
  }
);

/**
 * GET /payroll/status/:jobId
 * Track Bull batch progress
 */
router.get('/status/:jobId', authenticateJWT, authorizeRoles('MANAGEMENT_ADMIN'), async (req, res) => {
  const { jobId } = req.params;

  try {
    const statusData = await redisClient.get(`payroll_run:${jobId}`);
    if (!statusData) {
      // Check Bull directly if Redis key expired but job is still in memory
      const job = await payrollQueue.getJob(jobId);
      if (!job) {
        return res.status(404).json({ message: 'Payroll job execution record not found.' });
      }
      const progress = await job.progress();
      return res.status(200).json({ jobId, status: 'PROCESSING', progress });
    }

    const payload = JSON.parse(statusData);
    
    // If Redis says PROCESSING, fetch live progress from Bull
    if (payload.status === 'PROCESSING') {
      const job = await payrollQueue.getJob(jobId);
      if (job) {
        payload.progress = await job.progress();
      }
    }

    return res.status(200).json(payload);
  } catch (error) {
    console.error('Fetch payroll status error:', error.message);
    return res.status(500).json({ message: 'Failed to fetch payroll job status.' });
  }
});

/**
 * GET /payroll/payslip/:id/pdf
 * Steam payslip PDF
 */
router.get('/payslip/:id/pdf', authenticateJWT, async (req, res) => {
  const { id } = req.params;

  try {
    const payroll = await prisma.payroll.findUnique({ where: { id } });
    if (!payroll) {
      return res.status(404).json({ message: 'Payslip record not found.' });
    }

    // Security check: Employees can only download their own payslip
    if (req.user.role === 'EMPLOYEE' && req.user.id !== payroll.employeeId) {
      return res.status(403).json({ message: 'Access denied. You cannot access this payslip.' });
    }

    const profile = await EmployeeProfile.findOne({ employeeId: payroll.employeeId });
    if (!profile) {
      return res.status(404).json({ message: 'Associated employee profile not found.' });
    }

    // Stream PDF directly to client
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=payslip_${payroll.month}_${payroll.year}.pdf`);

    const pdfStream = new PassThrough();
    pdfStream.pipe(res);

    generatePayslipPDF(payroll, profile, pdfStream);
  } catch (error) {
    console.error('Payslip PDF generation error:', error.message);
    // Don't write headers if already sent
    if (!res.headersSent) {
      return res.status(500).json({ message: 'Failed to generate payslip PDF.' });
    }
  }
});

/**
 * PUT /payroll/approve-run
 * Bulk approve payroll drafts
 */
router.put(
  '/approve-run',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN'),
  [
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt()
  ],
  async (req, res) => {
    const { month, year } = req.body;

    try {
      const result = await prisma.payroll.updateMany({
        where: {
          month,
          year,
          status: 'DRAFT'
        },
        data: { status: 'APPROVED' }
      });

      return res.status(200).json({
        message: `Successfully approved ${result.count} payroll records for period ${month}/${year}.`
      });
    } catch (error) {
      console.error('Approve payroll error:', error.message);
      return res.status(500).json({ message: 'Internal server error approving payroll.' });
    }
  }
);

/**
 * PUT /payroll/pay-run
 * Bulk mark approved payroll as PAID, verifying bank snapshot integrity
 */
router.put(
  '/pay-run',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN'),
  [
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt()
  ],
  async (req, res) => {
    const { month, year } = req.body;

    try {
      // 1. Fetch payroll records that are approved and ready to pay
      const payrolls = await prisma.payroll.findMany({
        where: { month, year, status: 'APPROVED' }
      });

      if (payrolls.length === 0) {
        return res.status(400).json({ message: 'No approved payroll records found to process payout.' });
      }

      const updatedIds = [];
      const bankIntegrityFailures = [];

      // 2. Perform bank snapshot checks for each employee to prevent wrong payouts
      for (const pay of payrolls) {
        const profile = await EmployeeProfile.findOne({ employeeId: pay.employeeId });
        
        if (profile) {
          const snapshot = pay.bankSnapshot;
          const currentBank = profile.bankDetails || {};

          // Compare bank account details to spot changes mid-session
          if (
            snapshot.accountNumber !== currentBank.accountNumber ||
            snapshot.ifscCode !== currentBank.ifscCode
          ) {
            console.error(`Bank integrity check failed for ${pay.employeeId}: current account ${currentBank.accountNumber} differs from generated snapshot ${snapshot.accountNumber}`);
            bankIntegrityFailures.push({
              employeeId: pay.employeeId,
              name: `${profile.firstName} ${profile.lastName}`,
              error: 'Bank details modified after payroll slip was generated. Re-calculation or explicit approval required.'
            });
            continue; // Skip processing payout for this user
          }
        }

        updatedIds.push(pay.id);
      }

      // 3. Mark successful ones as PAID
      if (updatedIds.length > 0) {
        await prisma.payroll.updateMany({
          where: { id: { in: updatedIds } },
          data: {
            status: 'PAID',
            paymentDate: new Date()
          }
        });
      }

      if (bankIntegrityFailures.length > 0) {
        return res.status(207).json({
          message: `Payout processed with exceptions. Paid: ${updatedIds.length}, Blocked due to bank modifications: ${bankIntegrityFailures.length}`,
          exceptions: bankIntegrityFailures
        });
      }

      return res.status(200).json({
        message: `Payout complete. Paid ${updatedIds.length} employees.`
      });

    } catch (error) {
      console.error('Payout processor error:', error.message);
      return res.status(500).json({ message: 'Internal server error processing payouts.' });
    }
  }
);

/**
 * POST /payroll/arrear
 * HR manually records salary adjustments (e.g. late cancellations of unpaid leave)
 */
router.post(
  '/arrear',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'),
  [
    body('employeeId').exists(),
    body('amount').isNumeric(),
    body('reason').exists()
  ],
  async (req, res) => {
    const { employeeId, amount, reason } = req.body;

    try {
      // Store in Redis to be picked up in next month's payroll execution run
      const key = `arrears:${employeeId}`;
      const existing = await redisClient.get(key);
      let adjustments = [];
      if (existing) {
        adjustments = JSON.parse(existing);
      }

      adjustments.push({
        amount: parseFloat(amount),
        reason,
        createdBy: req.user.id,
        createdAt: new Date().toISOString()
      });

      await redisClient.set(key, JSON.stringify(adjustments));

      return res.status(201).json({
        message: 'Arrear adjustment registered successfully. Will apply to next payroll run.',
        adjustments
      });
    } catch (error) {
      console.error('Arrears creation error:', error.message);
      return res.status(500).json({ message: 'Internal server error registering arrear.' });
    }
  }
);

module.exports = router;
