const PDFDocument = require('pdfkit');

/**
 * Generates a styled payslip PDF stream
 */
const generatePayslipPDF = (payroll, employeeProfile, stream) => {
  const doc = new PDFDocument({ margin: 50 });

  // Pipe to write stream (network response or file)
  doc.pipe(stream);

  // Styling Constants
  const primaryColor = '#4F46E5'; // Indigo-600
  const textColor = '#1F2937'; // Zinc-800
  const secondaryColor = '#4B5563'; // Zinc-600
  const borderColor = '#E5E7EB'; // Zinc-200

  // 1. HEADER (Company Logo and Metadata)
  doc
    .fillColor(primaryColor)
    .font('Helvetica-Bold')
    .fontSize(24)
    .text('NEXUS HRMS', 50, 50);

  doc
    .fillColor(secondaryColor)
    .font('Helvetica')
    .fontSize(10)
    .text('FWC IT Services - Next-Gen HR Platform', 50, 75);

  doc
    .fillColor(textColor)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('SALARY SLIP / PAYSLIP', 400, 50, { align: 'right' });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  doc
    .fillColor(secondaryColor)
    .font('Helvetica')
    .fontSize(10)
    .text(`Pay Period: ${monthNames[payroll.month - 1]} ${payroll.year}`, 400, 68, { align: 'right' })
    .text(`Fiscal Year: ${payroll.fiscalYear}`, 400, 82, { align: 'right' });

  // Divider Line
  doc
    .moveTo(50, 105)
    .lineTo(560, 105)
    .strokeColor(borderColor)
    .lineWidth(1)
    .stroke();

  // 2. EMPLOYEE DETAILS
  doc
    .fillColor(textColor)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Employee Information', 50, 120);

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(secondaryColor)
    .text(`Name: ${employeeProfile.firstName} ${employeeProfile.lastName}`, 50, 140)
    .text(`Employee ID: ${payroll.employeeId}`, 50, 155)
    .text(`Department: ${employeeProfile.department || 'N/A'}`, 50, 170)
    .text(`Designation: Employee`, 50, 185);

  const bank = payroll.bankSnapshot || employeeProfile.bankDetails || {};
  doc
    .text(`Bank Account: ${bank.accountNumber || 'N/A'}`, 300, 140)
    .text(`Bank Name: ${bank.bankName || 'N/A'}`, 300, 155)
    .text(`IFSC Code: ${bank.ifscCode || 'N/A'}`, 300, 170)
    .text(`PAN: ${employeeProfile.pan || 'N/A'}`, 300, 185);

  // Divider Line
  doc
    .moveTo(50, 205)
    .lineTo(560, 205)
    .strokeColor(borderColor)
    .stroke();

  // 3. FINANCIAL SUMMARY TABLES (Earnings vs Deductions)
  doc
    .fillColor(textColor)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Earnings', 50, 220)
    .text('Deductions', 300, 220);

  // Grid background
  doc
    .rect(50, 235, 240, 20)
    .fill('#F9FAFB');
  doc
    .rect(300, 235, 260, 20)
    .fill('#F9FAFB');

  doc
    .fillColor(textColor)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Component', 55, 241)
    .text('Amount (INR)', 190, 241, { align: 'right', width: 90 })
    .text('Component', 305, 241)
    .text('Amount (INR)', 460, 241, { align: 'right', width: 90 });

  // Earnings columns data
  const earnings = [
    { label: 'Basic Salary', val: payroll.basicSalary },
    { label: 'HRA (House Rent Allow.)', val: payroll.hra },
    { label: 'Dearness Allowance (DA)', val: payroll.da },
    { label: 'Special Allowances', val: payroll.allowances },
  ];

  const deductions = [
    { label: 'Provident Fund (EPF)', val: payroll.pfEmployee },
    { label: 'Professional Tax (PT)', val: payroll.pt },
    { label: 'TDS (Income Tax)', val: payroll.tds },
    { label: 'Loss of Pay (LOP)', val: payroll.lopDeductions }
  ];

  let y = 260;
  for (let i = 0; i < Math.max(earnings.length, deductions.length); i++) {
    doc.font('Helvetica').fontSize(9).fillColor(textColor);
    
    if (earnings[i]) {
      doc.text(earnings[i].label, 55, y);
      doc.text(earnings[i].val.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 190, y, { align: 'right', width: 90 });
    }
    
    if (deductions[i]) {
      doc.text(deductions[i].label, 305, y);
      doc.text(deductions[i].val.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 460, y, { align: 'right', width: 90 });
    }
    
    y += 18;
  }

  // Divider Line
  doc
    .moveTo(50, y + 5)
    .lineTo(560, y + 5)
    .strokeColor(borderColor)
    .stroke();

  y += 15;

  // 4. TOTALS
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Gross Earnings:', 55, y)
    .text(payroll.grossPay.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 190, y, { align: 'right', width: 90 });

  const totalDeductions = payroll.pfEmployee + payroll.pt + payroll.tds + payroll.lopDeductions;
  doc
    .text('Total Deductions:', 305, y)
    .text(totalDeductions.toLocaleString('en-IN', { minimumFractionDigits: 2 }), 460, y, { align: 'right', width: 90 });

  y += 25;

  // Net Pay Panel
  doc
    .rect(50, y, 510, 35)
    .fill('#EEF2F6');

  doc
    .fillColor(primaryColor)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('NET TAKE-HOME PAY:', 65, y + 12);

  doc
    .fontSize(13)
    .text(`INR ${payroll.netPay.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 380, y + 10, { align: 'right', width: 170 });

  y += 55;

  // 5. EMPLOYER CONTRIBUTION DETAILS
  doc
    .fillColor(textColor)
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('Employer Contributions (For Reference Only):', 50, y);

  y += 15;
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(secondaryColor)
    .text(`EPF Share (3.67%): INR ${payroll.pfEmployer - payroll.epsEmployer}`, 50, y)
    .text(`EPS Pension Share (8.33%): INR ${payroll.epsEmployer}`, 220, y)
    .text(`Total Employer PF Contribution (12%): INR ${payroll.pfEmployer}`, 400, y);

  y += 35;

  // 6. SIGNATURE BLOCK
  doc
    .fillColor(secondaryColor)
    .fontSize(8)
    .text('This is a system-generated payslip and does not require a physical signature.', 50, y, { align: 'center' });

  doc.end();
};

module.exports = { generatePayslipPDF };
