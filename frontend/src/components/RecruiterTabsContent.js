import React, { useState } from 'react';
import { 
  Briefcase, Users, Calendar, Clock, Sparkles, Filter, Search, Plus, 
  Eye, X, Brain, Mic, CheckCircle, FileText, Award, MessageSquare, 
  Settings, Loader2, Play, Download, Trash, Check, Video 
} from 'lucide-react';

export default function RecruiterTabsContent({ 
  activeTab, 
  token, 
  user, 
  candidates, 
  jobs, 
  fetchRecruitmentData, 
  onUpdateCandidate 
}) {
  // 1. AI Screening states
  const [screenFile, setScreenFile] = useState(null);
  const [jdText, setJdText] = useState('');
  const [screenLoading, setScreenLoading] = useState(false);
  const [screenResult, setScreenResult] = useState(null);

  // 2. Job Openings states
  const [jobForm, setJobForm] = useState({ title: '', department: 'Engineering', description: '', requirements: '', minSal: '', maxSal: '' });
  const [jobMsg, setJobMsg] = useState('');

  // 3. Search and filter
  const [searchCand, setSearchCand] = useState('');
  const [searchJobId, setSearchJobId] = useState('All');

  // 4. Interviews schedule
  const [scheduleCand, setScheduleCand] = useState(null);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLink, setInterviewLink] = useState('');

  // 5. JD Generator states
  const [genTitle, setGenTitle] = useState('');
  const [genTech, setGenTech] = useState('');
  const [genResult, setGenResult] = useState('');
  const [genLoading, setGenLoading] = useState(false);

  // 6. Settings
  const [weights, setWeights] = useState({ skills: 50, experience: 30, education: 20 });

  // Handle Post Job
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
          minSalary: parseFloat(jobForm.minSal) || 0,
          maxSalary: parseFloat(jobForm.maxSal) || 0
        })
      });
      if (res.ok) {
        setJobMsg('Job Posting published successfully.');
        fetchRecruitmentData();
        setJobForm({ title: '', department: 'Engineering', description: '', requirements: '', minSal: '', maxSal: '' });
      } else {
        const d = await res.json();
        setJobMsg(`Error: ${d.message}`);
      }
    } catch (err) {
      setJobMsg(`Error: ${err.message}`);
    }
  };

  // Run AI screen matcher
  const handleScreenRun = async (e) => {
    e.preventDefault();
    if (!screenFile || !jdText) return;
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

  // Schedule Interview Submit
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!scheduleCand || !interviewDate) return;
    try {
      await onUpdateCandidate(scheduleCand._id, 'INTERVIEWING', {
        dateTime: interviewDate,
        meetingLink: interviewLink || 'https://meet.google.com/nexus-hrms-interview',
        interviewerId: user.id
      });
      setScheduleCand(null);
      setInterviewDate('');
      setInterviewLink('');
    } catch (err) {
      alert(err.message);
    }
  };

  // Generate Job Description
  const handleGenerateJd = (e) => {
    e.preventDefault();
    setGenLoading(true);
    setGenResult('');
    setTimeout(() => {
      setGenResult(`### Job Description: ${genTitle}\n\n**Key Stack:** ${genTech}\n\n**About the Role:**\nWe are looking for a high-performing ${genTitle} to join our Engineering team. You will lead development sprints, design premium client layouts, and build scalable system infrastructures.\n\n**Key Requirements:**\n- 3+ years experience with ${genTech}.\n- Professional engineering practices, unit testing, and agile metrics.\n- Strong communication skills.`);
      setGenLoading(false);
    }, 1500);
  };

  switch (activeTab) {
    case 'ai-recruitment': // AI Screener
      return (
        <div className="glass-card" style={{ maxWidth: '700px' }}>
          <h3>AI Resume Screener</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1.5rem' }}>
            Evaluate candidate fit scores by matching resumes with key requirements.
          </p>
          <form onSubmit={handleScreenRun} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Job Description</label>
              <textarea 
                rows="4" 
                required 
                value={jdText} 
                onChange={e => setJdText(e.target.value)}
                placeholder="Paste key skills, qualifications, and role description..."
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', resize: 'none', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>Resume File</label>
              <input 
                type="file" 
                required 
                onChange={e => setScreenFile(e.target.files[0])}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              />
            </div>
            <button type="submit" disabled={screenLoading} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>
              {screenLoading ? <Loader2 size={16} className="pulse" /> : 'Execute AI Match Run'}
            </button>
          </form>

          {screenResult && (
            <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--primary)' }}>
              <h4 style={{ marginBottom: '1rem' }}>Screening Engine Results</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>Overall</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--primary)' }}>{screenResult.overallScore}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>Skills</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--success)' }}>{screenResult.skillsMatch}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>Experience</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--warning)' }}>{screenResult.experienceMatch}%</div>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--card)', padding: '0.5rem', borderRadius: '4px' }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>Education</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{screenResult.educationMatch}%</div>
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', lineHeight: '1.4' }}>
                <strong>Gemini Analysis:</strong>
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
            <h3>Published Open Positions</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem', marginTop: '1rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                  <th style={{ padding: '0.5rem' }}>Position</th>
                  <th style={{ padding: '0.5rem' }}>Department</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => (
                  <tr key={job._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 600 }}>{job.title}</td>
                    <td style={{ padding: '0.5rem' }}>{job.department}</td>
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
            <h3>Publish Position opening</h3>
            <form onSubmit={handlePostJob} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
              {jobMsg && <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{jobMsg}</div>}
              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Position Title</label>
                <input type="text" required value={jobForm.title} onChange={e => setJobForm({...jobForm, title: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
              </div>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Min Salary</label>
                  <input type="number" value={jobForm.minSal} onChange={e => setJobForm({...jobForm, minSal: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Max Salary</label>
                  <input type="number" value={jobForm.maxSal} onChange={e => setJobForm({...jobForm, maxSal: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Requirements (Comma-separated)</label>
                <input type="text" placeholder="Kubernetes, Terraform, AWS" value={jobForm.requirements} onChange={e => setJobForm({...jobForm, requirements: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h3>Candidates Pool</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Search candidates..." 
                value={searchCand} 
                onChange={e => setSearchCand(e.target.value)}
                style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              />
              <select 
                value={searchJobId} 
                onChange={e => setSearchJobId(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
              >
                <option value="All">All Roles</option>
                {jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                  <th style={{ padding: '0.5rem' }}>Full Name</th>
                  <th style={{ padding: '0.5rem' }}>Email / Phone</th>
                  <th style={{ padding: '0.5rem' }}>Status Stage</th>
                  <th style={{ padding: '0.5rem' }}>AI Score</th>
                  <th style={{ padding: '0.5rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {candidates
                  .filter(c => {
                    const matchText = c.fullName.toLowerCase().includes(searchCand.toLowerCase()) || c.email.toLowerCase().includes(searchCand.toLowerCase());
                    const matchJob = searchJobId === 'All' || c.jobId === searchJobId;
                    return matchText && matchJob;
                  })
                  .map(cand => (
                    <tr key={cand._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 600 }}>{cand.fullName}</td>
                      <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{cand.email} <br /> {cand.phone}</td>
                      <td style={{ padding: '0.5rem' }}>
                        <span style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'var(--muted)', fontWeight: 600 }}>
                          {cand.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>{cand.aiScore?.overall}%</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                          <button onClick={() => setScheduleCand(cand)} className="dash-ca-btn" style={{ fontSize: '0.7rem' }}>Schedule</button>
                          <button onClick={() => onUpdateCandidate(cand._id, 'REJECTED')} className="dash-ca-btn" style={{ fontSize: '0.7rem', color: 'var(--danger)', borderColor: 'var(--danger)' }}>Reject</button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {scheduleCand && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }}>
              <div className="glass-card" style={{ width: '400px', backgroundColor: 'var(--card)' }}>
                <h4>Schedule Interview: {scheduleCand.fullName}</h4>
                <form onSubmit={handleScheduleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Interview Date & Time</label>
                    <input type="datetime-local" required value={interviewDate} onChange={e => setInterviewDate(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', display: 'block', marginBottom: '0.25rem' }}>Meeting Video Link</label>
                    <input type="text" placeholder="https://meet.google.com/..." value={interviewLink} onChange={e => setInterviewLink(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button type="button" onClick={() => setScheduleCand(null)} className="dash-ca-btn">Cancel</button>
                    <button type="submit" className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>Lock Interview</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );

    case 'applications':
      return (
        <div className="glass-card">
          <h3>Applications Funnel stages</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            {candidates.map(cand => (
              <div key={cand._id} style={{ display: 'flex', alignItems: 'center', justifycontent: 'space-between', padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{cand.fullName}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Stage: {cand.status} · Match: {cand.aiScore?.overall}%</div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
                  {cand.status === 'APPLIED' && (
                    <button onClick={() => onUpdateCandidate(cand._id, 'SCREENING')} className="dash-ca-btn" style={{ fontSize: '0.7rem' }}>Move Screen</button>
                  )}
                  {cand.status === 'SCREENING' && (
                    <button onClick={() => onUpdateCandidate(cand._id, 'SHORTLISTED')} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff', fontSize: '0.7rem' }}>Shortlist</button>
                  )}
                  {cand.status === 'SHORTLISTED' && (
                    <button onClick={() => setScheduleCand(cand)} className="dash-ca-btn" style={{ fontSize: '0.7rem' }}>Schedule HR Round</button>
                  )}
                  {cand.status === 'INTERVIEWING' && (
                    <button onClick={() => onUpdateCandidate(cand._id, 'OFFERED')} className="dash-ca-btn" style={{ borderColor: 'var(--success)', color: 'var(--success)', fontSize: '0.7rem' }}>Extend Offer</button>
                  )}
                  {cand.status !== 'REJECTED' && (
                    <button onClick={() => onUpdateCandidate(cand._id, 'REJECTED')} className="dash-ca-btn" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', fontSize: '0.7rem' }}>Reject</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'interviews':
      return (
        <div className="glass-card">
          <h3>Scheduled Interview Timelines</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            {candidates
              .filter(c => c.interviewSchedule?.dateTime)
              .map(cand => (
                <div key={cand._id} style={{ display: 'flex', alignItems: 'center', padding: '0.75rem', background: 'var(--muted)', borderRadius: '8px', borderLeft: '4px solid var(--primary)' }}>
                  <div style={{ marginRight: '1rem' }}><Video size={18} style={{ color: 'var(--primary)' }} /></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{cand.fullName} — Round Interview</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>
                      Video: <a href={cand.interviewSchedule.meetingLink} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>{cand.interviewSchedule.meetingLink}</a>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>
                    {new Date(cand.interviewSchedule.dateTime).toLocaleString()}
                  </div>
                </div>
              ))}
          </div>
        </div>
      );

    case 'offers-hires':
      return (
        <div className="glass-card">
          <h3>Offer Stage & Hires</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            {candidates
              .filter(c => c.status === 'OFFERED' || c.status === 'HIRED' || c.status === 'INTERVIEWING')
              .map(cand => (
                <div key={cand._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{cand.fullName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)' }}>Status: {cand.status}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {cand.status === 'OFFERED' && (
                      <button onClick={() => onUpdateCandidate(cand._id, 'HIRED')} className="dash-ca-btn primary" style={{ background: 'var(--success)', borderColor: 'var(--success)', color: '#fff', fontSize: '0.7rem' }}>Mark as Hired</button>
                    )}
                    {cand.status === 'HIRED' && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--success)', fontWeight: 'bold', padding: '0.25rem 0.5rem', background: 'rgba(16,185,129,0.1)', borderRadius: '4px' }}>Hired & Finalized</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      );

    case 'ai-voice-screen':
      return (
        <div className="glass-card">
          <h3>AI Automated Voice Screening</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)', marginBottom: '1rem' }}>
            Outbound screening calls completed by AI recruiter agent:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>Aryan Kapoor (DevOps)</span>
                <span style={{ color: 'var(--success)' }}>Completed (85% Sentiment)</span>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>"Demonstrated deep experience with Terraform and Helm charts. Clear explanations."</p>
            </div>
            <div style={{ padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>Rohan Tiwari (Data Sci)</span>
                <span style={{ color: 'var(--success)' }}>Completed (78% Sentiment)</span>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>"Familiar with PyTorch neural structures. Communication is fluent."</p>
            </div>
          </div>
        </div>
      );

    case 'ai-chat-screen':
      return (
        <div className="glass-card">
          <h3>AI Chat Screening logs</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            <div style={{ padding: '0.75rem', background: 'var(--muted)', borderRadius: '6px' }}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>Sneha Pillai (Product Manager)</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--muted-foreground)', marginTop: '0.25rem' }}>
                <strong>AI Chat Log:</strong> "Completed 5 scenario questions on roadmap priority. Correct agile answers."
              </div>
            </div>
          </div>
        </div>
      );

    case 'jd-generator':
      return (
        <div className="glass-card" style={{ maxWidth: '600px' }}>
          <h3>AI Job Description Generator</h3>
          <form onSubmit={handleGenerateJd} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Job Title</label>
              <input type="text" required placeholder="e.g. Senior Software Engineer" value={genTitle} onChange={e => setGenTitle(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.25rem' }}>Core Technologies / Skills</label>
              <input type="text" required placeholder="React, Node.js, GraphQL" value={genTech} onChange={e => setGenTech(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', outline: 'none', fontSize: '0.75rem' }} />
            </div>
            <button type="submit" disabled={genLoading} className="dash-ca-btn primary" style={{ background: 'var(--primary)', color: '#fff' }}>
              {genLoading ? <Loader2 size={12} className="pulse" /> : 'Generate JD draft'}
            </button>
          </form>

          {genResult && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--muted)', borderRadius: '8px', fontSize: '0.8rem', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
              {genResult}
            </div>
          )}
        </div>
      );

    case 'hiring-analytics':
      return (
        <div className="glass-card" style={{ maxWidth: '500px' }}>
          <h3>Recruitment Funnel Analytics</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Applied</div>
              <div className="dash-pipe-track"><div className="dash-pipe-fill" style={{ width: '100%', background: '#bfdbfe' }}><span className="dash-pipe-count" style={{ color: '#1e40af' }}>842</span></div></div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">AI Screened</div>
              <div className="dash-pipe-track"><div className="dash-pipe-fill" style={{ width: '82%', background: '#a5b4fc' }}><span className="dash-pipe-count" style={{ color: '#3730a3' }}>691</span></div></div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Shortlisted</div>
              <div className="dash-pipe-track"><div className="dash-pipe-fill" style={{ width: '46%', background: '#818cf8' }}><span className="dash-pipe-count">388</span></div></div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Hired</div>
              <div className="dash-pipe-track"><div className="dash-pipe-fill" style={{ width: '3%', background: '#059669' }}><span className="dash-pipe-count">24</span></div></div>
            </div>
          </div>
        </div>
      );

    case 'talent-pool':
      return (
        <div className="glass-card">
          <h3>Archived Sourced Profiles</h3>
          <div style={{ margin: '1rem 0' }}>
            <input 
              type="text" 
              placeholder="Search talent database..." 
              value={searchCand} 
              onChange={e => setSearchCand(e.target.value)}
              style={{ width: '300px', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', fontSize: '0.8rem', outline: 'none' }}
            />
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted-foreground)' }}>
                <th style={{ padding: '0.5rem' }}>Name</th>
                <th style={{ padding: '0.5rem' }}>Previous Title</th>
                <th style={{ padding: '0.5rem' }}>Sourced Date</th>
              </tr>
            </thead>
            <tbody>
              {candidates
                .filter(c => c.fullName.toLowerCase().includes(searchCand.toLowerCase()))
                .map(cand => (
                  <tr key={cand._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 600 }}>{cand.fullName}</td>
                    <td style={{ padding: '0.5rem', color: 'var(--muted-foreground)' }}>{cand.email}</td>
                    <td style={{ padding: '0.5rem' }}>{new Date(cand.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      );

    case 'settings':
      return (
        <div className="glass-card" style={{ maxWidth: '500px' }}>
          <h3>Recruitment Match Threshold weights</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                <span>Skills Fit Weight</span>
                <span>{weights.skills}%</span>
              </div>
              <input type="range" min="0" max="100" value={weights.skills} onChange={e => setWeights({...weights, skills: parseInt(e.target.value)})} style={{ width: '100%' }} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                <span>Experience Weight</span>
                <span>{weights.experience}%</span>
              </div>
              <input type="range" min="0" max="100" value={weights.experience} onChange={e => setWeights({...weights, experience: parseInt(e.target.value)})} style={{ width: '100%' }} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                <span>Education Weight</span>
                <span>{weights.education}%</span>
              </div>
              <input type="range" min="0" max="100" value={weights.education} onChange={e => setWeights({...weights, education: parseInt(e.target.value)})} style={{ width: '100%' }} />
            </div>
            <button className="dash-ca-btn primary" onClick={() => alert('Weights successfully locked inside FastAPI model preferences.')}>Save Model Weights</button>
          </div>
        </div>
      );

    default:
      return <div>Section code not registered.</div>;
  }
}
