const Queue = require('bull');
const { prisma } = require('../config/db');
const { EmployeeProfile } = require('../models');
const { calculatePF, calculatePT, calculateTDS, prorateSalary } = require('../utils/hrMath');
const redisClient = require('../config/redis');

// Initialize the Bull Queue for Payroll
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const payrollQueue = new Queue('payroll-queue', redisUrl);

// Worker Process
payrollQueue.process(async (job) => {
  const { month, year, fiscalYear, employeeIds, salaryConfigMap } = job.data;
  
  let processedCount = 0;
  const errorsList = [];
  const total = employeeIds.length;

  console.log(`Starting payroll batch job ${job.id} for ${total} employees.`);

  for (const empId of employeeIds) {
    try {
      // 1. Redis Lock to prevent concurrent processing of the same user in different queues
      const lockKey = `lock:payroll:${empId}:${month}:${year}`;
      // Acquire lock for 30 seconds
      const acquired = await redisClient.set(lockKey, 'locked', { EX: 30, NX: true });
      if (!acquired) {
        errorsList.push({ employeeId: empId, error: 'Payroll lock already active for this employee. Skipping.' });
        continue;
      }

      // 2. Fetch employee profiles from MongoDB
      const profile = await EmployeeProfile.findOne({ employeeId: empId });
      if (!profile) {
        await redisClient.del(lockKey);
        errorsList.push({ employeeId: empId, error: 'MongoDB profile not found.' });
        continue;
      }

      // Check if user is terminated
      if (profile.status === 'TERMINATED' && (!profile.terminationDate || profile.terminationDate.getMonth() + 1 !== month || profile.terminationDate.getFullYear() !== year)) {
        // Skip terminated employees unless it is their exit month
        await redisClient.del(lockKey);
        continue;
      }

      // 3. Get basic salary parameters (defaults if not specified)
      // Custom mapping from HR input or fallback to base defaults
      const salaryDetails = salaryConfigMap?.[empId] || {
        basicSalary: 25000,
        hra: 10000,
        da: 5000,
        allowances: 10000,
        lopDays: 0
      };

      const monthlyGrossBase = salaryDetails.basicSalary + salaryDetails.hra + salaryDetails.da + salaryDetails.allowances;

      // 4. Prorate Salary (handles mid-month join/exit and LOP)
      const proration = prorateSalary(
        monthlyGrossBase,
        year,
        month,
        profile.joiningDate,
        profile.terminationDate,
        salaryDetails.lopDays
      );

      const prorationFactor = proration.prorationFactor;
      const grossPay = proration.proratedGross;
      const lopDeductions = proration.lopDeduction;

      // Prorate base elements for calculations
      const activeBasic = Math.round(salaryDetails.basicSalary * prorationFactor);
      const activeHra = Math.round(salaryDetails.hra * prorationFactor);
      const activeDa = Math.round(salaryDetails.da * prorationFactor);
      const activeAllowances = Math.round(salaryDetails.allowances * prorationFactor);

      // Edge case: salary = 0 is valid (e.g. employee on unpaid leave entire month)
      let pf = { employeeShare: 0, employerShare: 0, epsShare: 0, epfShare: 0 };
      let pt = 0;
      let tds = { monthlyTax: 0 };

      if (grossPay > 0) {
        // 5. Calculate PF (incorporating EPFO split rules)
        pf = calculatePF(activeBasic + activeDa, { capAtThreshold: true });

        // 6. Calculate PT (State professional tax slabs, default Karnataka)
        pt = calculatePT(grossPay, profile.department === 'Finance' ? 'MAHARASHTRA' : 'KARNATAKA');

        // 7. Calculate TDS (Indian Tax Regime)
        const annualEstimate = grossPay * 12; // Simple projection
        tds = calculateTDS(annualEstimate, 0);
      }

      const totalDeductions = pf.employeeShare + pt + tds.monthlyTax + lopDeductions;
      
      // Edge Case: Negative net pay mitigation (deductions cannot exceed gross)
      let netPay = grossPay - totalDeductions;
      let recoveryNote = '';
      if (netPay < 0) {
        recoveryNote = ` Warning: Deductions (INR ${totalDeductions}) exceeded gross salary (INR ${grossPay}). Net pay set to 0. Recovery of INR ${Math.abs(netPay)} deferred to next month.`;
        netPay = 0;
      }

      // 8. Prepare Idempotency check and Bank details snapshot
      const idempotencyKey = `PAYROLL_${empId}_${month}_${year}`;
      const bankSnapshot = {
        accountNumber: profile.bankDetails?.accountNumber || 'N/A',
        ifscCode: profile.bankDetails?.ifscCode || 'N/A',
        bankName: profile.bankDetails?.bankName || 'N/A'
      };

      // 9. Write record into PostgreSQL (Neon DB) inside transaction to assert unique constraints
      await prisma.payroll.create({
        data: {
          employeeId: empId,
          month,
          year,
          fiscalYear,
          basicSalary: activeBasic,
          hra: activeHra,
          da: activeDa,
          allowances: activeAllowances,
          pfEmployer: pf.employerShare,
          pfEmployee: pf.employeeShare,
          epsEmployer: pf.epsShare,
          esi: 0, // Mock ESI contribution
          pt,
          tds: tds.monthlyTax,
          lopDeductions,
          grossPay,
          netPay,
          status: 'DRAFT',
          bankSnapshot,
          idempotencyKey,
          auditTrail: `Processed automatically via Bull batch processing.${recoveryNote}`
        }
      });

      // Release Lock
      await redisClient.del(lockKey);
      processedCount++;
    } catch (err) {
      errorsList.push({ employeeId: empId, error: err.message });
      console.error(`Error processing payroll for ${empId}:`, err.message);
    }

    // Report Progress in Job
    const progressPercent = Math.round(((processedCount + errorsList.length) / total) * 100);
    await job.progress(progressPercent);
  }

  // Update Status in Redis for dashboard status endpoints
  const statusKey = `payroll_run:${job.id}`;
  await redisClient.setEx(statusKey, 24 * 60 * 60, JSON.stringify({
    jobId: job.id,
    month,
    year,
    totalCount: total,
    successCount: processedCount,
    failureCount: errorsList.length,
    errors: errorsList,
    status: errorsList.length === total ? 'FAILED' : errorsList.length > 0 ? 'PARTIAL' : 'COMPLETED',
    timestamp: new Date().toISOString()
  }));

  console.log(`Payroll batch job ${job.id} completed. Success: ${processedCount}, Failures: ${errorsList.length}`);
  return { successCount: processedCount, failureCount: errorsList.length };
});

module.exports = payrollQueue;
