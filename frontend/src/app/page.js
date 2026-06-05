'use client';

import React, { useState, useEffect } from 'react';
import { 
  Users, Calendar, CreditCard, Award, Briefcase, TrendingUp, AlertTriangle, 
  MessageSquare, UserCheck, ShieldAlert, Moon, Sun, Menu, ChevronLeft, 
  ChevronRight, Send, Volume2, Mic, CheckCircle, Clock, LogOut, ArrowRight,
  Plus, Check, X, FileText, Download, Play, BarChart2, Loader2, Upload,
  Brain, Sparkles, Target, Settings, Bell, Eye, EyeOff
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

import AdminDashboard from '../components/AdminDashboard';
import RecruiterDashboard from '../components/RecruiterDashboard';
import AdminTabsContent from '../components/AdminTabsContent';
import RecruiterTabsContent from '../components/RecruiterTabsContent';

export default function App() {
  // Authentication & Role State
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null); // { id, email, role }
  const [selectedRole, setSelectedRole] = useState('admin');
  const [loginEmail, setLoginEmail] = useState('admin@company.com');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // New Slogan, Password Eye, and Recovery States
  const [rotatingText, setRotatingText] = useState('human resources');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [isHoveredSlogan, setIsHoveredSlogan] = useState(false);

  // States for stats count-up animation
  const [employeesCount, setEmployeesCount] = useState(0);
  const [attendanceCount, setAttendanceCount] = useState(0);
  const [payrollCount, setPayrollCount] = useState(0);

  // Recruitment & Employee Database States
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);

  const fetchRecruitmentData = async () => {
    if (!token) return;
    try {
      const resJobs = await fetch('/api/recruitment/jobs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resJobs.ok) {
        setJobs(await resJobs.json());
      }
      const resCands = await fetch('/api/recruitment/candidates', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resCands.ok) {
        setCandidates(await resCands.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchEmployeesData = async () => {
    if (!token) return;
    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          query: `
            query GetEmployees {
              employees {
                id
                email
                role
                firstName
                lastName
                department
                joiningDate
                bankDetails {
                  accountNumber
                  ifscCode
                  bankName
                }
              }
            }
          `
        })
      });
      if (response.ok) {
        const result = await response.json();
        if (result.data && result.data.employees) {
          setEmployees(result.data.employees);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLeavesData = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/leave/list', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setAllLeaves(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCandidate = async (candidateId, status, interviewSchedule) => {
    try {
      const res = await fetch(`/api/recruitment/candidates/${candidateId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, interviewSchedule })
      });
      if (res.ok) {
        alert(`Candidate status successfully updated to ${status}!`);
        fetchRecruitmentData();
      } else {
        const data = await res.json();
        alert(`Error: ${data.message}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  // Run database seeding on login if no jobs exist
  useEffect(() => {
    if (!token) return;
    const checkAndSeed = async () => {
      try {
        const resJobs = await fetch('/api/recruitment/jobs', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resJobs.ok) {
          const jobsData = await resJobs.json();
          if (jobsData.length === 0) {
            // Seed database
            await fetch('/api/recruitment/seed-data', {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            fetchRecruitmentData();
          } else {
            setJobs(jobsData);
            // Fetch Candidates
            const resCands = await fetch('/api/recruitment/candidates', {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (resCands.ok) {
              setCandidates(await resCands.json());
            }
          }
        }
      } catch (err) {
        console.error('Seeding check error:', err);
      }
    };
    checkAndSeed();
    fetchEmployeesData();
    fetchLeavesData();
  }, [token]);

  // App Layout States
  const [theme, setTheme] = useState('dark');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);

  // Form States & API Data States
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [halfDay, setHalfDay] = useState(false);
  const [leaveMessage, setLeaveMessage] = useState({ type: '', text: '' });
  
  // Pending leaves for Manager Approval
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [refreshPendingLeaves, setRefreshPendingLeaves] = useState(0);

  // Employee Onboarding Form
  const [onboardData, setOnboardData] = useState({
    email: '',
    role: 'EMPLOYEE',
    firstName: '',
    lastName: '',
    gender: 'Male',
    dateOfBirth: '',
    phone: '',
    personalEmail: '',
    department: 'Engineering',
    managerId: '',
    joiningDate: '',
    bankDetails: {
      accountNumber: '',
      ifscCode: '',
      bankName: ''
    }
  });
  const [onboardMessage, setOnboardMessage] = useState('');

  // AI Resume Screening
  const [jobDescription, setJobDescription] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [screeningResult, setScreeningResult] = useState(null);
  const [screeningLoading, setScreeningLoading] = useState(false);

  // Payroll Processing
  const [payrollMonth, setPayrollMonth] = useState('6');
  const [payrollYear, setPayrollYear] = useState('2026');
  const [payrollFiscal, setPayrollFiscal] = useState('2026-2027');
  const [payrollJobId, setPayrollJobId] = useState(null);
  const [payrollProgress, setPayrollProgress] = useState(null);
  const [payrollMessage, setPayrollMessage] = useState('');

  // Chatbot Drawer States
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { sender: 'bot', text: 'Hello! I am your NexusHR AI Assistant. Ask me anything about leave balances, payroll, or company policies.' }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Mock charts data
  const headcountData = [
    { name: 'Jan', headcount: 4500 },
    { name: 'Feb', headcount: 4620 },
    { name: 'Mar', headcount: 4710 },
    { name: 'Apr', headcount: 4850 },
    { name: 'May', headcount: 4980 },
    { name: 'Jun', headcount: 5120 },
  ];

  const attendanceData = [
    { name: 'Present', value: 4680, color: '#10b981' },
    { name: 'On Leave', value: 340, color: '#f59e0b' },
    { name: 'Absent', value: 100, color: '#ef4444' }
  ];

  // Try retrieving login token from localStorage on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Slogan dynamic text rotation timer (pauses when hovered)
  useEffect(() => {
    if (isHoveredSlogan) return;
    const phrases = ['human resources', 'talent acquisition', 'payroll operations', 'workforce scaling'];
    const interval = setInterval(() => {
      setRotatingText(current => {
        const currentIndex = phrases.indexOf(current);
        const nextIndex = (currentIndex + 1) % phrases.length;
        return phrases[nextIndex];
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [isHoveredSlogan]);

  // Statistics count-up counter animation on mount
  useEffect(() => {
    let startTimestamp = null;
    const duration = 1500; // 1.5 seconds

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic

      setEmployeesCount(Math.floor(ease * 5124));
      setAttendanceCount(parseFloat((ease * 94.2).toFixed(1)));
      setPayrollCount(parseFloat((ease * 8.4).toFixed(1)));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setEmployeesCount(5124);
        setAttendanceCount(94.2);
        setPayrollCount(8.4);
      }
    };

    window.requestAnimationFrame(step);
  }, []);

  // Initialize Google SSO button on mount
  useEffect(() => {
    const initGoogleSSO = () => {
      if (typeof window !== 'undefined' && window.google && !token) {
        window.google.accounts.id.initialize({
          client_id: '1096739958742-m1j14h8k8uofc60d8h9o2clv68m6o894.apps.googleusercontent.com', // standard dev client ID
          callback: handleGoogleLoginSuccess
        });
        const btnDiv = document.getElementById('googleBtnDiv');
        if (btnDiv) {
          window.google.accounts.id.renderButton(btnDiv, {
            theme: 'filled_blue',
            size: 'large',
            type: 'standard',
            shape: 'rectangular',
            width: 380
          });
        }
      }
    };

    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && window.google) {
        initGoogleSSO();
        clearInterval(timer);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [token]);

  const handleGoogleLoginSuccess = async (response) => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const idToken = response.credential;
      const res = await fetch('/auth/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Google SSO login failed.');
      }

      const data = await res.json();
      setToken(data.accessToken);
      setUser(data.user);
      setActiveTab('dashboard');
      setSidebarCollapsed(false);
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotLoading(true);
    setForgotMessage('');
    setForgotError('');
    try {
      const res = await fetch('/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Reset request failed.');
      }

      setForgotMessage(data.message);
      setForgotEmail('');
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  };

  // Fetch Pending Leaves for Managers
  useEffect(() => {
    if (!token || !user || !['MANAGEMENT_ADMIN', 'SENIOR_MANAGER'].includes(user.role)) return;
    
    // Simulate fetching from Express backend
    // In production, hits: GET /api/leave/pending
    setPendingLeaves([
      {
        id: 'leave_1',
        employeeId: 'employee_1',
        name: 'Rohan Verma',
        leaveType: 'CASUAL',
        startDate: '2026-06-10',
        endDate: '2026-06-12',
        totalDays: 3,
        reason: 'Family event in hometown',
        version: 1
      },
      {
        id: 'leave_2',
        employeeId: 'employee_2',
        name: 'Nisha Patel',
        leaveType: 'SICK',
        startDate: '2026-06-15',
        endDate: '2026-06-16',
        totalDays: 2,
        reason: 'Dental wisdom tooth extraction',
        version: 1
      }
    ]);
  }, [token, user, refreshPendingLeaves]);

  // Track Payroll Process Status (Bull Job)
  useEffect(() => {
    if (!payrollJobId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payroll/status/${payrollJobId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setPayrollProgress(data.progress);
          if (data.status === 'COMPLETED' || data.status === 'FAILED') {
            setPayrollJobId(null);
            setPayrollMessage(`Payroll process finalized. Success: ${data.successCount}, Failures: ${data.failureCount}`);
          }
        }
      } catch (err) {
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [payrollJobId, token]);

  // Auth Quick Select Trigger
  const handleQuickLogin = async (email) => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password123' })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Login failed.');
      }

      const data = await res.json();
      setToken(data.accessToken);
      setUser(data.user);
      setActiveTab('dashboard');
      setSidebarCollapsed(false);
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Form Submit Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Login credentials incorrect.');
      }

      const data = await res.json();
      setToken(data.accessToken);
      setUser(data.user);
      setActiveTab('dashboard');
      setSidebarCollapsed(false);
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user));
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout Trigger
  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
    setSidebarCollapsed(false);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  // Switch Theme Toggle
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Submit Leave Request
  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd) {
      setLeaveMessage({ type: 'error', text: 'Please select both start and end dates.' });
      return;
    }

    setLeaveMessage({ type: 'info', text: 'Submitting leave application...' });

    try {
      const res = await fetch('/api/leave/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          leaveType,
          startDate: new Date(leaveStart).toISOString(),
          endDate: new Date(leaveEnd).toISOString(),
          reason: leaveReason,
          halfDay
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit leave.');
      }

      setLeaveMessage({ type: 'success', text: data.message });
      setLeaveStart('');
      setLeaveEnd('');
      setLeaveReason('');
    } catch (err) {
      setLeaveMessage({ type: 'error', text: err.message });
    }
  };

  // Leave Approval Action
  const handleLeaveDecision = async (id, status, version) => {
    try {
      const res = await fetch(`/api/leave/approve/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, version })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to process request.');
      }

      alert(`Leave request successfully ${status.toLowerCase()}!`);
      setRefreshPendingLeaves(prev => prev + 1);
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  // Employee Onboarding API
  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    setOnboardMessage('Processing employee registration...');
    try {
      const res = await fetch('/api/employee/onboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(onboardData)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Onboarding registration failed.');
      }

      setOnboardMessage('Employee successfully onboarded and mapped in Postgres and MongoDB!');
      setOnboardData({
        email: '',
        role: 'EMPLOYEE',
        firstName: '',
        lastName: '',
        gender: 'Male',
        dateOfBirth: '',
        phone: '',
        personalEmail: '',
        department: 'Engineering',
        managerId: '',
        joiningDate: '',
        bankDetails: { accountNumber: '', ifscCode: '', bankName: '' }
      });
    } catch (err) {
      setOnboardMessage(`Error: ${err.message}`);
    }
  };

  // Process Batch Payroll
  const handleProcessPayroll = async (e) => {
    e.preventDefault();
    setPayrollMessage('Enqueuing payroll calculations in Bull Queue...');
    try {
      const res = await fetch('/api/payroll/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          month: parseInt(payrollMonth),
          year: parseInt(payrollYear),
          fiscalYear: payrollFiscal
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to trigger payroll.');
      }

      setPayrollJobId(data.jobId);
      setPayrollProgress(0);
      setPayrollMessage(`Batch job ${data.jobId} enqueued in Redis. Monitoring calculations...`);
    } catch (err) {
      setPayrollMessage(`Error: ${err.message}`);
    }
  };

  // AI ATS Resume Screening File Upload
  const handleResumeScreen = async (e) => {
    e.preventDefault();
    if (!resumeFile || !jobDescription) {
      alert('Please provide both the PDF/DOCX resume file and a job description.');
      return;
    }

    setScreeningLoading(true);
    setScreeningResult(null);

    const formData = new FormData();
    formData.append('resume', resumeFile);
    formData.append('jobDescription', jobDescription);

    try {
      const res = await fetch('/api/ai/screen-resume', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!res.ok) {
        throw new Error('Screening failed. Ensure AI service is running.');
      }

      const data = await res.json();
      setScreeningResult(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setScreeningLoading(false);
    }
  };

  // RAG policy chatbot submit
  const handleSendChat = async () => {
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/ai/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userMsg })
      });

      const data = await response.json();
      setChatHistory(prev => [...prev, { sender: 'bot', text: data.response }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { sender: 'bot', text: "Error connecting to AI service. Fallback: Standard policies can be obtained by mailing hr@company.com." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const speakText = (text) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  const startSpeechRecognition = () => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        setChatInput(event.results[0][0].transcript);
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    }
  };

  // ==========================================
  // VIEW: 1. AUTH LOGIN VIEW
  // ==========================================
  if (!token || !user) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#030407', color: '#fff', fontFamily: 'Inter, sans-serif' }}>
        {/* LEFT COLUMN: BRANDING & FEATURES (Hidden on mobile/tablet via media query) */}
        <div style={{ 
          flex: 1.3, 
          background: 'linear-gradient(145deg, #0b0f19 0%, #05070a 100%)', 
          borderRight: '1px solid rgba(255, 255, 255, 0.05)', 
          padding: '4rem 5rem', 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden'
        }} className="login-left-panel">
          
          {/* Top Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ 
              width: '38px', 
              height: '38px', 
              borderRadius: '8px', 
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              fontWeight: 'bold', 
              fontSize: '1rem',
              color: '#fff',
              boxShadow: '0 0 15px rgba(59, 130, 246, 0.4)'
            }}>
              NX
            </div>
            <div className="login-wave-1">
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '0.05em', color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>NEXUS HRMS</h2>
              <span style={{ fontSize: '0.65rem', color: '#60a5fa', fontWeight: 'bold', letterSpacing: '0.15em', display: 'block', marginTop: '-0.1rem' }}>ENTERPRISE · AI-POWERED</span>
            </div>
          </div>

          {/* Slogans and Slogan Headline */}
          <div style={{ margin: '4rem 0', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <span className="login-wave-2" style={{ color: '#60a5fa', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', display: 'block' }}>— Next-Gen HR Platform</span>
            <h1 className="login-wave-3" style={{ 
              fontSize: '3.2rem', 
              lineHeight: 1.15, 
              fontWeight: 800, 
              letterSpacing: '-0.02em', 
              background: 'linear-gradient(to right, #ffffff 30%, #a5b4fc 100%)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent',
              fontFamily: 'Outfit, sans-serif',
              margin: 0
            }}>
              The future of<br />
              <span 
                key={rotatingText} 
                className="slogan-animated-word" 
                onMouseEnter={() => setIsHoveredSlogan(true)}
                onMouseLeave={() => setIsHoveredSlogan(false)}
                style={{ 
                  background: 'linear-gradient(to right, #60a5fa, #818cf8)', 
                  WebkitBackgroundClip: 'text', 
                  WebkitTextFillColor: 'transparent', 
                  display: 'inline-block', 
                  fontWeight: 800 
                }}
              >
                {rotatingText}
              </span><br />
              is intelligent
            </h1>
            <p className="login-wave-4" style={{ color: '#94a3b8', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '540px', margin: 0 }}>
              Manage your entire workforce with AI-powered insights, automated workflows, and real-time analytics — built for enterprises of any scale.
            </p>
          </div>

          {/* Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginBottom: '4rem' }}>
            <div className="login-wave-5" style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
              <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                {employeesCount.toLocaleString()}
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>Employees</span>
            </div>
            <div className="login-wave-6" style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
              <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                {attendanceCount}%
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>Attendance</span>
            </div>
            <div className="login-wave-7" style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '12px', backdropFilter: 'blur(10px)' }}>
              <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                ₹{payrollCount}Cr
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.25rem' }}>Monthly payroll</span>
            </div>
          </div>

          {/* Features check list stack */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '4rem' }}>
            <div className="login-feature-item login-wave-8">
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', marginTop: '0.45rem', flexShrink: 0 }}></div>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f8fafc', margin: 0 }}>AI resume screening</h4>
                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.2rem 0 0 0' }}>Auto-evaluate candidates in seconds with Gemini-powered analysis</p>
              </div>
            </div>
            <div className="login-feature-item login-wave-9">
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#818cf8', marginTop: '0.45rem', flexShrink: 0 }}></div>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f8fafc', margin: 0 }}>Predictive analytics</h4>
                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.2rem 0 0 0' }}>Attrition risk, performance trends, attendance anomalies</p>
              </div>
            </div>
            <div className="login-feature-item login-wave-10">
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', marginTop: '0.45rem', flexShrink: 0 }}></div>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#f8fafc', margin: 0 }}>One-click payroll</h4>
                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.2rem 0 0 0' }}>Process 5,000+ employees with auto-computed tax & deductions</p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LOGIN FORM */}
        <div style={{ 
          flex: 1, 
          background: '#040508', 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'center', 
          alignItems: 'center', 
          padding: '4rem 3rem'
        }}>
          <div style={{ width: '100%', maxWidth: '440px', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* Header Titles */}
            <div>
              <span style={{ fontSize: '0.7rem', color: '#6366f1', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>Secure Access</span>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 700, color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>Sign in to NEXUS</h1>
              <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.5rem', margin: 0 }}>Select your role and enter your credentials to access the platform.</p>
            </div>

            {/* Role quick select 2x2 grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              
              {/* Admin Button */}
              <button 
                type="button"
                onClick={() => {
                  setSelectedRole('admin');
                  setLoginEmail('admin@company.com');
                  setLoginPassword('password123');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: selectedRole === 'admin' ? 'rgba(99, 102, 241, 0.06)' : 'rgba(255,255,255,0.01)',
                  border: selectedRole === 'admin' ? '1px solid #4f46e5' : '1px solid rgba(255,255,255,0.06)',
                  color: '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  outline: 'none'
                }}
              >
                <div>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: selectedRole === 'admin' ? '#818cf8' : '#f1f5f9' }}>Admin</h4>
                  <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'block', marginTop: '0.1rem' }}>Full access</span>
                </div>
                {selectedRole === 'admin' && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4f46e5' }}></div>
                )}
              </button>

              {/* Manager Button */}
              <button 
                type="button"
                onClick={() => {
                  setSelectedRole('manager');
                  setLoginEmail('manager@company.com');
                  setLoginPassword('password123');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: selectedRole === 'manager' ? 'rgba(99, 102, 241, 0.06)' : 'rgba(255,255,255,0.01)',
                  border: selectedRole === 'manager' ? '1px solid #4f46e5' : '1px solid rgba(255,255,255,0.06)',
                  color: '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  outline: 'none'
                }}
              >
                <div>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: selectedRole === 'manager' ? '#818cf8' : '#f1f5f9' }}>Manager</h4>
                  <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'block', marginTop: '0.1rem' }}>Team access</span>
                </div>
                {selectedRole === 'manager' && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4f46e5' }}></div>
                )}
              </button>

              {/* Recruiter Button */}
              <button 
                type="button"
                onClick={() => {
                  setSelectedRole('recruiter');
                  setLoginEmail('recruiter@company.com');
                  setLoginPassword('password123');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: selectedRole === 'recruiter' ? 'rgba(99, 102, 241, 0.06)' : 'rgba(255,255,255,0.01)',
                  border: selectedRole === 'recruiter' ? '1px solid #4f46e5' : '1px solid rgba(255,255,255,0.06)',
                  color: '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  outline: 'none'
                }}
              >
                <div>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: selectedRole === 'recruiter' ? '#818cf8' : '#f1f5f9' }}>Recruiter</h4>
                  <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'block', marginTop: '0.1rem' }}>Hiring access</span>
                </div>
                {selectedRole === 'recruiter' && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4f46e5' }}></div>
                )}
              </button>

              {/* Employee Button */}
              <button 
                type="button"
                onClick={() => {
                  setSelectedRole('employee');
                  setLoginEmail('employee@company.com');
                  setLoginPassword('password123');
                }}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: selectedRole === 'employee' ? 'rgba(99, 102, 241, 0.06)' : 'rgba(255,255,255,0.01)',
                  border: selectedRole === 'employee' ? '1px solid #4f46e5' : '1px solid rgba(255,255,255,0.06)',
                  color: '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  outline: 'none'
                }}
              >
                <div>
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: selectedRole === 'employee' ? '#818cf8' : '#f1f5f9' }}>Employee</h4>
                  <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'block', marginTop: '0.1rem' }}>Self-service</span>
                </div>
                {selectedRole === 'employee' && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4f46e5' }}></div>
                )}
              </button>

            </div>

            {/* Inputs & Form */}
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {authError && (
                <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <ShieldAlert size={16} />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 500 }}>Work email</label>
                <input 
                  type="email" 
                  required
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="you@company.com"
                  style={{ width: '100%', padding: '0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', outline: 'none', fontSize: '0.85rem', transition: 'border-color 0.2s ease' }}
                  onFocus={e => e.target.style.borderColor = '#4f46e5'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500, margin: 0 }}>Password</label>
                  <button 
                    type="button" 
                    onClick={() => {
                      setForgotModalOpen(true);
                      setForgotEmail('');
                      setForgotMessage('');
                      setForgotError('');
                    }} 
                    style={{ background: 'none', border: 'none', fontSize: '0.75rem', color: '#6366f1', textDecoration: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    style={{ width: '100%', padding: '0.85rem 2.5rem 0.85rem 0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', outline: 'none', fontSize: '0.85rem', transition: 'border-color 0.2s ease' }}
                    onFocus={e => e.target.style.borderColor = '#4f46e5'}
                    onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '0.75rem', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="remember" defaultChecked style={{ cursor: 'pointer', accentColor: '#4f46e5' }} />
                <label htmlFor="remember" style={{ fontSize: '0.8rem', color: '#64748b', cursor: 'pointer', userSelect: 'none' }}>Remember this device for 7 days</label>
              </div>

              <button 
                type="submit" 
                disabled={authLoading}
                style={{ width: '100%', padding: '0.85rem', borderRadius: '8px', background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', color: '#fff', border: 'none', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)' }}
              >
                {authLoading ? <Loader2 size={16} className="pulse" /> : <>Sign in</>}
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '0.5rem 0' }}>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>or continue with</span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
            </div>

            {/* Google SSO Button Container */}
            <div id="googleBtnDiv" style={{ width: '100%', display: 'flex', justifyContent: 'center', minHeight: '44px', marginTop: '0.25rem' }}></div>

            {/* Footer request access links */}
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Don't have access? <a href="#request" style={{ color: '#6366f1', textDecoration: 'none' }}>Request access</a> · <a href="#help" style={{ color: '#64748b', textDecoration: 'none' }}>Help</a>
              </span>
            </div>

          </div>
        </div>

        {/* Forgot Password Modal */}
        {forgotModalOpen && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1.5rem', backdropFilter: 'blur(4px)' }}>
            <div style={{ width: '100%', maxWidth: '440px', backgroundColor: '#111217', border: '1px solid rgba(255,255,255,0.08)', padding: '2rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)' }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', color: '#fff', margin: 0, fontFamily: 'Outfit, sans-serif' }}>Recover Password</h3>
                <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.5rem', margin: 0 }}>Enter your registered email below. We'll send a password recovery reset confirmation link.</p>
              </div>
              
              <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {forgotMessage && (
                  <div style={{ backgroundColor: 'rgba(16,185,129,0.1)', border: '1px solid #10b981', color: '#10b981', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem' }}>
                    {forgotMessage}
                  </div>
                )}
                {forgotError && (
                  <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #ef4444', color: '#ef4444', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem' }}>
                    {forgotError}
                  </div>
                )}
                
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 500 }}>Email Address</label>
                  <input 
                    type="email" 
                    required 
                    value={forgotEmail} 
                    onChange={e => setForgotEmail(e.target.value)} 
                    placeholder="your-email@company.com" 
                    style={{ width: '100%', padding: '0.8rem', borderRadius: '6px', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', outline: 'none', fontSize: '0.85rem' }} 
                  />
                </div>
                
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setForgotModalOpen(false)} 
                    style={{ padding: '0.6rem 1.2rem', borderRadius: '6px', background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={forgotLoading} 
                    style={{ padding: '0.6rem 1.2rem', borderRadius: '6px', background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                  >
                    {forgotLoading ? <Loader2 size={14} className="pulse" /> : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    );
  }

  // ==========================================
  // VIEW: 2. INTERACTIVE MAIN PORTAL
  // ==========================================
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* SIDEBAR NAVIGATION */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          {!sidebarCollapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '6px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold', fontSize: '0.85rem' }}>N</div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--foreground)', lineHeight: 1.1 }}>NexHR</span>
                <span style={{ fontSize: '0.55rem', color: 'var(--primary)', fontWeight: 'bold' }}>
                  {user.role === 'MANAGEMENT_ADMIN' ? 'Enterprise Suite 2026' : user.role === 'HR_RECRUITER' ? 'Recruitment Portal' : 'Self Service Portal'}
                </span>
              </div>
            </div>
          )}
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', marginLeft: 'auto' }}
            aria-label="Toggle Sidebar"
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flexGrow: 1, marginBottom: '1.5rem', overflowY: 'auto', paddingRight: '4px' }}>
          
          {/* 1. MANAGEMENT ADMIN ROLE SIDEBAR */}
          {user.role === 'MANAGEMENT_ADMIN' && (
            <>
              {/* COMMAND SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>COMMAND</div>}
              <div 
                onClick={() => setActiveTab('dashboard')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'dashboard' ? 'var(--muted)' : 'transparent', color: activeTab === 'dashboard' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <BarChart2 size={16} /> {!sidebarCollapsed && <span>Dashboard</span>}
              </div>
              <div 
                onClick={() => setActiveTab('ai-command')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'ai-command' ? 'var(--muted)' : 'transparent', color: activeTab === 'ai-command' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Brain size={16} /> {!sidebarCollapsed && <span>AI Command Center</span>}
                {!sidebarCollapsed && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', fontSize: '0.6rem', fontWeight: 'bold', background: '#f59e0b', color: '#fff' }}>3</span>}
              </div>
              <div 
                onClick={() => setActiveTab('alerts-actions')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'alerts-actions' ? 'var(--muted)' : 'transparent', color: activeTab === 'alerts-actions' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Bell size={16} /> {!sidebarCollapsed && <span>Alerts & Actions</span>}
                {!sidebarCollapsed && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', fontSize: '0.6rem', fontWeight: 'bold', background: '#f59e0b', color: '#fff' }}>9</span>}
              </div>

              {/* WORKFORCE SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>WORKFORCE</div>}
              <div 
                onClick={() => setActiveTab('all-employees')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'all-employees' ? 'var(--muted)' : 'transparent', color: activeTab === 'all-employees' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Users size={16} /> {!sidebarCollapsed && <span>All Employees</span>}
              </div>
              <div 
                onClick={() => setActiveTab('onboard-employee')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'onboard-employee' ? 'var(--muted)' : 'transparent', color: activeTab === 'onboard-employee' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Plus size={16} /> {!sidebarCollapsed && <span>Onboarding</span>}
              </div>
              <div 
                onClick={() => setActiveTab('departments')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'departments' ? 'var(--muted)' : 'transparent', color: activeTab === 'departments' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Briefcase size={16} /> {!sidebarCollapsed && <span>Departments</span>}
              </div>
              <div 
                onClick={() => setActiveTab('org-chart')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'org-chart' ? 'var(--muted)' : 'transparent', color: activeTab === 'org-chart' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <TrendingUp size={16} /> {!sidebarCollapsed && <span>Org Chart</span>}
              </div>

              {/* OPERATIONS SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>OPERATIONS</div>}
              <div 
                onClick={() => setActiveTab('attendance')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'attendance' ? 'var(--muted)' : 'transparent', color: activeTab === 'attendance' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Calendar size={16} /> {!sidebarCollapsed && <span>Attendance</span>}
              </div>
              <div 
                onClick={() => setActiveTab('manage-payroll')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'manage-payroll' ? 'var(--muted)' : 'transparent', color: activeTab === 'manage-payroll' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <CreditCard size={16} /> {!sidebarCollapsed && <span>Payroll</span>}
              </div>
              <div 
                onClick={() => setActiveTab('manage-leaves')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'manage-leaves' ? 'var(--muted)' : 'transparent', color: activeTab === 'manage-leaves' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <UserCheck size={16} /> {!sidebarCollapsed && <span>Leave Mgmt</span>}
              </div>
              <div 
                onClick={() => setActiveTab('performance')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'performance' ? 'var(--muted)' : 'transparent', color: activeTab === 'performance' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Target size={16} /> {!sidebarCollapsed && <span>Performance</span>}
              </div>

              {/* RECRUITMENT SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>RECRUITMENT</div>}
              <div 
                onClick={() => setActiveTab('ai-recruitment')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'ai-recruitment' ? 'var(--muted)' : 'transparent', color: activeTab === 'ai-recruitment' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Sparkles size={16} /> {!sidebarCollapsed && <span>AI Screening</span>}
              </div>
              <div 
                onClick={() => setActiveTab('job-openings')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'job-openings' ? 'var(--muted)' : 'transparent', color: activeTab === 'job-openings' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Briefcase size={16} /> {!sidebarCollapsed && <span>Job Openings</span>}
              </div>
              <div 
                onClick={() => setActiveTab('candidates')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'candidates' ? 'var(--muted)' : 'transparent', color: activeTab === 'candidates' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Users size={16} /> {!sidebarCollapsed && <span>Candidates</span>}
              </div>

              {/* SYSTEM SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>SYSTEM</div>}
              <div 
                onClick={() => setActiveTab('analytics-bi')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'analytics-bi' ? 'var(--muted)' : 'transparent', color: activeTab === 'analytics-bi' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <BarChart2 size={16} /> {!sidebarCollapsed && <span>Analytics & BI</span>}
              </div>
              <div 
                onClick={() => setActiveTab('compliance')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'compliance' ? 'var(--muted)' : 'transparent', color: activeTab === 'compliance' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <ShieldAlert size={16} /> {!sidebarCollapsed && <span>Compliance</span>}
              </div>
              <div 
                onClick={() => setActiveTab('system-config')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'system-config' ? 'var(--muted)' : 'transparent', color: activeTab === 'system-config' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Settings size={16} /> {!sidebarCollapsed && <span>System Config</span>}
              </div>
              <div 
                onClick={() => setActiveTab('access-control')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'access-control' ? 'var(--muted)' : 'transparent', color: activeTab === 'access-control' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <UserCheck size={16} /> {!sidebarCollapsed && <span>Access Control</span>}
              </div>
              <div 
                onClick={() => setActiveTab('audit-logs')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'audit-logs' ? 'var(--muted)' : 'transparent', color: activeTab === 'audit-logs' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <FileText size={16} /> {!sidebarCollapsed && <span>Audit Logs</span>}
              </div>
            </>
          )}

          {/* 2. HR RECRUITER ROLE SIDEBAR */}
          {user.role === 'HR_RECRUITER' && (
            <>
              {/* OVERVIEW SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>OVERVIEW</div>}
              <div 
                onClick={() => setActiveTab('dashboard')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'dashboard' ? 'var(--muted)' : 'transparent', color: activeTab === 'dashboard' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <BarChart2 size={16} /> {!sidebarCollapsed && <span>Dashboard</span>}
              </div>
              <div 
                onClick={() => setActiveTab('ai-recruitment')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'ai-recruitment' ? 'var(--muted)' : 'transparent', color: activeTab === 'ai-recruitment' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Sparkles size={16} /> {!sidebarCollapsed && <span>AI Screener</span>}
                {!sidebarCollapsed && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', fontSize: '0.6rem', fontWeight: 'bold', background: '#3b82f6', color: '#fff' }}>12</span>}
              </div>

              {/* PIPELINE SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>PIPELINE</div>}
              <div 
                onClick={() => setActiveTab('job-openings')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'job-openings' ? 'var(--muted)' : 'transparent', color: activeTab === 'job-openings' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Briefcase size={16} /> {!sidebarCollapsed && <span>Job Openings</span>}
                {!sidebarCollapsed && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', fontSize: '0.6rem', fontWeight: 'bold', background: '#ef4444', color: '#fff' }}>24</span>}
              </div>
              <div 
                onClick={() => setActiveTab('candidates')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'candidates' ? 'var(--muted)' : 'transparent', color: activeTab === 'candidates' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Users size={16} /> {!sidebarCollapsed && <span>Candidates</span>}
                {!sidebarCollapsed && <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '16px', borderRadius: '8px', fontSize: '0.6rem', fontWeight: 'bold', background: '#3b82f6', color: '#fff', padding: '0 4px' }}>148</span>}
              </div>
              <div 
                onClick={() => setActiveTab('applications')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'applications' ? 'var(--muted)' : 'transparent', color: activeTab === 'applications' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <FileText size={16} /> {!sidebarCollapsed && <span>Applications</span>}
              </div>
              <div 
                onClick={() => setActiveTab('interviews')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'interviews' ? 'var(--muted)' : 'transparent', color: activeTab === 'interviews' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Calendar size={16} /> {!sidebarCollapsed && <span>Interviews</span>}
              </div>
              <div 
                onClick={() => setActiveTab('offers-hires')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'offers-hires' ? 'var(--muted)' : 'transparent', color: activeTab === 'offers-hires' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Award size={16} /> {!sidebarCollapsed && <span>Offers & Hires</span>}
              </div>

              {/* TOOLS SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>TOOLS</div>}
              <div 
                onClick={() => setActiveTab('ai-voice-screen')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'ai-voice-screen' ? 'var(--muted)' : 'transparent', color: activeTab === 'ai-voice-screen' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Mic size={16} /> {!sidebarCollapsed && <span>AI Voice Screen</span>}
              </div>
              <div 
                onClick={() => setActiveTab('ai-chat-screen')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'ai-chat-screen' ? 'var(--muted)' : 'transparent', color: activeTab === 'ai-chat-screen' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <MessageSquare size={16} /> {!sidebarCollapsed && <span>AI Chat Screen</span>}
              </div>
              <div 
                onClick={() => setActiveTab('jd-generator')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'jd-generator' ? 'var(--muted)' : 'transparent', color: activeTab === 'jd-generator' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <FileText size={16} /> {!sidebarCollapsed && <span>JD Generator</span>}
              </div>
              <div 
                onClick={() => setActiveTab('hiring-analytics')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'hiring-analytics' ? 'var(--muted)' : 'transparent', color: activeTab === 'hiring-analytics' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <TrendingUp size={16} /> {!sidebarCollapsed && <span>Hiring Analytics</span>}
              </div>

              {/* ADMIN SECTION */}
              {!sidebarCollapsed && <div style={{ fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--muted-foreground)', letterSpacing: '0.05em', marginTop: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>ADMIN</div>}
              <div 
                onClick={() => setActiveTab('talent-pool')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'talent-pool' ? 'var(--muted)' : 'transparent', color: activeTab === 'talent-pool' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Users size={16} /> {!sidebarCollapsed && <span>Talent Pool</span>}
              </div>
              <div 
                onClick={() => setActiveTab('settings')} 
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'settings' ? 'var(--muted)' : 'transparent', color: activeTab === 'settings' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <Settings size={16} /> {!sidebarCollapsed && <span>Settings</span>}
              </div>
            </>
          )}

          {/* 3. DEFAULT EMPLOYEE / MANAGER SIDEBAR */}
          {!['MANAGEMENT_ADMIN', 'HR_RECRUITER'].includes(user.role) && (
            <>
              <div 
                onClick={() => setActiveTab('dashboard')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'dashboard' ? 'var(--muted)' : 'transparent', color: activeTab === 'dashboard' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
              >
                <BarChart2 size={16} /> {!sidebarCollapsed && <span>Dashboard</span>}
              </div>
              {user.role === 'EMPLOYEE' && (
                <>
                  <div 
                    onClick={() => setActiveTab('apply-leave')}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'apply-leave' ? 'var(--muted)' : 'transparent', color: activeTab === 'apply-leave' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    <Calendar size={16} /> {!sidebarCollapsed && <span>Apply Leave</span>}
                  </div>
                  <div 
                    onClick={() => setActiveTab('my-payslips')}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'my-payslips' ? 'var(--muted)' : 'transparent', color: activeTab === 'my-payslips' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    <CreditCard size={16} /> {!sidebarCollapsed && <span>My Payslips</span>}
                  </div>
                </>
              )}
              {user.role === 'SENIOR_MANAGER' && (
                <div 
                  onClick={() => setActiveTab('manage-leaves')}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', borderRadius: '6px', backgroundColor: activeTab === 'manage-leaves' ? 'var(--muted)' : 'transparent', color: activeTab === 'manage-leaves' ? 'var(--foreground)' : 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  <UserCheck size={16} /> {!sidebarCollapsed && <span>Team Approvals</span>}
                </div>
              )}
            </>
          )}

        </nav>

        {/* User profile footer info */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.75rem', fontWeight: 'bold' }}>
              {user.email.substring(0,2).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 600, maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</span>
                <span style={{ fontSize: '0.55rem', color: 'var(--muted-foreground)' }}>{user.role}</span>
              </div>
            )}
          </div>
          <button 
            onClick={handleLogout}
            style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '4px' }}
            title="Sign Out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT PORTAL */}
      <main className={`main-content ${sidebarCollapsed ? 'expanded' : ''}`} style={{ flexGrow: 1 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)' }}>Workspace</span>
            <h1 style={{ fontSize: '1.75rem', textTransform: 'capitalize' }}>{activeTab.replace('-', ' ')} Portal</h1>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              onClick={toggleTheme} 
              style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--foreground)' }}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        {/* TAB RENDERING ENGINE */}
        {activeTab === 'dashboard' ? (
          user.role === 'MANAGEMENT_ADMIN' ? (
            <AdminDashboard setActiveTab={setActiveTab} user={user} />
          ) : user.role === 'HR_RECRUITER' ? (
            <RecruiterDashboard setActiveTab={setActiveTab} user={user} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {/* Quick dashboard view */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
                <div className="glass-card">
                  <span style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>Your Registered Role</span>
                  <h2 style={{ fontSize: '1.5rem', marginTop: '0.5rem', color: 'var(--primary)' }}>{user.role}</h2>
                </div>
                <div className="glass-card">
                  <span style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>Current Fiscal Year</span>
                  <h2 style={{ fontSize: '1.5rem', marginTop: '0.5rem' }}>2026 - 2027</h2>
                </div>
                <div className="glass-card">
                  <span style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>System Health Status</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--success)' }}>SQL + MongoDB Connected</span>
                  </div>
                </div>
              </div>

              {/* Render Analytics Charts if Manager */}
              {user.role === 'SENIOR_MANAGER' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
                  <div className="glass-card">
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Active Employee Headcount (Scale Metrics)</h3>
                    <div style={{ width: '100%', height: '220px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={headcountData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                          <XAxis dataKey="name" stroke="var(--muted-foreground)" style={{ fontSize: '0.7rem' }} />
                          <YAxis stroke="var(--muted-foreground)" style={{ fontSize: '0.7rem' }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="headcount" stroke="var(--primary)" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="glass-card">
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>Daily Attendance Mix</h3>
                    <div style={{ width: '100%', height: '180px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={attendanceData} cx="50%" cy="50%" innerRadius={45} outerRadius={60} dataKey="value">
                            {attendanceData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                // Employee specific homepage
                <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
                  <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Welcome to the Employee Self Service</h2>
                  <p style={{ color: 'var(--muted-foreground)', maxWidth: '500px', margin: '0 auto 1.5rem auto', fontSize: '0.9rem' }}>
                    Use the sidebar to request leaves, download salary slips, or utilize the RAG AI chatbot in the bottom right corner.
                  </p>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <button onClick={() => setActiveTab('apply-leave')} style={{ padding: '0.65rem 1.25rem', borderRadius: '6px', background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer' }}>Apply for Leave</button>
                    <button onClick={() => setActiveTab('my-payslips')} style={{ padding: '0.65rem 1.25rem', borderRadius: '6px', background: 'var(--muted)', color: 'var(--foreground)', border: '1px solid var(--border)', cursor: 'pointer' }}>View Payslips</button>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          user.role === 'MANAGEMENT_ADMIN' ? (
            <AdminTabsContent 
              activeTab={activeTab} 
              token={token} 
              user={user} 
              employees={employees}
              fetchEmployeesData={fetchEmployeesData}
              candidates={candidates}
              fetchRecruitmentData={fetchRecruitmentData}
              jobs={jobs}
              pendingLeaves={pendingLeaves}
              allLeaves={allLeaves}
              fetchLeavesData={fetchLeavesData}
              onApproveLeave={handleLeaveDecision}
            />
          ) : user.role === 'HR_RECRUITER' ? (
            <RecruiterTabsContent 
              activeTab={activeTab} 
              token={token} 
              user={user} 
              candidates={candidates}
              jobs={jobs}
              fetchRecruitmentData={fetchRecruitmentData}
              onUpdateCandidate={handleUpdateCandidate}
            />
          ) : (
            <>
              {/* Employee Apply Leave */}
              {activeTab === 'apply-leave' && (
                <div className="glass-card" style={{ maxWidth: '600px' }}>
                  <h3 style={{ marginBottom: '1.5rem' }}>New Leave Application Form</h3>
                  <form onSubmit={handleApplyLeave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {leaveMessage.text && (
                      <div style={{ 
                        padding: '0.75rem', 
                        borderRadius: '6px', 
                        fontSize: '0.8rem',
                        backgroundColor: leaveMessage.type === 'error' ? 'rgba(239,68,68,0.1)' : leaveMessage.type === 'success' ? 'rgba(16,185,129,0.1)' : 'var(--muted)',
                        border: `1px solid ${leaveMessage.type === 'error' ? '#ef4444' : leaveMessage.type === 'success' ? '#10b981' : 'var(--border)'}`,
                        color: leaveMessage.type === 'error' ? '#ef4444' : leaveMessage.type === 'success' ? '#10b981' : 'var(--foreground)'
                      }}>
                        {leaveMessage.text}
                      </div>
                    )}
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '0.35rem' }}>Leave Category</label>
                        <select value={leaveType} onChange={e => setLeaveType(e.target.value)} style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }}>
                          <option value="CASUAL">Casual Leave (CL)</option>
                          <option value="SICK">Sick Leave (SL)</option>
                          <option value="EARNED">Earned Leave (EL)</option>
                          <option value="MATERNITY_PATERNITY">Maternity/Paternity Leave</option>
                          <option value="UNPAID">Loss of Pay (LWP)</option>
                        </select>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', marginTop: '1.5rem', gap: '0.5rem' }}>
                        <input type="checkbox" id="halfday" checked={halfDay} onChange={e => setHalfDay(e.target.checked)} style={{ cursor: 'pointer' }} />
                        <label htmlFor="halfday" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>Apply as Half-Day</label>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '0.35rem' }}>Start Date (UTC)</label>
                        <input type="date" required value={leaveStart} onChange={e => setLeaveStart(e.target.value)} style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '0.35rem' }}>End Date (UTC)</label>
                        <input type="date" required value={leaveEnd} onChange={e => setLeaveEnd(e.target.value)} style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '0.35rem' }}>Reason / Description</label>
                      <textarea rows="3" required value={leaveReason} onChange={e => setLeaveReason(e.target.value)} placeholder="Provide context or document reference..." style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', resize: 'none', fontSize: '0.85rem' }} />
                    </div>

                    <button type="submit" style={{ padding: '0.75rem', borderRadius: '6px', background: 'var(--primary)', color: '#fff', border: 'none', fontWeight: 600, cursor: 'pointer' }}>
                      Submit Application
                    </button>
                  </form>
                </div>
              )}

              {/* Employee View Payslips */}
              {activeTab === 'my-payslips' && (
                <div className="glass-card">
                  <h3 style={{ marginBottom: '1.5rem' }}>Your Payroll Statement Statements</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {[
                      { id: 'pay_1', period: 'May 2026', basic: 30000, net: 48000, status: 'PAID' },
                      { id: 'pay_2', period: 'April 2026', basic: 30000, net: 48000, status: 'PAID' }
                    ].map(pay => (
                      <div key={pay.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', borderRadius: 'var(--radius)', backgroundColor: 'var(--muted)', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <FileText size={24} style={{ color: 'var(--primary)' }} />
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Salary Payslip — {pay.period}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>Net takehome: INR {pay.net.toLocaleString()} | Status: {pay.status}</span>
                          </div>
                        </div>
                        <a 
                          href={`/api/payroll/payslip/${pay.id}/pdf`}
                          download
                          style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '6px', background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)', textDecoration: 'none', fontSize: '0.8rem', cursor: 'pointer' }}
                        >
                          <Download size={14} />
                          <span>Download PDF</span>
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Manager Approvals Fallback */}
              {activeTab === 'manage-leaves' && (
                <div className="glass-card">
                  <h3 style={{ marginBottom: '1.5rem' }}>Pending Team Leave Approvals</h3>
                  {pendingLeaves.length === 0 ? (
                    <p style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>No pending leave requests in your approval queue.</p>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                            <th style={{ padding: '0.75rem' }}>Employee</th>
                            <th style={{ padding: '0.75rem' }}>Leave Type</th>
                            <th style={{ padding: '0.75rem' }}>Period</th>
                            <th style={{ padding: '0.75rem' }}>Days</th>
                            <th style={{ padding: '0.75rem' }}>Reason</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingLeaves.map(leave => (
                            <tr key={leave.id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '0.75rem', fontWeight: 600 }}>{leave.name}</td>
                              <td style={{ padding: '0.75rem' }}>{leave.leaveType}</td>
                              <td style={{ padding: '0.75rem' }}>{leave.startDate} to {leave.endDate}</td>
                              <td style={{ padding: '0.75rem' }}>{leave.totalDays}</td>
                              <td style={{ padding: '0.75rem', color: 'var(--muted-foreground)' }}>{leave.reason}</td>
                              <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                  <button 
                                    onClick={() => handleLeaveDecision(leave.id, 'APPROVED', leave.version)}
                                    style={{ padding: '0.35rem 0.75rem', borderRadius: '4px', background: 'var(--success)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                                  >
                                    <Check size={12} /> Approve
                                  </button>
                                  <button 
                                    onClick={() => handleLeaveDecision(leave.id, 'REJECTED', leave.version)}
                                    style={{ padding: '0.35rem 0.75rem', borderRadius: '4px', background: 'var(--danger)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                                  >
                                    <X size={12} /> Reject
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )
        )}
      </main>

      {/* RAG AI CHATBOT & VOICE DRAWER */}
      <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 1000 }}>
        {!chatOpen ? (
          <button 
            onClick={() => setChatOpen(true)}
            style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', boxShadow: '0 10px 15px -3px rgba(79,70,229,0.3)' }}
            aria-label="Open AI Chatbot"
          >
            <MessageSquare size={24} />
          </button>
        ) : (
          <div style={{ width: '360px', height: '500px', backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--muted)', borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>HR RAG Policy Bot</span>
              </div>
              <button onClick={() => setChatOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', fontSize: '0.8rem' }}>Close</button>
            </div>

            <div style={{ flexGrow: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {chatHistory.map((msg, i) => (
                <div key={i} style={{ alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                  <div style={{ padding: '0.75rem', borderRadius: 'var(--radius)', fontSize: '0.85rem', backgroundColor: msg.sender === 'user' ? 'var(--primary)' : 'var(--muted)', color: msg.sender === 'user' ? '#fff' : 'var(--foreground)' }}>
                    {msg.text}
                  </div>
                  {msg.sender === 'bot' && (
                    <button onClick={() => speakText(msg.text)} style={{ background: 'none', border: 'none', color: 'var(--muted-foreground)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem', marginTop: '0.25rem' }}>
                      <Volume2 size={12} /> <span>Speak</span>
                    </button>
                  )}
                </div>
              ))}
              {isTyping && <div style={{ alignSelf: 'flex-start', color: 'var(--muted-foreground)', fontSize: '0.75rem' }} className="pulse">AI is parsing policy docs...</div>}
            </div>

            <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button onClick={startSpeechRecognition} style={{ background: 'none', border: 'none', color: isListening ? 'var(--danger)' : 'var(--muted-foreground)', cursor: 'pointer' }} title="Speak to Bot" className={isListening ? 'pulse' : ''}>
                <Mic size={18} />
              </button>
              <input 
                type="text" 
                placeholder="Ask policies, leave rules..." 
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                style={{ flexGrow: 1, padding: '0.5rem', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '0.85rem', outline: 'none', backgroundColor: 'var(--background)', color: 'var(--foreground)' }}
              />
              <button onClick={handleSendChat} style={{ background: 'var(--primary)', border: 'none', borderRadius: '4px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
                <Send size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
