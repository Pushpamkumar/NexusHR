const { calculatePF, calculatePT, calculateTDS, calculateGratuity, prorateSalary, splitLeaveByYear } = require('../src/utils/hrMath');

describe('HR Mathematics and Compliance Calculations Suite', () => {
  
  // 1. PF Calculations
  describe('Provident Fund (EPFO India Rules)', () => {
    test('Should calculate correct EPF and EPS shares under the INR 15,000 threshold cap', () => {
      const basic = 12000; // Under 15k cap
      const pf = calculatePF(basic, { capAtThreshold: true });
      
      expect(pf.employeeShare).toBe(Math.round(12000 * 0.12)); // 1440
      expect(pf.employerShare).toBe(Math.round(12000 * 0.12)); // 1440
      expect(pf.epsShare).toBe(Math.round(12000 * 0.0833));   // 1000
      expect(pf.epfShare).toBe(1440 - 1000);                   // 440
    });

    test('Should cap PF bases at INR 15,000 if configured', () => {
      const basic = 25000; // Above 15k cap
      const pf = calculatePF(basic, { capAtThreshold: true });

      expect(pf.employeeShare).toBe(1800); // 12% of 15000
      expect(pf.employerShare).toBe(1800); // 12% of 15000
      expect(pf.epsShare).toBe(1250);     // 8.33% of 15000 (capped at 1250)
      expect(pf.epfShare).toBe(1800 - 1250); // 550
    });

    test('Should compute PF on actual basic if cap is disabled', () => {
      const basic = 20000;
      const pf = calculatePF(basic, { capAtThreshold: false });

      expect(pf.employeeShare).toBe(2400); // 12% of 20000
      expect(pf.employerShare).toBe(2400);
      expect(pf.epsShare).toBe(1250);     // EPS always caps basic basis at 15000
      expect(pf.epfShare).toBe(2400 - 1250); // 1150
    });

    test('Should return zero values if basic salary is zero or negative', () => {
      const pf = calculatePF(0);
      expect(pf.employeeShare).toBe(0);
      expect(pf.employerShare).toBe(0);
    });
  });

  // 2. PT Slabs
  describe('Professional Tax (PT) Slabs', () => {
    test('Karnataka PT rule: INR 200 if gross > 25,000, else nil', () => {
      expect(calculatePT(20000, 'KARNATAKA')).toBe(0);
      expect(calculatePT(30000, 'KARNATAKA')).toBe(200);
    });

    test('Maharashtra PT rule: Slab based calculations', () => {
      expect(calculatePT(7000, 'MAHARASHTRA')).toBe(0);
      expect(calculatePT(8500, 'MAHARASHTRA')).toBe(175);
      expect(calculatePT(15000, 'MAHARASHTRA')).toBe(200);
    });

    test('Tamil Nadu PT rule: Slab based calculations', () => {
      expect(calculatePT(2000, 'TAMIL NADU')).toBe(0);
      expect(calculatePT(6000, 'TAMIL NADU')).toBe(60);
      expect(calculatePT(12000, 'TAMIL NADU')).toBe(171);
      expect(calculatePT(20000, 'TAMIL NADU')).toBe(208);
    });
  });

  // 3. TDS calculations
  describe('Tax Deducted at Source (TDS) Indian New Tax Regime', () => {
    test('Income below 7,00,000 should result in Nil tax due to rebate', () => {
      const taxData = calculateTDS(700000); // Standard deduction 75k reduces taxable to 6.25L -> Rebate active
      expect(taxData.annualTax).toBe(0);
    });

    test('Income above rebate threshold should compute slab-based tax with cess', () => {
      // Gross: 12,00,000 -> Taxable: 11,25,000 (after 75k standard deduction)
      // Slabs:
      // 0 to 3L: Nil
      // 3L to 6L: 5% of 3L = 15,000
      // 6L to 9L: 10% of 3L = 30,000
      // 9L to 11.25L: 15% of 2.25L = 33,750
      // Base tax = 15000 + 30000 + 33750 = 78,750
      // Cess = 4% of 78,750 = 3,150
      // Total annual tax = 78,750 + 3,150 = 81,900
      // Monthly tax = 81,900 / 12 = 6,825
      const taxData = calculateTDS(1200000);
      expect(taxData.taxableIncome).toBe(1125000);
      expect(taxData.annualTax).toBe(81900);
      expect(taxData.monthlyTax).toBe(6825);
    });
  });

  // 4. Gratuity calculations
  describe('Payment of Gratuity Act 1972', () => {
    test('Should deny eligibility if tenure is less than 5 years', () => {
      const gratuity = calculateGratuity(50000, '2023-01-01', '2026-01-01'); // 3 years
      expect(gratuity.eligible).toBe(false);
      expect(gratuity.amount).toBe(0);
    });

    test('Should calculate correct gratuity for 5+ completed years of service', () => {
      // 5 years service: 50,000 basic * (15/26) * 5 completed years = 144,231
      const gratuity = calculateGratuity(50000, '2020-01-01', '2025-01-02');
      expect(gratuity.eligible).toBe(true);
      expect(gratuity.tenureYears).toBe(5);
      expect(gratuity.amount).toBe(144231);
    });
  });

  // 5. Salary proration
  describe('Salary Proration and Loss of Pay (LOP)', () => {
    test('Should calculate basic proration factor for mid-month joining', () => {
      // Joined June 16, 2026 (30 days total). Worked: 15 days active.
      const proration = prorateSalary(60000, 2026, 6, '2026-06-16', null, 0);
      expect(proration.daysInMonth).toBe(30);
      expect(proration.activeDays).toBe(15);
      expect(proration.prorationFactor).toBe(0.5);
      expect(proration.proratedGross).toBe(30000);
      expect(proration.lopDeduction).toBe(0);
    });

    test('Should apply Loss of Pay (LOP) days deductions', () => {
      // June (30 days). No mid-month join/exit. LOP: 5 days.
      const proration = prorateSalary(60000, 2026, 6, null, null, 5);
      expect(proration.payableDays).toBe(25);
      expect(proration.prorationFactor).toBe(25/30);
      expect(proration.proratedGross).toBe(50000); // 60000 * 25/30
      expect(proration.lopDeduction).toBe(10000);  // 60000 * 5/30
    });
  });

  // 6. Leave Spanning splits
  describe('Spanned Leave Splits', () => {
    test('Should return single year split if leave does not span calendar boundary', () => {
      const splits = splitLeaveByYear('2026-06-01', '2026-06-05');
      expect(splits.length).toBe(1);
      expect(splits[0]).toEqual({ year: 2026, days: 5 });
    });

    test('Should split leave days accurately when spanning year boundary', () => {
      // Dec 30, 2025 to Jan 2, 2026 -> 2 days in 2025, 2 days in 2026
      const splits = splitLeaveByYear('2025-12-30', '2026-01-02');
      expect(splits.length).toBe(2);
      expect(splits[0]).toEqual({ year: 2025, days: 2 });
      expect(splits[1]).toEqual({ year: 2026, days: 2 });
    });
  });

});
