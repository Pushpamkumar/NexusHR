const express = require('express');
const { prisma } = require('../config/db');
const { EmployeeProfile } = require('../models');
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const { splitLeaveByYear } = require('../utils/hrMath');
const { body, validationResult } = require('express-validator');
const { isBefore, startOfDay, differenceInDays } = require('date-fns');

const router = express.Router();

// Mock company public holidays list (representing Indian standard list)
const PUBLIC_HOLIDAYS = [
  '2026-01-01', // New Year
  '2026-01-26', // Republic Day
  '2026-08-15', // Independence Day
  '2026-10-02', // Gandhi Jayanti
  '2026-12-25', // Christmas
];

/**
 * Helper to calculate actual leave days excluding public holidays and weekends (Sat/Sun)
 */
const calculateNetLeaveDays = (start, end) => {
  let currentDate = startOfDay(new Date(start));
  const lastDate = startOfDay(new Date(end));
  let netDays = 0;

  while (currentDate <= lastDate) {
    const dayOfWeek = currentDate.getDay(); // 0 = Sun, 6 = Sat
    const dateStr = currentDate.toISOString().split('T')[0];

    // Exclude weekends and public holidays
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = PUBLIC_HOLIDAYS.includes(dateStr);

    if (!isWeekend && !isHoliday) {
      netDays++;
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return netDays;
};

/**
 * Helper to resolve the next approver in the escalation chain if the primary is on leave
 */
const resolveApproverChain = async (managerId) => {
  let currentApproverId = managerId;

  for (let depth = 0; depth < 3; depth++) { // Limit lookup depth to prevent infinite loops
    // Check if the current manager is on approved leave today
    const today = new Date();
    const activeLeave = await prisma.leaveRequest.findFirst({
      where: {
        employeeId: currentApproverId,
        status: 'APPROVED',
        startDate: { lte: today },
        endDate: { gte: today }
      }
    });

    if (!activeLeave) {
      return currentApproverId; // Manager is available
    }

    // Manager is on leave, escalate to their manager
    const managerProfile = await EmployeeProfile.findOne({ employeeId: currentApproverId });
    if (!managerProfile || !managerProfile.managerId || managerProfile.managerId === currentApproverId) {
      break; // Reached the top of the hierarchy
    }

    console.log(`Approver ${currentApproverId} is on leave. Escalating to ${managerProfile.managerId}`);
    currentApproverId = managerProfile.managerId;
  }

  return currentApproverId;
};

/**
 * POST /leave/apply
 * Apply for leave with race-condition check and year-splits
 */
router.post(
  '/apply',
  authenticateJWT,
  [
    body('leaveType').isIn(['CASUAL', 'SICK', 'EARNED', 'MATERNITY_PATERNITY', 'UNPAID']),
    body('startDate').isISO8601(),
    body('endDate').isISO8601()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { leaveType, startDate, endDate, reason, halfDay, halfDaySession } = req.body;
    const employeeId = req.user.id;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) {
      return res.status(400).json({ message: 'Start date cannot be after end date.' });
    }

    try {
      // 1. Overlapping leave requests check
      const overlaps = await prisma.leaveRequest.findFirst({
        where: {
          employeeId,
          status: { in: ['PENDING', 'APPROVED'] },
          startDate: { lte: end },
          endDate: { gte: start }
        }
      });

      if (overlaps) {
        return res.status(400).json({
          message: `Overlapping leave request found (ID: ${overlaps.id}) from ${overlaps.startDate.toISOString().split('T')[0]} to ${overlaps.endDate.toISOString().split('T')[0]}.`
        });
      }

      // 2. Calculate net leave days (excluding holidays & weekends)
      let leaveDays = calculateNetLeaveDays(start, end);
      if (leaveDays === 0) {
        return res.status(400).json({ message: 'Selected date range contains no working days (holidays or weekends).' });
      }

      if (halfDay) {
        leaveDays = 0.5;
      }

      // 3. Regularization Request check (leave applied for past date)
      const today = startOfDay(new Date());
      const isPastDate = isBefore(start, today);
      const isRegularization = isPastDate;

      if (isRegularization && !reason) {
        return res.status(400).json({ message: 'A reason is required for past-dated leave regularization requests.' });
      }

      // 4. Resolve Manager / Escalated Approver
      const empProfile = await EmployeeProfile.findOne({ employeeId });
      if (!empProfile) {
        return res.status(400).json({ message: 'Employee profile not found.' });
      }

      const approverId = await resolveApproverChain(empProfile.managerId);

      // 5. Split leave across years if it spans calendar boundary
      const yearSplits = splitLeaveByYear(start, end);

      // 6. DB Transaction to prevent negative balance race conditions
      const result = await prisma.$transaction(async (tx) => {
        // Verify balance for each year
        for (const split of yearSplits) {
          const balance = await tx.leaveBalance.findUnique({
            where: {
              employeeId_leaveType_year: {
                employeeId,
                leaveType,
                year: split.year
              }
            }
          });

          // Unpaid leaves don't require positive balance
          if (leaveType !== 'UNPAID') {
            const currentBalance = balance ? (balance.allocated - balance.used - balance.pending) : 0;
            const requestedShare = halfDay ? 0.5 : (split.days * (leaveDays / (differenceInDays(end, start) + 1)));
            
            if (currentBalance < requestedShare) {
              throw new Error(`Insufficient leave balance for year ${split.year}. Available: ${currentBalance}, Requested: ${requestedShare}`);
            }

            // Lock and increment pending balance
            if (balance) {
              await tx.leaveBalance.update({
                where: { id: balance.id },
                data: { pending: { increment: requestedShare } }
              });
            } else {
              // Create a default balance if none exists
              await tx.leaveBalance.create({
                data: {
                  employeeId,
                  leaveType,
                  year: split.year,
                  allocated: 12.0, // Default allowance
                  used: 0.0,
                  pending: requestedShare
                }
              });
            }
          }
        }

        // Create the Leave Request record
        return await tx.leaveRequest.create({
          data: {
            employeeId,
            leaveType,
            startDate: start,
            endDate: end,
            totalDays: leaveDays,
            status: 'PENDING',
            approverId,
            reason,
            halfDay,
            halfDaySession,
            version: 1
          }
        });
      });

      return res.status(201).json({
        message: isRegularization
          ? 'Regularization request submitted and queued for backdated audit trail.'
          : 'Leave request submitted successfully.',
        leaveRequest: result
      });

    } catch (error) {
      console.error('Apply leave error:', error.message);
      return res.status(400).json({ message: error.message || 'Failed to submit leave request.' });
    }
  }
);

/**
 * POST /leave/approve/:id
 * Optimistic locking approve/reject action
 */
router.post(
  '/approve/:id',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN', 'SENIOR_MANAGER'),
  [
    body('status').isIn(['APPROVED', 'REJECTED']),
    body('version').isInt() // Forces client to supply read version
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, version } = req.body;
    const approverId = req.user.id;

    try {
      // 1. Fetch Request
      const leaveReq = await prisma.leaveRequest.findUnique({
        where: { id }
      });

      if (!leaveReq) {
        return res.status(404).json({ message: 'Leave request not found.' });
      }

      if (leaveReq.status !== 'PENDING') {
        return res.status(400).json({ message: `Leave request has already been ${leaveReq.status}.` });
      }

      // Security: Only the assigned approver or Management Admin can action this request
      if (leaveReq.approverId !== approverId && req.user.role !== 'MANAGEMENT_ADMIN') {
        return res.status(403).json({ message: 'You are not the designated approver for this request.' });
      }

      // 2. Perform transaction incorporating Optimistic Locking (where version matches)
      const updatedRequest = await prisma.$transaction(async (tx) => {
        // Attempt to update status. Matching version ensures no concurrent edits succeeded.
        const rowsAffected = await tx.leaveRequest.updateMany({
          where: { id, version },
          data: {
            status,
            version: { increment: 1 },
            approverId // Record who actually actioned it in case of delegation/admin override
          }
        });

        if (rowsAffected.count === 0) {
          throw new Error('VERSION_CONFLICT');
        }

        // 3. Update LeaveBalance numbers
        const yearSplits = splitLeaveByYear(leaveReq.startDate, leaveReq.endDate);
        const leaveDays = leaveReq.totalDays;
        
        for (const split of yearSplits) {
          const requestedShare = leaveReq.halfDay ? 0.5 : (split.days * (leaveDays / (differenceInDays(leaveReq.endDate, leaveReq.startDate) + 1)));

          const balance = await tx.leaveBalance.findUnique({
            where: {
              employeeId_leaveType_year: {
                employeeId: leaveReq.employeeId,
                leaveType: leaveReq.leaveType,
                year: split.year
              }
            }
          });

          if (balance && leaveReq.leaveType !== 'UNPAID') {
            if (status === 'APPROVED') {
              // Deduct from pending, add to used
              await tx.leaveBalance.update({
                where: { id: balance.id },
                data: {
                  pending: { decrement: requestedShare },
                  used: { increment: requestedShare }
                }
              });
            } else {
              // Reject: return pending back to pool
              await tx.leaveBalance.update({
                where: { id: balance.id },
                data: {
                  pending: { decrement: requestedShare }
                }
              });
            }
          }
        }

        // Return updated request
        return await tx.leaveRequest.findUnique({ where: { id } });
      });

      return res.status(200).json({
        message: `Leave request successfully ${status.toLowerCase()}.`,
        leaveRequest: updatedRequest
      });

    } catch (error) {
      if (error.message === 'VERSION_CONFLICT') {
        return res.status(409).json({
          message: 'Conflict detected. This leave request has already been updated by another coordinator. Please refresh.'
        });
      }
      console.error('Approve leave error:', error.message);
      return res.status(500).json({ message: 'Internal server error processing approval.' });
    }
  }
);

/**
 * GET /leave/list
 * Fetch leave requests (for employee to view their own, or admin/manager to view relevant ones)
 */
router.get('/list', authenticateJWT, async (req, res) => {
  try {
    let leaves;
    if (req.user.role === 'MANAGEMENT_ADMIN') {
      leaves = await prisma.leaveRequest.findMany({
        orderBy: { createdAt: 'desc' }
      });
    } else if (req.user.role === 'SENIOR_MANAGER') {
      leaves = await prisma.leaveRequest.findMany({
        where: {
          OR: [
            { employeeId: req.user.id },
            { approverId: req.user.id }
          ]
        },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      leaves = await prisma.leaveRequest.findMany({
        where: { employeeId: req.user.id },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Resolve employee names
    const employeeIds = [...new Set(leaves.map(l => l.employeeId))];
    const profiles = await EmployeeProfile.find({ employeeId: { $in: employeeIds } });
    const profileMap = profiles.reduce((acc, p) => {
      acc[p.employeeId] = `${p.firstName} ${p.lastName}`;
      return acc;
    }, {});

    const enrichedLeaves = leaves.map(l => ({
      ...l,
      employeeName: profileMap[l.employeeId] || 'Unknown Employee',
      startDate: l.startDate.toISOString().split('T')[0],
      endDate: l.endDate.toISOString().split('T')[0]
    }));

    return res.status(200).json(enrichedLeaves);
  } catch (error) {
    console.error('List leaves error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching leaves.' });
  }
});

/**
 * GET /leave/pending
 * Fetch pending leave requests for approver/admin
 */
router.get('/pending', authenticateJWT, async (req, res) => {
  try {
    let leaves;
    if (req.user.role === 'MANAGEMENT_ADMIN') {
      leaves = await prisma.leaveRequest.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      leaves = await prisma.leaveRequest.findMany({
        where: { status: 'PENDING', approverId: req.user.id },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Resolve employee names
    const employeeIds = [...new Set(leaves.map(l => l.employeeId))];
    const profiles = await EmployeeProfile.find({ employeeId: { $in: employeeIds } });
    const profileMap = profiles.reduce((acc, p) => {
      acc[p.employeeId] = `${p.firstName} ${p.lastName}`;
      return acc;
    }, {});

    const enrichedLeaves = leaves.map(l => ({
      id: l.id,
      employeeId: l.employeeId,
      name: profileMap[l.employeeId] || 'Unknown Employee',
      leaveType: l.leaveType,
      startDate: l.startDate.toISOString().split('T')[0],
      endDate: l.endDate.toISOString().split('T')[0],
      totalDays: l.totalDays,
      reason: l.reason,
      version: l.version
    }));

    return res.status(200).json(enrichedLeaves);
  } catch (error) {
    console.error('Pending leaves error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching pending leaves.' });
  }
});

module.exports = router;
