const { differenceInDays, differenceInYears, getDaysInMonth, startOfMonth, endOfMonth, isWithinInterval } = require('date-fns');

/**
 * Calculates Provident Fund (PF) contributions according to EPFO (India) rules.
 * Standard employee: 12% of Basic + DA.
 * Standard employer: 12% of Basic + DA.
 * Employer contribution is split: 8.33% goes to Employees' Pension Scheme (EPS), and 3.67% to EPF.
 * Standard EPFO cap on basic salary for mandatory PF is ₹15,000/month.
 */
const calculatePF = (basicSalary, options = { capAtThreshold: true }) => {
  const threshold = 15000;
  const pfBasis = (options.capAtThreshold && basicSalary > threshold) ? threshold : basicSalary;

  if (pfBasis <= 0) {
    return { employeeShare: 0, employerShare: 0, epsShare: 0, epfShare: 0 };
  }

  const employeeShare = Math.round(pfBasis * 0.12);
  
  // Employer split:
  // EPS is capped at 8.33% of ₹15,000 = ₹1,250
  const epsBasis = basicSalary > threshold ? threshold : basicSalary;
  const epsShare = Math.round(epsBasis * 0.0833);
  const totalEmployerShare = Math.round(pfBasis * 0.12);
  const epfShare = totalEmployerShare - epsShare; // The remainder goes to EPF

  return {
    employeeShare,
    employerShare: totalEmployerShare,
    epsShare,
    epfShare
  };
};

/**
 * Calculates state-wise Professional Tax (PT) for India.
 * Supporting: Karnataka, Maharashtra, Tamil Nadu, and default/none.
 */
const calculatePT = (grossSalary, state = 'KARNATAKA') => {
  if (grossSalary <= 0) return 0;

  const cleanState = state.toUpperCase().trim();

  switch (cleanState) {
    case 'KARNATAKA':
      // Karnataka: ₹200 for gross salary > ₹25,000
      return grossSalary > 25000 ? 200 : 0;

    case 'MAHARASHTRA':
      // Maharashtra slabs:
      // Up to ₹7,500: Nil
      // ₹7,501 to ₹10,000: ₹175
      // Above ₹10,000: ₹200 (Note: Feb is ₹250, we default to ₹200 for normal calculations)
      if (grossSalary <= 7500) return 0;
      if (grossSalary <= 10000) return 175;
      return 200;

    case 'TAMIL NADU':
      // Tamil Nadu (half-yearly typically, but monthly equivalent):
      // Monthly equivalent:
      if (grossSalary <= 3000) return 0;
      if (grossSalary <= 5000) return 20;
      if (grossSalary <= 7500) return 60;
      if (grossSalary <= 10000) return 115;
      if (grossSalary <= 12500) return 171;
      return 208; // Capped monthly PT

    default:
      // Fallback: standard default if no PT table matches
      return grossSalary > 15000 ? 150 : 0;
  }
};

/**
 * Calculates Tax Deducted at Source (TDS) under the Indian New Tax Regime (Section 115BAC).
 * Standard Deduction: ₹75,000
 * Rebate under 87A: Nil tax if total taxable income <= ₹7,00,000
 */
const calculateTDS = (annualGrossSalary, investmentDeclarations = 0) => {
  const standardDeduction = 75000;
  // Deductions allowed under new regime (Standard Deduction + specific exemptions)
  const taxableIncome = Math.max(0, annualGrossSalary - standardDeduction - investmentDeclarations);

  // Rebate eligibility: Taxable income up to ₹7,00,000 results in ₹0 tax.
  if (taxableIncome <= 700000) {
    return { annualTax: 0, monthlyTax: 0, taxableIncome };
  }

  // Slabs for New Tax Regime (FY 2025-26):
  // Up to ₹3,00,000: Nil
  // ₹3,00,001 to ₹6,00,000: 5%
  // ₹6,00,001 to ₹9,00,000: 10%
  // ₹9,00,001 to ₹12,00,000: 15%
  // ₹12,00,001 to ₹15,00,000: 20%
  // Above ₹15,00,000: 30%
  let tax = 0;

  if (taxableIncome > 1500000) {
    tax += (taxableIncome - 1500000) * 0.30;
    tax += 300000 * 0.20; // 12L to 15L (20%)
    tax += 300000 * 0.15; // 9L to 12L (15%)
    tax += 300000 * 0.10; // 6L to 9L (10%)
    tax += 300000 * 0.05; // 3L to 6L (5%)
  } else if (taxableIncome > 1200000) {
    tax += (taxableIncome - 1200000) * 0.20;
    tax += 300000 * 0.15;
    tax += 300000 * 0.10;
    tax += 300000 * 0.05;
  } else if (taxableIncome > 900000) {
    tax += (taxableIncome - 900000) * 0.15;
    tax += 300000 * 0.10;
    tax += 300000 * 0.05;
  } else if (taxableIncome > 600000) {
    tax += (taxableIncome - 600000) * 0.10;
    tax += 300000 * 0.05;
  } else if (taxableIncome > 300000) {
    tax += (taxableIncome - 300000) * 0.05;
  }

  // 4% Health & Education Cess
  const cess = tax * 0.04;
  const annualTax = Math.round(tax + cess);
  const monthlyTax = Math.round(annualTax / 12);

  return {
    annualTax,
    monthlyTax,
    taxableIncome
  };
};

/**
 * Calculates Gratuity payment according to Payment of Gratuity Act 1972.
 * Eligible: Tenure >= 5 years (except in death/disablement).
 * Gratuity = Last Drawn Basic * (15 / 26) * Completed Years.
 */
const calculateGratuity = (lastBasicSalary, joiningDate, exitDate) => {
  const join = new Date(joiningDate);
  const exit = new Date(exitDate);
  
  // Calculate completed years of service
  const years = differenceInYears(exit, join);
  
  if (years < 5) {
    return { eligible: false, amount: 0, tenureYears: years };
  }

  // Gratuity calculation: (Basic + DA) * 15/26 * completed years
  const amount = Math.round(lastBasicSalary * (15 / 26) * years);

  return {
    eligible: true,
    amount,
    tenureYears: years
  };
};

/**
 * Prorates monthly salary based on joining date, exit date, and Loss of Pay (LOP) days.
 */
const prorateSalary = (monthlyGross, year, month, joiningDate = null, exitDate = null, lopDays = 0) => {
  const daysInMonth = getDaysInMonth(new Date(year, month - 1));
  const monthStart = startOfMonth(new Date(year, month - 1));
  const monthEnd = endOfMonth(new Date(year, month - 1));

  let activeDays = daysInMonth;

  // Handle mid-month joining
  if (joiningDate) {
    const join = new Date(joiningDate);
    if (isWithinInterval(join, { start: monthStart, end: monthEnd })) {
      // Days worked in the joining month = end of month - joining date + 1
      activeDays = differenceInDays(monthEnd, join) + 1;
    }
  }

  // Handle mid-month exit
  if (exitDate) {
    const exit = new Date(exitDate);
    if (isWithinInterval(exit, { start: monthStart, end: monthEnd })) {
      // Days worked in the exiting month = exit date - start of month + 1
      const workedDays = differenceInDays(exit, monthStart) + 1;
      // If employee joined and left in the same month
      if (joiningDate) {
        const join = new Date(joiningDate);
        if (isWithinInterval(join, { start: monthStart, end: monthEnd })) {
          activeDays = differenceInDays(exit, join) + 1;
        } else {
          activeDays = workedDays;
        }
      } else {
        activeDays = workedDays;
      }
    }
  }

  // Deduct Loss of Pay (LOP) days
  const payableDays = Math.max(0, activeDays - lopDays);
  
  // Calculate proration factor
  const prorationFactor = payableDays / daysInMonth;
  const proratedGross = Math.round(monthlyGross * prorationFactor);
  const lopDeduction = Math.round(monthlyGross * (lopDays / daysInMonth));

  return {
    daysInMonth,
    activeDays,
    payableDays,
    prorationFactor,
    proratedGross,
    lopDeduction
  };
};

/**
 * Splits a leave request spanning two calendar years (e.g. Dec 30 - Jan 2).
 * Returns how many days belong to year N vs year N+1.
 */
const splitLeaveByYear = (startDateStr, endDateStr) => {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();

  if (startYear === endYear) {
    // Entirely within one year
    const days = differenceInDays(end, start) + 1;
    return [{ year: startYear, days }];
  }

  // Spans years
  const results = [];
  
  // Year 1: from start date to Dec 31
  const endOfYear1 = new Date(Date.UTC(startYear, 11, 31, 23, 59, 59));
  const daysYear1 = differenceInDays(endOfYear1, start) + 1;
  results.push({ year: startYear, days: daysYear1 });

  // Year 2: from Jan 1 to end date
  const startOfYear2 = new Date(Date.UTC(endYear, 0, 1, 0, 0, 0));
  const daysYear2 = differenceInDays(end, startOfYear2) + 1;
  results.push({ year: endYear, days: daysYear2 });

  return results;
};

module.exports = {
  calculatePF,
  calculatePT,
  calculateTDS,
  calculateGratuity,
  prorateSalary,
  splitLeaveByYear
};
