const express = require('express');
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const { JobPosting, CandidateApplication, EmployeeProfile } = require('../models');
const { prisma } = require('../config/db');

const router = express.Router();

// 1. GET /jobs - list all jobs
router.get('/jobs', authenticateJWT, async (req, res) => {
  try {
    const jobs = await JobPosting.find({}).sort({ createdAt: -1 });
    return res.status(200).json(jobs);
  } catch (error) {
    console.error('Fetch jobs error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching jobs.' });
  }
});

// 2. POST /jobs - create new job posting
router.post('/jobs', authenticateJWT, authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'), async (req, res) => {
  const { title, department, description, requirements, minSalary, maxSalary } = req.body;
  if (!title || !department || !description) {
    return res.status(400).json({ message: 'Title, department, and description are required.' });
  }

  try {
    const job = await JobPosting.create({
      title,
      department,
      description,
      requirements: Array.isArray(requirements) ? requirements : requirements ? requirements.split(',').map(r => r.trim()) : [],
      salaryRange: {
        min: minSalary ? parseFloat(minSalary) : 0,
        max: maxSalary ? parseFloat(maxSalary) : 0,
        currency: 'INR'
      },
      status: 'ACTIVE'
    });
    return res.status(201).json(job);
  } catch (error) {
    console.error('Create job error:', error.message);
    return res.status(500).json({ message: 'Internal server error creating job.' });
  }
});

// 3. GET /candidates - list all candidate applications
router.get('/candidates', authenticateJWT, async (req, res) => {
  try {
    const candidates = await CandidateApplication.find({}).sort({ createdAt: -1 });
    return res.status(200).json(candidates);
  } catch (error) {
    console.error('Fetch candidates error:', error.message);
    return res.status(500).json({ message: 'Internal server error fetching candidates.' });
  }
});

// 4. POST /candidates - create a candidate application
router.post('/candidates', authenticateJWT, authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'), async (req, res) => {
  const { jobId, email, phone, fullName, resumeUrl, aiScore, aiFeedback } = req.body;
  if (!jobId || !email || !phone || !fullName || !resumeUrl) {
    return res.status(400).json({ message: 'jobId, email, phone, fullName, and resumeUrl are required.' });
  }

  try {
    const candidate = await CandidateApplication.create({
      jobId,
      email,
      phone,
      fullName,
      resumeUrl,
      aiScore: aiScore || { overall: 75, skills: 75, experience: 70, education: 80 },
      aiFeedback: aiFeedback || 'Candidate application manually registered.',
      status: 'APPLIED'
    });
    return res.status(201).json(candidate);
  } catch (error) {
    console.error('Create candidate error:', error.message);
    return res.status(500).json({ message: 'Internal server error creating candidate.' });
  }
});

// 5. PUT /candidates/:id/status - update status or schedule interview
router.put('/candidates/:id/status', authenticateJWT, authorizeRoles('MANAGEMENT_ADMIN', 'HR_RECRUITER'), async (req, res) => {
  const { id } = req.params;
  const { status, hrRejectionReason, interviewSchedule } = req.body;

  try {
    const candidate = await CandidateApplication.findById(id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    if (status) candidate.status = status;
    if (hrRejectionReason !== undefined) candidate.hrRejectionReason = hrRejectionReason;
    if (interviewSchedule) {
      candidate.interviewSchedule = {
        dateTime: interviewSchedule.dateTime ? new Date(interviewSchedule.dateTime) : undefined,
        meetingLink: interviewSchedule.meetingLink || 'https://meet.google.com/nexus-hrms-screening',
        interviewerId: interviewSchedule.interviewerId || req.user.id
      };
      if (!status) {
        candidate.status = 'INTERVIEWING';
      }
    }

    await candidate.save();
    return res.status(200).json(candidate);
  } catch (error) {
    console.error('Update candidate error:', error.message);
    return res.status(500).json({ message: 'Internal server error updating candidate.' });
  }
});

// 6. POST /seed-data - seed initial mock dataset
router.post('/seed-data', authenticateJWT, async (req, res) => {
  try {
    // Check if jobs already exist
    const jobCount = await JobPosting.countDocuments();
    if (jobCount > 0) {
      return res.status(200).json({ message: 'Database already has postings.' });
    }

    // Seed Job Postings
    const devOpsJob = await JobPosting.create({
      title: 'Senior DevOps Engineer',
      department: 'Engineering',
      description: 'Responsible for CI/CD automation, Kubernetes clusters, and cloud infrastructure operations.',
      requirements: ['Kubernetes', 'Terraform', 'CI/CD', 'AWS'],
      salaryRange: { min: 1800000, max: 2800000, currency: 'INR' },
      status: 'ACTIVE'
    });

    const pmJob = await JobPosting.create({
      title: 'Product Manager',
      department: 'Product',
      description: 'Owns product lifecycle roadmap, customer research, and agile sprint planning.',
      requirements: ['Agile', 'Roadmapping', 'Analytics'],
      salaryRange: { min: 1500000, max: 2400000, currency: 'INR' },
      status: 'ACTIVE'
    });

    const dsJob = await JobPosting.create({
      title: 'Data Scientist',
      department: 'Analytics',
      description: 'Build scikit-learn models, extract data intelligence, and run regression tests.',
      requirements: ['Python', 'Scikit-learn', 'SQL'],
      salaryRange: { min: 1200000, max: 2200000, currency: 'INR' },
      status: 'ACTIVE'
    });

    const uxJob = await JobPosting.create({
      title: 'UX Designer',
      department: 'Design',
      description: 'Create premium visual prototypes and smooth hover micro-animations.',
      requirements: ['Figma', 'UI/UX', 'Prototyping'],
      salaryRange: { min: 1000000, max: 1800000, currency: 'INR' },
      status: 'ACTIVE'
    });

    const financeJob = await JobPosting.create({
      title: 'Finance Analyst',
      department: 'Finance',
      description: 'Audit tax returns and perform quarterly payroll summaries.',
      requirements: ['Excel', 'Audit', 'Forecasting'],
      salaryRange: { min: 800000, max: 1400000, currency: 'INR' },
      status: 'ACTIVE'
    });

    // Seed Candidates
    await CandidateApplication.create({
      jobId: devOpsJob._id,
      fullName: 'Aryan Kapoor',
      email: 'aryan.kapoor@example.com',
      phone: '+91 99887 76655',
      resumeUrl: '/resumes/aryan_kapoor.pdf',
      aiScore: { overall: 96, skills: 98, experience: 95, education: 94 },
      aiFeedback: 'Strong candidate with deep Kubernetes and Terraform credentials from IIT Bombay.',
      status: 'SCREENING',
      interviewSchedule: {
        dateTime: new Date(new Date().setDate(new Date().getDate() + 1)), // Tomorrow
        meetingLink: 'https://meet.google.com/abc-defg-hij',
        interviewerId: req.user.id
      }
    });

    await CandidateApplication.create({
      jobId: pmJob._id,
      fullName: 'Sneha Pillai',
      email: 'sneha.pillai@example.com',
      phone: '+91 99223 34455',
      resumeUrl: '/resumes/sneha_pillai.pdf',
      aiScore: { overall: 91, skills: 90, experience: 92, education: 90 },
      aiFeedback: 'Excellent management track from IIM-A. Led roadmapping in three fintech apps.',
      status: 'INTERVIEWING',
      interviewSchedule: {
        dateTime: new Date(new Date().setDate(new Date().getDate() + 1)), // Tomorrow
        meetingLink: 'https://meet.google.com/xyz-pdqr-wxy',
        interviewerId: req.user.id
      }
    });

    await CandidateApplication.create({
      jobId: dsJob._id,
      fullName: 'Rohan Tiwari',
      email: 'rohan.tiwari@example.com',
      phone: '+91 98877 66554',
      resumeUrl: '/resumes/rohan_tiwari.pdf',
      aiScore: { overall: 84, skills: 85, experience: 82, education: 86 },
      aiFeedback: 'Competent ML background from NIT Trichy. Good knowledge of PyTorch and NLP.',
      status: 'SCREENING'
    });

    await CandidateApplication.create({
      jobId: financeJob._id,
      fullName: 'Kavita Nair',
      email: 'kavita.nair@example.com',
      phone: '+91 98888 77777',
      resumeUrl: '/resumes/kavita_nair.pdf',
      aiScore: { overall: 88, skills: 86, experience: 90, education: 88 },
      aiFeedback: 'Solid financial analysis track. Handled corporate budgeting for 3 years.',
      status: 'APPLIED'
    });

    await CandidateApplication.create({
      jobId: dsJob._id,
      fullName: 'Deepak Raj',
      email: 'deepak.raj@example.com',
      phone: '+91 97777 66666',
      resumeUrl: '/resumes/deepak_raj.pdf',
      aiScore: { overall: 79, skills: 80, experience: 78, education: 80 },
      aiFeedback: 'A bit junior but good coding habits. Practical experience with data scrapers.',
      status: 'INTERVIEWING',
      interviewSchedule: {
        dateTime: new Date(), // Today
        meetingLink: 'https://meet.google.com/qwe-rtyu-iop',
        interviewerId: req.user.id
      }
    });

    return res.status(201).json({ message: 'Successfully seeded recruitment datasets.' });
  } catch (error) {
    console.error('Seed recruitment error:', error.message);
    return res.status(500).json({ message: 'Internal server error seeding recruitment.' });
  }
});

module.exports = router;
