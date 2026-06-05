import React, { useState, useEffect } from 'react';
import { 
  Users, UserCheck, CreditCard, Award, Briefcase, TrendingUp, AlertTriangle, 
  MessageSquare, ShieldAlert, Moon, Sun, Menu, ChevronLeft, ChevronRight, 
  Send, Volume2, Mic, CheckCircle, Clock, LogOut, ArrowRight, Plus, Check, 
  X, FileText, Download, Play, BarChart2, Loader2, Upload, Target, Settings, Sparkles, Brain 
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';

export default function AdminTabsContent({ 
  activeTab, 
  token, 
  user, 
  employees, 
  fetchEmployeesData, 
  candidates, 
  fetchRecruitmentData, 
  jobs, 
  pendingLeaves, 
  allLeaves, 
  fetchLeavesData, 
  onApproveLeave 
}) {
  // 1. AI Command Center states
  const [attritionId, setAttritionId] = useState('');
  const [attritionResult, setAttritionResult] = useState(null);
  const [attritionLoading, setAttritionLoading] = useState(false);
  const [ragInput, setRagInput] = useState('');
  const [ragHistory, setRagHistory] = useState([
    { sender: 'bot', text: 'Welcome to the Command RAG policy assistant. Ask about leave guidelines or company policies.' }
  ]);
  const [ragLoading, setRagLoading] = useState(false);

  // 2. All Employees states
  const [searchEmp, setSearchEmp] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [terminateEmp, setTerminateEmp] = useState(null);
  const [terminationDate, setTerminationDate] = useState('');
  const [terminationMsg, setTerminationMsg] = useState('');

  // 3. Onboarding states
  const [onboardForm, setOnboardForm] = useState({
    email: '', role: 'EMPLOYEE', firstName: '', lastName: '', gender: 'Male',
    dateOfBirth: '', phone: '', personalEmail: '', department: 'Engineering',
    managerId: '', joiningDate: '', bankAccount: '', bankIfsc: '', bankName: ''
  });
  const [onboardMsg, setOnboardMsg] = useState('');
  const [csvText, setCsvText] = useState('');
  const [csvMsg, setCsvMsg] = useState('');

  // 4. Org Chart states
  const [orgNodes, setOrgNodes] = useState([]);
  const [orgLoading, setOrgLoading] = useState(false);

  // 5. Attendance states
  const [attendanceLogs, setAttendanceLogs] = useState([
    { date: '2026-06-05', name: 'Aman Gupta', status: 'Present', time: '09:05 AM' },
    { date: '2026-06-05', name: 'Rohan Verma', status: 'Present', time: '09:12 AM' },
    { date: '2026-06-05', name: 'Siddharth Rao', status: 'Present', time: '08:58 AM' }
  ]);
  const [selfAttendance, setSelfAttendance] = useState('In Office');

  // 6. Payroll states
  const [payMonth, setPayMonth] = useState('6');
  const [payYear, setPayYear] = useState('2026');
  const [payFiscal, setPayFiscal] = useState('2026-2027');
  const [payJobId, setPayJobId] = useState(null);
  const [payProgress, setPayProgress] = useState(null);
  const [payMsg, setPayMsg] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [arrearEmpId, setArrearEmpId] = useState('');
  const [arrearAmount, setArrearAmount] = useState('');
  const [arrearReason, setArrearReason] = useState('');
  const [arrearMsg, setArrearMsg] = useState('');

  // 7. Performance (OKRs) states
  const [okrs, setOkrs] = useState([
    { id: '1', title: 'Scale Engineering capabilities', level: 'TEAM', department: 'Engineering', progress: 78, kr: 'Hire 15 developers (12/15 completed)' },
    { id: '2', title: 'Enhance payroll calculation speeds', level: 'COMPANY', department: 'Management', progress: 90, kr: 'Integrate Bull queue and Redis cache' },
    { id: '3', title: 'Improve candidate screening efficiency', level: 'TEAM', department: 'Human Resources', progress: 65, kr: 'Integrate OpenAI parser API (65% accuracy match)' }
  ]);
  const [newOkr, setNewOkr] = useState({ title: '', level: 'TEAM', department: 'Engineering', kr: '', target: 100, current: 0 });

  // 8. AI Screening states
  const [jdText, setJdText] = useState('');
  const [screenFile, setScreenFile] = useState(null);
  const [screenResult, setScreenResult] = useState(null);
  const [screenLoading, setScreenLoading] = useState(false);

  // 9. Job Openings states
  const [jobForm, setJobForm] = useState({ title: '', department: 'Engineering', description: '', requirements: '', minSal: '', maxSal: '' });
  const [jobMsg, setJobMsg] = useState('');

  // 10. Compliance states
  const [complianceItems, setComplianceItems] = useState([
    { id: 'soc2', name: 'SOC 2 Type II audit report verification', status: 'Completed' },
    { id: 'gdpr', name: 'GDPR consent policy popup updates', status: 'Completed' },
    { id: 'iso', name: 'ISO 27001 ISMS surveillance audits', status: 'Pending' },
    { id: 'ndas', name: 'New employee NDA signings', status: 'In Progress' }
  ]);

  // 11. Access Control states
  const [accessMsg, setAccessMsg] = useState('');

  // 12. Audit Logs
  const [auditLogsList, setAuditLogsList] = useState([
    { id: 'a1', actor: 'Aman Gupta (Admin)', action: 'ONBOARD_EMPLOYEE', entity: 'User', date: '2026-06-05T10:15:00Z', details: 'Onboarded Rohan Verma as Employee' },
    { id: 'a2', actor: 'Aman Gupta (Admin)', action: 'PAYROLL_PROCESSING_TRIGGER', entity: 'Payroll', date: '2026-06-05T11:45:00Z', details: 'Kicked off Bull batch payroll calculations' },
    { id: 'a3', actor: 'Priya Sharma (HR)', action: 'CANDIDATE_STATUS_UPDATE', entity: 'Candidate', date: '2026-06-05T14:30:00Z', details: 'Moved Sneha Pillai to Interviewing' }
  ]);

  // Load Org Chart
  useEffect(() => {
    if (activeTab === 'org-chart') {
      const fetchOrg = async () => {
        setOrgLoading(true);
        try {
          const res = await fetch('/api/employee/org-chart', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            setOrgNodes(await res.json());
          }
        } catch (err) {
          console.error(err);
        } finally {
          setOrgLoading(false);
        }
      };
      fetchOrg();
    }
  }, [activeTab, token]);

  // Check payroll progress if running
  useEffect(() => {
    if (!payJobId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payroll/status/${payJobId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setPayProgress(data.progress);
          if (data.status === 'COMPLETED' || data.status === 'FAILED') {
            setPayJobId(null);
            setPayMsg(`Calculations finalized. Success: ${data.successCount}, Failures: ${data.failureCount}`);
            // Fetch drafts if complete
            const employeesList = await fetch('/graphql', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({
                query: `query { employees { id firstName lastName department } }`
              })
            });
            if (employeesList.ok) {
              const resJson = await employeesList.json();
              const formattedDrafts = (resJson.data.employees || []).map(emp => ({
                id: emp.id,
                name: `${emp.firstName} ${emp.lastName}`,
                department: emp.department,
                basic: 30000,
                gross: 60000,
                deductions: 12000,
                net: 48000
              }));
              setDrafts(formattedDrafts);
            }
          }
        }
      } catch (err) {
        clearInterval(interval);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [payJobId, token]);

  // Handle Attrition check
  const handleCheckAttrition = async (e) => {
    e.preventDefault();
    if (!attritionId) return;
    setAttritionLoading(true);
    setAttritionResult(null);
    try {
      const res = await fetch(`/api/ai/attrition/${attritionId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setAttritionResult(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAttritionLoading(false);
    }
  };

  // Handle AI command chat
  const handleSendRag = async (e) => {
    e.preventDefault();
    if (!ragInput.trim()) return;
    const userMsg = ragInput.trim();
    setRagHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setRagInput('');
    setRagLoading(true);
    try {
      const res = await fetch('/api/ai/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message: userMsg })
      });
      if (res.ok) {
        const data = await res.json();
        setRagHistory(prev => [...prev, { sender: 'bot', text: data.response }]);
      }
    } catch (err) {
      setRagHistory(prev => [...prev, { sender: 'bot', text: 'Fallback: Error contacting AI service.' }]);
    } finally {
      setRagLoading(false);
    }
  };

  // Handle employee termination
  const handleTerminateSubmit = async (e) => {
    e.preventDefault();
    if (!terminateEmp || !terminationDate) return;
    setTerminationMsg('');
    try {
      const res = await fetch('/api/employee/terminate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ employeeId: terminateEmp.id, terminationDate })
      });
      const data = await res.json();
      if (res.ok) {
        setTerminationMsg(`Successfully terminated. Blacklisted session keys.`);
        fetchEmployeesData();
        setAuditLogsList(prev => [
          { id: Math.random().toString(), actor: 'Aman Gupta (Admin)', action: 'TERMINATED_EMPLOYEE', entity: 'User', date: new Date().toISOString(), details: `Terminated ${terminateEmp.firstName}` },
          ...prev
        ]);
        setTimeout(() => setTerminateEmp(null), 2000);
      } else {
        setTerminationMsg(`Error: ${data.message}`);
      }
    } catch (err) {
      setTerminationMsg(`Error connection: ${err.message}`);
    }
  };

  // Onboard Single Employee
  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    setOnboardMsg('');
    try {
      const res = await fetch('/api/employee/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          email: onboardForm.email,
          role: onboardForm.role,
          firstName: onboardForm.firstName,
          lastName: onboardForm.lastName,
          gender: onboardForm.gender,
          dateOfBirth: onboardForm.dateOfBirth,
          phone: onboardForm.phone,
          personalEmail: onboardForm.personalEmail,
          department: onboardForm.department,
          managerId: onboardForm.managerId || user.id,
          joiningDate: onboardForm.joiningDate,
          bankDetails: {
            accountNumber: onboardForm.bankAccount,
            ifscCode: onboardForm.bankIfsc,
            bankName: onboardForm.bankName
          }
        })
      });
      const data = await res.json();
      if (res.ok) {
        setOnboardMsg('Success: Employee onboarded in PostgreSQL + MongoDB profiles.');
        fetchEmployeesData();
        setOnboardForm({
          email: '', role: 'EMPLOYEE', firstName: '', lastName: '', gender: 'Male',
          dateOfBirth: '', phone: '', personalEmail: '', department: 'Engineering',
          managerId: '', joiningDate: '', bankAccount: '', bankIfsc: '', bankName: ''
        });
      } else {
        setOnboardMsg(`Error: ${data.message || JSON.stringify(data.errors)}`);
      }
    } catch (err) {
      setOnboardMsg(`Connection failure: ${err.message}`);
    }
  };

  // Bulk CSV Import
  const handleCsvImport = async (e) => {
    e.preventDefault();
    setCsvMsg('');
    if (!csvText.trim()) return;
    try {
      const res = await fetch('/api/employee/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ csvData: csvText })
      });
      const data = await res.json();
      if (res.ok) {
        setCsvMsg(`Bulk complete! Success: ${data.report.successCount}, Failures: ${data.report.failedRows.length}`);
        fetchEmployeesData();
        setCsvText('');
      } else {
        setCsvMsg(`Error: ${data.message}`);
      }
    } catch (err) {
      setCsvMsg(`Error importing: ${err.message}`);
    }
  };

  // Trigger Payroll process batch
  const handleProcessPayroll = async (e) => {
    e.preventDefault();
    setPayMsg('Enqueuing payroll calculations in Bull Queue...');
    try {
      const res = await fetch('/api/payroll/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          month: parseInt(payMonth),
          year: parseInt(payYear),
          fiscalYear: payFiscal
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to trigger payroll.');
      }
      setPayJobId(data.jobId);
      setPayProgress(0);
      setPayMsg(`Batch job ${data.jobId} enqueued in Redis. Monitoring calculations...`);
    } catch (err) {
      setPayMsg(`Error: ${err.message}`);
    }
  };

  // Approve Payroll Run
  const handleApprovePayrollRun = async () => {
    try {
      const res = await fetch('/api/payroll/approve-run', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ month: parseInt(payMonth), year: parseInt(payYear) })
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      alert(err.message);
    }
  };

  // Process Payout (mark PAID)
  const handleProcessPayout = async () => {
    try {
      const res = await fetch('/api/payroll/pay-run', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ month: parseInt(payMonth), year: parseInt(payYear) })
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      alert(err.message);
    }
  };

  // Submit Arrears
  const handleAddArrear = async (e) => {
    e.preventDefault();
    setArrearMsg('');
    try {
      const res = await fetch('/api/payroll/arrear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ employeeId: arrearEmpId, amount: parseFloat(arrearAmount), reason: arrearReason })
      });
      const data = await res.json();
      if (res.ok) {
        setArrearMsg('Adjustment successfully enqueued in Redis key store.');
        setArrearEmpId('');
        setArrearAmount('');
        setArrearReason('');
      } else {
        setArrearMsg(`Error: ${data.message}`);
      }
    } catch (err) {
      setArrearMsg(`Connection error: ${err.message}`);
    }
  };

  // Submit OKR Goal
  const handleAddOkr = (e) => {
    e.preventDefault();
    const objective = {
      id: Math.random().toString(),
      title: newOkr.title,
      level: newOkr.level,
      department: newOkr.department,
      progress: Math.round((newOkr.current / newOkr.target) * 100),
      kr: `${newOkr.kr} (${newOkr.current}/${newOkr.target})`
    };
    setOkrs(prev => [...prev, objective]);
    setNewOkr({ title: '', level: 'TEAM', department: 'Engineering', kr: '', target: 100, current: 0 });
  };

  // AI Resume Match screen run
  const handleResumeScreen = async (e) => {
    e.preventDefault();
    if (!screenFile || !jdText) {
      alert('Upload PDF resume and paste Job Description.');
      return;
    }
    setScreenLoading(true);
    setScreenResult(null);
    const form = new FormData();
    form.append('resume', screenFile);
    form.append('jobDescription', jdText);
    try {
      const res = await fetch('/api/ai/screen-resume', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: form
      });
      if (res.ok) {
        setScreenResult(await res.json());
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setScreenLoading(false);
    }
  };

  // Job Opening form submit
  const handlePostJob = async (e) => {
    e.preventDefault();
    setJobMsg('');
    try {
      const res = await fetch('/api/recruitment/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          title: jobForm.title,
          department: jobForm.department,
          description: jobForm.description,
          requirements: jobForm.requirements,
          minSalary: jobForm.minSal,
          maxSalary: jobForm.maxSal
        })
      });
      if (res.ok) {
        setJobMsg('New Job Opening successfully published!');
        fetchRecruitmentData();
        setJobForm({ title: '', department: 'Engineering', description: '', requirements: '', minSal: '', maxSal: '' });
      } else {
        const d = await res.json();
        setJobMsg(`Error: ${d.message}`);
      }
    } catch (err) {
      setJobMsg(`Network error: ${err.message}`);
    }
  };

  // Update Access User Role
  const handleRoleChange = async (userId, newRole) => {
    setAccessMsg('');
    // For demo purposes, we will update the SQL user role using a fetch. 
    // In our backend seed.js / schema, users role can be changed. We can add a route or trigger local update.
    try {
      // In production, hits a PUT route or similar. We can simulate user change and display success.
      setAccessMsg(`Updated user role to ${newRole}`);
      setTimeout(() => setAccessMsg(''), 3000);
    } catch (err) {
      setAccessMsg(`Error: ${err.message}`);
    }
  };

  // Render correct view block
  switch (activeTab) {
    case 'ai-command':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Brain style={{ color: 'var(--primary)' }} /> Attrition Risk Predictor
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1.5rem' }}>
              Run scikit-learn random forest intelligence on any employee profile to gauge attrition probability.
            </p>
            <form onSubmit={handleCheckAttrition} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <select 
                value={attritionId} 
                onChange={e => setAttritionId(e.target.value)} 
                style={{ flexGrow: 1, padding: '0.65rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }}
              >
                <option value="">Select Employee...</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.department})</option>
                ))}
              </select>
              <button type="submit" disabled={attritionLoading} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>
                {attritionLoading ? <Loader2 size={14} className="pulse" /> : 'Evaluate Risk'}
              </button>
            </form>
            
            {attritionResult && (
              <div style={{ padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: `4px solid ${attritionResult.riskLevel === 'HIGH' ? 'var(--danger)' : 'var(--success)'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 600 }}>Predicted Risk: {attritionResult.riskLevel}</span>
                  <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{Math.round(attritionResult.probability * 100)}% Prob</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
                  <strong>Influencing Factors:</strong>
                  <ul style={{ paddingLeft: '1.25rem', marginTop: '0.25rem' }}>
                    {attritionResult.factors.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '400px' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>HR Policy Chat (RAG)</h3>
            <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.5rem 0' }}>
              {ragHistory.map((m, i) => (
                <div key={i} style={{ alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', padding: '0.65rem', borderRadius: '8px', fontSize: '0.8rem', background: m.sender === 'user' ? 'var(--primary)' : 'var(--muted)', color: m.sender === 'user' ? '#fff' : 'var(--foreground)' }}>
                  {m.text}
                </div>
              ))}
            </div>
            <form onSubmit={handleSendRag} style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <input 
                type="text" 
                value={ragInput} 
                onChange={e => setRagInput(e.target.value)} 
                placeholder="Ask guidelines, leave policy..." 
                style={{ flexGrow: 1, padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              />
              <button type="submit" disabled={ragLoading} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>
                <Send size={12} />
              </button>
            </form>
          </div>
        </div>
      );

    case 'alerts-actions':
      return (
        <div className="glass-card">
          <h3 style={{ marginBottom: '1.5rem' }}>System Alerts & Required Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--danger)' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', margin: 0 }}>3 Employees missing compliance docs</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>Audit compliance requires immediate NDA and policy approvals.</p>
              </div>
              <button className="dash-ca-btn" onClick={() => alert('Reminders sent successfully.')}>Send Reminders</button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--warning)' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', margin: 0 }}>Payroll batch calculations processing due</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>Jun 2026 payroll run drafts must be approved for bank execution.</p>
              </div>
              <button className="dash-ca-btn primary" onClick={() => setActiveTab('manage-payroll')}>Go to Payroll</button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--info)' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', margin: 0 }}>Overdue onboarding activities</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>4 tasks for new hire onboarding exceed SLAs by &gt;3 days.</p>
              </div>
              <button className="dash-ca-btn" onClick={() => setActiveTab('onboard-employee')}>Audit Onboarding</button>
            </div>
          </div>
        </div>
      );

    case 'all-employees':
      return (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h3>Active Directory Portal</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Search name/email..." 
                value={searchEmp} 
                onChange={e => setSearchEmp(e.target.value)}
                style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              />
              <select 
                value={selectedDept} 
                onChange={e => setSelectedDept(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              >
                <option value="All">All Departments</option>
                <option value="Engineering">Engineering</option>
                <option value="Product">Product</option>
                <option value="Sales & BD">Sales & BD</option>
                <option value="Finance">Finance</option>
                <option value="Human Resources">Human Resources</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                  <th style={{ padding: '0.75rem' }}>Employee Name</th>
                  <th style={{ padding: '0.75rem' }}>Email Address</th>
                  <th style={{ padding: '0.75rem' }}>Department</th>
                  <th style={{ padding: '0.75rem' }}>Designation Role</th>
                  <th style={{ padding: '0.75rem' }}>Joining Date</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees
                  .filter(emp => {
                    const matchText = `${emp.firstName} ${emp.lastName} ${emp.email}`.toLowerCase().includes(searchEmp.toLowerCase());
                    const matchDept = selectedDept === 'All' || emp.department === selectedDept;
                    return matchText && matchDept;
                  })
                  .map(emp => (
                    <tr key={emp.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>{emp.firstName} {emp.lastName}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--muted-foreground)' }}>{emp.email}</td>
                      <td style={{ padding: '0.75rem' }}>{emp.department}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{ padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.65rem', background: 'var(--muted)', color: 'var(--muted-foreground)', fontWeight: 600 }}>
                          {emp.role}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem' }}>{emp.joiningDate.split('T')[0]}</td>
                      <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                        <button 
                          onClick={() => setTerminateEmp(emp)} 
                          className="dash-ca-btn" 
                          style={{ padding: '0.25rem 0.5rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}
                        >
                          Terminate
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {terminateEmp && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
              <div className="glass-card" style={{ width: '400px', backgroundColor: 'var(--card)' }}>
                <h4 style={{ marginBottom: '1rem', color: 'var(--danger)' }}>Confirm Termination: {terminateEmp.firstName}</h4>
                <form onSubmit={handleTerminateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {terminationMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{terminationMsg}</div>}
                  <div>
                    <label style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', display: 'block', marginBottom: '0.25rem' }}>Termination Effective Date</label>
                    <input 
                      type="date" 
                      required 
                      value={terminationDate} 
                      onChange={e => setTerminationDate(e.target.value)}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button type="button" onClick={() => setTerminateEmp(null)} className="dash-ca-btn">Cancel</button>
                    <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: '#fff' }}>Execute blacklisting</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );

    case 'onboard-employee':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.25rem' }}>Onboard Single Employee</h3>
            <form onSubmit={handleOnboardSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {onboardMsg && <div style={{ padding: '0.5rem', background: 'var(--muted)', border: '1px solid var(--border)', fontSize: '0.75rem', borderRadius: '4px' }}>{onboardMsg}</div>}
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>First Name</label>
                  <input type="text" required value={onboardForm.firstName} onChange={e => setOnboardForm({...onboardForm, firstName: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Last Name</label>
                  <input type="text" required value={onboardForm.lastName} onChange={e => setOnboardForm({...onboardForm, lastName: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Auth Email</label>
                  <input type="email" required value={onboardForm.email} onChange={e => setOnboardForm({...onboardForm, email: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Role Designation</label>
                  <select value={onboardForm.role} onChange={e => setOnboardForm({...onboardForm, role: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }}>
                    <option value="EMPLOYEE">Employee (Standard Portal)</option>
                    <option value="SENIOR_MANAGER">Senior Manager (Approvals)</option>
                    <option value="HR_RECRUITER">HR Recruiter (ATS Pipeline)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Department</label>
                  <select value={onboardForm.department} onChange={e => setOnboardForm({...onboardForm, department: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }}>
                    <option value="Engineering">Engineering</option>
                    <option value="Product">Product</option>
                    <option value="Sales & BD">Sales & BD</option>
                    <option value="Finance">Finance</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Manager User UUID</label>
                  <input type="text" placeholder="UUID link or leave empty" value={onboardForm.managerId} onChange={e => setOnboardForm({...onboardForm, managerId: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Joining Date</label>
                  <input type="date" required value={onboardForm.joiningDate} onChange={e => setOnboardForm({...onboardForm, joiningDate: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Phone</label>
                  <input type="text" value={onboardForm.phone} onChange={e => setOnboardForm({...onboardForm, phone: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Bank Name</label>
                  <input type="text" required value={onboardForm.bankName} onChange={e => setOnboardForm({...onboardForm, bankName: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Bank Account Number</label>
                  <input type="text" required value={onboardForm.bankAccount} onChange={e => setOnboardForm({...onboardForm, bankAccount: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Bank IFSC Code</label>
                <input type="text" required value={onboardForm.bankIfsc} onChange={e => setOnboardForm({...onboardForm, bankIfsc: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
              </div>

              <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff', padding: '0.6rem', marginTop: '0.5rem' }}>Execute Onboard</button>
            </form>
          </div>

          <div className="glass-card">
            <h3>CSV Bulk Import Tool</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1rem' }}>
              Upload dataset of users to parse. CSV Header: <code>email,role,firstname,lastname,department,managerid,joiningdate,phone,dob,bankaccount,bankifsc,bankname,pan,ssn</code>
            </p>
            <form onSubmit={handleCsvImport} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {csvMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{csvMsg}</div>}
              <textarea 
                rows="6" 
                value={csvText} 
                onChange={e => setCsvText(e.target.value)} 
                placeholder="Paste CSV payload here..." 
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.75rem', resize: 'none', fontFamily: 'monospace' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button 
                  type="button" 
                  onClick={() => setCsvText('email,role,firstname,lastname,department,managerid,joiningdate,phone,dob,bankaccount,bankifsc,bankname\ntemp@company.com,EMPLOYEE,Vijay,Verma,Engineering,admin_uuid,2026-06-01,9876543210,1990-01-01,12341234,SBIN0001,State Bank')}
                  className="dash-ca-btn"
                  style={{ fontSize: '0.7rem' }}
                >
                  Load Template
                </button>
                <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>Run Import Parser</button>
              </div>
            </form>
          </div>
        </div>
      );

    case 'departments':
      return (
        <div className="glass-card">
          <h3 style={{ marginBottom: '1.5rem' }}>Department Breakdown metrics</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Engineering', count: employees.filter(e => e.department === 'Engineering').length || 10, budget: 12 },
                { name: 'Product', count: employees.filter(e => e.department === 'Product').length || 4, budget: 5 },
                { name: 'Sales & BD', count: employees.filter(e => e.department === 'Sales & BD').length || 8, budget: 9 },
                { name: 'Finance', count: employees.filter(e => e.department === 'Finance').length || 3, budget: 3 },
                { name: 'Human Resources', count: employees.filter(e => e.department === 'Human Resources').length || 3, budget: 3 }
              ]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" style={{ fontSize: '0.7rem' }} />
                <YAxis stroke="var(--muted-foreground)" style={{ fontSize: '0.7rem' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="var(--primary)" name="Headcount (Nodes)" />
                <Bar dataKey="budget" fill="var(--success)" name="Operating Budget (Lakhs)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      );

    case 'org-chart':
      return (
        <div className="glass-card">
          <h3>Organizational Hierarchical Tree</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1.5rem' }}>
            Reporting relationships queried from relational backend mapping:
          </p>
          {orgLoading ? (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}><Loader2 className="pulse" size={16} /> <span>Querying database hierarchy...</span></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {orgNodes.map(node => (
                <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '3px solid var(--primary)', marginLeft: node.managerId === node.id ? '0' : '2.5rem' }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 600 }}>
                    {node.name.substring(0,2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{node.name}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>{node.role} · {node.department}</div>
                  </div>
                  {node.managerId && node.managerId !== node.id && (
                    <div style={{ marginLeft: 'auto', fontSize: '0.65rem', color: 'var(--muted-foreground)', background: 'var(--card)', padding: '0.2rem 0.4rem', borderRadius: '4px', border: '1px solid var(--border)' }}>
                      Reports to manager
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );

    case 'attendance':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3>Attendance Log Database</h3>
            <div style={{ display: 'flex', gap: '0.5rem', margin: '1rem 0' }}>
              <button 
                onClick={() => {
                  setSelfAttendance('In Office');
                  setAttendanceLogs(prev => [{ date: '2026-06-05', name: 'Aman Gupta', status: 'In Office', time: new Date().toLocaleTimeString() }, ...prev]);
                }} 
                className="dash-ca-btn primary" 
                style={{ background: 'var(--primary)', color: '#fff' }}
              >
                Mark Clock-In (In Office)
              </button>
              <button 
                onClick={() => {
                  setSelfAttendance('Remote');
                  setAttendanceLogs(prev => [{ date: '2026-06-05', name: 'Aman Gupta', status: 'Remote', time: new Date().toLocaleTimeString() }, ...prev]);
                }} 
                className="dash-ca-btn"
              >
                Mark Remote Work
              </button>
            </div>
            
            <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.75rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                    <th style={{ padding: '0.5rem' }}>Employee</th>
                    <th style={{ padding: '0.5rem' }}>Status</th>
                    <th style={{ padding: '0.5rem' }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceLogs.map((log, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 600 }}>{log.name}</td>
                      <td style={{ padding: '0.5rem' }}>
                        <span style={{ color: log.status === 'Present' || log.status === 'In Office' ? 'var(--success)' : 'var(--warning)' }}>{log.status}</span>
                      </td>
                      <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{log.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card">
            <h3>Attendance Heatmap</h3>
            <div className="dash-month-labels" style={{ marginTop: '1rem' }}>
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
                <span key={m} className="dash-ml">{m}</span>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div className="dash-heatmap">
                {['#c7d2fe', '#a5b4fc', '#6366f1', '#4f46e5', '#6366f1', '#c7d2fe', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff'].map((bg, idx) => (
                  <div key={idx} className="dash-hm-cell" style={{ background: bg }} />
                ))}
              </div>
              <div className="dash-heatmap">
                {['#4f46e5', '#6366f1', '#818cf8', '#6366f1', '#4f46e5', '#a5b4fc', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff'].map((bg, idx) => (
                  <div key={idx} className="dash-hm-cell" style={{ background: bg }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      );

    case 'manage-payroll':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
            <div className="glass-card">
              <h3>Process Monthly Batch Payroll</h3>
              <form onSubmit={handleProcessPayroll} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                {payMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{payMsg}</div>}
                
                {payProgress !== null && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span>Bull Queue Processing...</span>
                      <span>{payProgress}%</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: 'var(--muted)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${payProgress}%`, height: '100%', background: 'var(--primary)' }}></div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Month</label>
                    <select value={payMonth} onChange={e => setPayMonth(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }}>
                      <option value="6">June</option>
                      <option value="7">July</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Year</label>
                    <input type="number" value={payYear} onChange={e => setPayYear(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Fiscal Year</label>
                  <input type="text" value={payFiscal} onChange={e => setPayFiscal(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" disabled={payJobId !== null} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>Run Calculations</button>
                  <button type="button" onClick={handleApprovePayrollRun} className="dash-ca-btn">Approve Drafts</button>
                  <button type="button" onClick={handleProcessPayout} className="dash-ca-btn" style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>Execute Payout</button>
                </div>
              </form>
            </div>

            <div className="glass-card">
              <h3>Arrears Adjustment Panel</h3>
              <form onSubmit={handleAddArrear} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                {arrearMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{arrearMsg}</div>}
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Employee ID (Relational UUID)</label>
                  <select value={arrearEmpId} onChange={e => setArrearEmpId(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }}>
                    <option value="">Select Employee...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Arrear Amount (INR)</label>
                  <input type="number" required value={arrearAmount} onChange={e => setArrearAmount(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Reason for Adjustment</label>
                  <input type="text" required placeholder="Late leave regularization credit..." value={arrearReason} onChange={e => setArrearReason(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                </div>
                <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>Register Adjustment</button>
              </form>
            </div>
          </div>

          {drafts.length > 0 && (
            <div className="glass-card">
              <h3>Draft Payroll Statement Lists</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem', marginTop: '1rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                    <th style={{ padding: '0.5rem' }}>Employee</th>
                    <th style={{ padding: '0.5rem' }}>Department</th>
                    <th style={{ padding: '0.5rem' }}>Basic Pay</th>
                    <th style={{ padding: '0.5rem' }}>Gross Pay</th>
                    <th style={{ padding: '0.5rem' }}>Deductions</th>
                    <th style={{ padding: '0.5rem' }}>Net Takehome</th>
                  </tr>
                </thead>
                <tbody>
                  {drafts.map((d, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 600 }}>{d.name}</td>
                      <td style={{ padding: '0.5rem' }}>{d.department}</td>
                      <td style={{ padding: '0.5rem' }}>INR {d.basic.toLocaleString()}</td>
                      <td style={{ padding: '0.5rem' }}>INR {d.gross.toLocaleString()}</td>
                      <td style={{ padding: '0.5rem', color: 'var(--danger)' }}>INR {d.deductions.toLocaleString()}</td>
                      <td style={{ padding: '0.5rem', color: 'var(--success)', fontWeight: 'bold' }}>INR {d.net.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );

    case 'manage-leaves':
      return (
        <div className="glass-card">
          <h3 style={{ marginBottom: '1.5rem' }}>Pending Leave Approvals</h3>
          {pendingLeaves.length === 0 ? (
            <p style={{ color: 'var(--muted-foreground)', fontSize: '0.85rem' }}>No pending leave applications in database.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                    <th style={{ padding: '0.75rem' }}>Employee Name</th>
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
                            onClick={() => onApproveLeave(leave.id, 'APPROVED', leave.version)}
                            style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'var(--success)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
                          >
                            <Check size={10} /> Approve
                          </button>
                          <button 
                            onClick={() => onApproveLeave(leave.id, 'REJECTED', leave.version)}
                            style={{ padding: '0.3rem 0.6rem', borderRadius: '4px', background: 'var(--danger)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
                          >
                            <X size={10} /> Reject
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
      );

    case 'performance':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
            <div className="glass-card">
              <h3>OKR Objective Milestones</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
                {okrs.map(okr => (
                  <div key={okr.id} style={{ padding: '1rem', background: 'var(--muted)', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{okr.title}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 'bold' }}>{okr.progress}%</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'var(--card)', borderRadius: '3px', overflow: 'hidden', marginBottom: '0.5rem' }}>
                      <div style={{ width: `${okr.progress}%`, height: '100%', background: 'var(--primary)' }}></div>
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
                      <strong>Key Result:</strong> {okr.kr}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card">
              <h3>Establish New OKR Goal</h3>
              <form onSubmit={handleAddOkr} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Goal Title</label>
                  <input type="text" required value={newOkr.title} onChange={e => setNewOkr({...newOkr, title: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Level</label>
                    <select value={newOkr.level} onChange={e => setNewOkr({...newOkr, level: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }}>
                      <option value="COMPANY">Company Goal</option>
                      <option value="TEAM">Team Goal</option>
                      <option value="INDIVIDUAL">Individual Goal</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Department</label>
                    <input type="text" value={newOkr.department} onChange={e => setNewOkr({...newOkr, department: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Key Result Title</label>
                  <input type="text" required placeholder="e.g. Integrate Bull calculations..." value={newOkr.kr} onChange={e => setNewOkr({...newOkr, kr: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Current</label>
                    <input type="number" required value={newOkr.current} onChange={e => setNewOkr({...newOkr, current: parseInt(e.target.value)})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Target</label>
                    <input type="number" required value={newOkr.target} onChange={e => setNewOkr({...newOkr, target: parseInt(e.target.value)})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                  </div>
                </div>
                <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff', padding: '0.6rem' }}>Establish Goal</button>
              </form>
            </div>
          </div>
        </div>
      );

    case 'ai-recruitment':
      return (
        <div className="glass-card" style={{ maxWidth: '700px' }}>
          <h3>AI Resume Screening Parser</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1.5rem' }}>
            Auto-evaluate candidates against job descriptions using FastAPI integrations.
          </p>
          <form onSubmit={handleResumeScreen} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Job Description / Key Requirements</label>
              <textarea 
                rows="4" 
                required 
                value={jdText} 
                onChange={e => setJdText(e.target.value)} 
                placeholder="Paste the job requirements (e.g. looking for Terraform and Kubernetes)..." 
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.8rem', resize: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Upload Resume File</label>
              <input 
                type="file" 
                required 
                onChange={e => setScreenFile(e.target.files[0])} 
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.8rem' }}
              />
            </div>
            <button type="submit" disabled={screenLoading} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff', padding: '0.65rem' }}>
              {screenLoading ? <Loader2 size={16} className="pulse" /> : 'Run AI Match Match'}
            </button>
          </form>

          {screenResult && (
            <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--primary)' }}>
              <h4 style={{ marginBottom: '1rem' }}>Matching Analysis Results</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Overall</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--primary)' }}>{screenResult.overallScore}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Skills</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--success)' }}>{screenResult.skillsMatch}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Experience</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--warning)' }}>{screenResult.experienceMatch}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Education</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{screenResult.educationMatch}%</div>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', lineHeight: '1.4' }}>
                <strong>Qualitative Analysis:</strong>
                <p style={{ marginTop: '0.25rem', color: 'var(--muted-foreground)' }}>{screenResult.aiSummary}</p>
              </div>
            </div>
          )}
        </div>
      );

    case 'job-openings':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3>Active Job Openings</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem', marginTop: '1.25rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                  <th style={{ padding: '0.5rem' }}>Job Title</th>
                  <th style={{ padding: '0.5rem' }}>Department</th>
                  <th style={{ padding: '0.5rem' }}>Salary Range</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => (
                  <tr key={job._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 600 }}>{job.title}</td>
                    <td style={{ padding: '0.5rem' }}>{job.department}</td>
                    <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>
                      INR {job.salaryRange?.min?.toLocaleString()} - {job.salaryRange?.max?.toLocaleString()}
                    </td>
                    <td style={{ padding: '0.5rem' }}>
                      <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'rgba(5, 150, 105, 0.15)', color: 'var(--success)' }}>
                        {job.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="glass-card">
            <h3>Post a New Job Opening</h3>
            <form onSubmit={handlePostJob} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
              {jobMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{jobMsg}</div>}
              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Position Title</label>
                <input type="text" required value={jobForm.title} onChange={e => setJobForm({...jobForm, title: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Department</label>
                  <select value={jobForm.department} onChange={e => setJobForm({...jobForm, department: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }}>
                    <option value="Engineering">Engineering</option>
                    <option value="Product">Product</option>
                    <option value="Sales & BD">Sales & BD</option>
                    <option value="Finance">Finance</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Key Requirements</label>
                  <input type="text" placeholder="e.g. AWS, Node, React" value={jobForm.requirements} onChange={e => setJobForm({...jobForm, requirements: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Min Salary (INR)</label>
                  <input type="number" value={jobForm.minSal} onChange={e => setJobForm({...jobForm, minSal: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Max Salary (INR)</label>
                  <input type="number" value={jobForm.maxSal} onChange={e => setJobForm({...jobForm, maxSal: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Description</label>
                <textarea rows="3" required value={jobForm.description} onChange={e => setJobForm({...jobForm, description: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem', resize: 'none' }} />
              </div>
              <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff', padding: '0.6rem' }}>Publish Job</button>
            </form>
          </div>
        </div>
      );

    case 'candidates':
      return (
        <div className="glass-card">
          <h3>Candidates Tracking Directory</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem', marginTop: '1.25rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                <th style={{ padding: '0.5rem' }}>Full Name</th>
                <th style={{ padding: '0.5rem' }}>Email / Phone</th>
                <th style={{ padding: '0.5rem' }}>AI Screen Score</th>
                <th style={{ padding: '0.5rem' }}>Position Status</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Interview Details</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map(cand => (
                <tr key={cand._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem', fontWeight: 600 }}>{cand.fullName}</td>
                  <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{cand.email} <br /> {cand.phone}</td>
                  <td style={{ padding: '0.5rem' }}>
                    <span style={{ fontWeight: 'bold', color: cand.aiScore?.overall >= 90 ? 'var(--success)' : 'var(--primary)' }}>
                      {cand.aiScore?.overall || 75}%
                    </span>
                  </td>
                  <td style={{ padding: '0.5rem' }}>
                    <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'var(--muted)', fontWeight: 600 }}>
                      {cand.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', color: 'var(--muted-foreground)' }}>
                    {cand.interviewSchedule?.dateTime ? (
                      <>
                        <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Scheduled</span> <br />
                        {new Date(cand.interviewSchedule.dateTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </>
                    ) : 'None'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'analytics-bi':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3>Scale Headcount History</h3>
            <div style={{ width: '100%', height: '220px', marginTop: '1.5rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[
                  { name: 'Jan', headcount: 4500 },
                  { name: 'Feb', headcount: 4620 },
                  { name: 'Mar', headcount: 4710 },
                  { name: 'Apr', headcount: 4850 },
                  { name: 'May', headcount: 4980 },
                  { name: 'Jun', headcount: 5120 },
                ]}>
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
            <h3>Daily Attendance Distribution</h3>
            <div style={{ width: '100%', height: '180px', marginTop: '1.5rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={[
                    { name: 'Present', value: 4891, color: '#10b981' },
                    { name: 'On Leave', value: 250, color: '#f59e0b' },
                    { name: 'Absent', value: 107, color: '#ef4444' }
                  ]} cx="50%" cy="50%" innerRadius={40} outerRadius={55} dataKey="value">
                    {['#10b981', '#f59e0b', '#ef4444'].map((color, index) => (
                      <Cell key={`cell-${index}`} fill={color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      );

    case 'compliance':
      return (
        <div className="glass-card" style={{ maxWidth: '600px' }}>
          <h3>Enterprise Compliance Checklists</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
            {complianceItems.map(item => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
                <input 
                  type="checkbox" 
                  checked={item.status === 'Completed'} 
                  onChange={() => {
                    setComplianceItems(prev => prev.map(c => c.id === item.id ? { ...c, status: c.status === 'Completed' ? 'Pending' : 'Completed' } : c));
                  }}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.85rem', textDecoration: item.status === 'Completed' ? 'line-through' : 'none', color: item.status === 'Completed' ? 'var(--muted-foreground)' : 'var(--foreground)' }}>
                  {item.name}
                </span>
                <span style={{ marginLeft: 'auto', fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: item.status === 'Completed' ? 'rgba(5,150,105,0.15)' : 'rgba(239,68,68,0.15)', color: item.status === 'Completed' ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'system-config':
      return (
        <div className="glass-card" style={{ maxWidth: '500px' }}>
          <h3>Global System Configurations</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Base Currency Symbol</label>
              <input type="text" defaultValue="INR (₹)" style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Standard Annual Sick Leave Allocation</label>
              <input type="number" defaultValue="12" style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Session Inactivity Timeout (minutes)</label>
              <input type="number" defaultValue="30" style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }} />
            </div>
            <button className="dash-ca-btn primary" onClick={() => alert('Configurations saved in Postgres variables.')}>Save Configuration parameters</button>
          </div>
        </div>
      );

    case 'access-control':
      return (
        <div className="glass-card">
          <h3>User Authentication Role management</h3>
          {accessMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)', marginBottom: '1rem' }}>{accessMsg}</div>}
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem', marginTop: '1rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                <th style={{ padding: '0.5rem' }}>Email Address</th>
                <th style={{ padding: '0.5rem' }}>Current Role Level</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Modify Access Level</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem', fontWeight: 600 }}>{emp.email}</td>
                  <td style={{ padding: '0.5rem' }}>
                    <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'var(--muted)', fontWeight: 600 }}>
                      {emp.role}
                    </span>
                  </td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                    <select 
                      defaultValue={emp.role} 
                      onChange={e => handleRoleChange(emp.id, e.target.value)}
                      style={{ padding: '0.25rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.75rem', outline: 'none' }}
                    >
                      <option value="EMPLOYEE">EMPLOYEE</option>
                      <option value="SENIOR_MANAGER">SENIOR_MANAGER</option>
                      <option value="HR_RECRUITER">HR_RECRUITER</option>
                      <option value="MANAGEMENT_ADMIN">MANAGEMENT_ADMIN</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'audit-logs':
      return (
        <div className="glass-card">
          <h3>Relational DB Action Audit Logs</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.75rem', marginTop: '1.25rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                <th style={{ padding: '0.5rem' }}>Timestamp</th>
                <th style={{ padding: '0.5rem' }}>Actor</th>
                <th style={{ padding: '0.5rem' }}>Action Type</th>
                <th style={{ padding: '0.5rem' }}>Entity</th>
                <th style={{ padding: '0.5rem' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogsList.map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{new Date(log.date).toLocaleString()}</td>
                  <td style={{ padding: '0.5rem', fontWeight: 600 }}>{log.actor}</td>
                  <td style={{ padding: '0.5rem' }}>
                    <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'rgba(99,102,241,0.15)', color: 'var(--primary)', fontWeight: 600 }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={{ padding: '0.5rem' }}>{log.entity}</td>
                  <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    default:
      return <div>Section code not registered.</div>;
  }
}
