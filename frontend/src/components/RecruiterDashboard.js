import React from 'react';
import { 
  Briefcase, Users, Calendar, Clock, Sparkles, Filter, Search, Plus, 
  Eye, X, Brain, Mic, CheckCircle
} from 'lucide-react';

export default function RecruiterDashboard({ setActiveTab, user }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
      {/* Top action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Recruiter Workspace</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>AI-Powered Hiring Pipeline · Live</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="dash-ca-btn">
            <Search size={13} /> Search candidates
          </button>
          <button className="dash-ca-btn">
            <Filter size={13} /> Filter
          </button>
          <button 
            className="dash-ca-btn primary" 
            style={{ background: '#0ea5e9', color: '#fff', borderColor: '#0ea5e9' }}
            onClick={() => setActiveTab('job-openings')}
          >
            <Plus size={13} /> Post Job
          </button>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'linear-gradient(135deg, #0ea5e9, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 600, color: '#fff' }}>
            MR
          </div>
        </div>
      </div>

      {/* KPI Cards Row (5 columns) */}
      <div className="dash-kpi-row-recruiter">
        {/* KPI 1 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon sky"><Briefcase size={16} /></div>
            <span className="dash-kpi-trend up">+3</span>
          </div>
          <span className="dash-kpi-val" style={{ fontSize: '20px' }}>24</span>
          <span className="dash-kpi-label">Open Positions</span>
        </div>

        {/* KPI 2 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon violet"><Users size={16} /></div>
            <span className="dash-kpi-trend up">+18</span>
          </div>
          <span className="dash-kpi-val" style={{ fontSize: '20px' }}>148</span>
          <span className="dash-kpi-label">Active Candidates</span>
        </div>

        {/* KPI 3 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon amber"><Calendar size={16} /></div>
            <span className="dash-kpi-trend up">+4</span>
          </div>
          <span className="dash-kpi-val" style={{ fontSize: '20px' }}>11</span>
          <span className="dash-kpi-label">Interviews Today</span>
        </div>

        {/* KPI 4 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon rose"><Clock size={16} /></div>
            <span className="dash-kpi-trend down">−3d</span>
          </div>
          <span className="dash-kpi-val" style={{ fontSize: '20px' }}>31d</span>
          <span className="dash-kpi-label">Avg Time to Hire</span>
        </div>

        {/* KPI 5 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon emerald"><Sparkles size={16} /></div>
            <span className="dash-kpi-trend up">AI</span>
          </div>
          <span className="dash-kpi-val" style={{ fontSize: '20px' }}>94%</span>
          <span className="dash-kpi-label">AI Screen Accuracy</span>
        </div>
      </div>

      {/* Main Grid: Funnel & AI Picks */}
      <div className="dash-grid-2">
        {/* Pipeline Funnel */}
        <div className="dash-card">
          <div className="dash-card-title">
            <Filter size={16} /> Hiring Pipeline — All Roles <span className="dash-badge" style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#0ea5e9' }}>Live</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Applied</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '100%', background: '#bfdbfe' }}>
                  <span className="dash-pipe-count" style={{ color: '#1e40af' }}>842</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">AI Screened</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '82%', background: '#a5b4fc' }}>
                  <span className="dash-pipe-count" style={{ color: '#3730a3' }}>691</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Shortlisted</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '46%', background: '#818cf8' }}>
                  <span className="dash-pipe-count">388</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">HR Interview</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '28%', background: '#6366f1' }}>
                  <span className="dash-pipe-count">238</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Tech Round</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '18%', background: '#4f46e5' }}>
                  <span className="dash-pipe-count">148</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Final Round</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '9%', background: '#4338ca' }}>
                  <span className="dash-pipe-count">78</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Offered</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '5%', background: '#0ea5e9' }}>
                  <span className="dash-pipe-count">42</span>
                </div>
              </div>
            </div>
            <div className="dash-pipe-stage">
              <div className="dash-pipe-label">Hired</div>
              <div className="dash-pipe-track">
                <div className="dash-pipe-fill" style={{ width: '3%', background: '#059669' }}>
                  <span className="dash-pipe-count">24</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AI Top Picks */}
        <div className="dash-card" style={{ maxHeight: '330px', overflowY: 'auto' }}>
          <div className="dash-card-title">
            <Brain size={16} /> AI Top Picks — Today <span className="dash-badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#7c3aed' }}>12 new</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {/* Candidate 1 */}
            <div className="dash-cand-card">
              <div className="dash-cand-header">
                <div className="dash-cand-av ca-sky">AK</div>
                <div style={{ flex: 1 }}>
                  <div className="dash-cand-name">Aryan Kapoor</div>
                  <div className="dash-cand-role">Senior DevOps Engineer</div>
                </div>
                <div className="dash-ai-score">
                  <div className="dash-ai-score-val" style={{ color: '#059669' }}>96%</div>
                  <div className="dash-ai-score-lbl">AI Match</div>
                </div>
              </div>
              <div className="dash-cand-tags">
                <span className="dash-tag match">Kubernetes</span>
                <span className="dash-tag match">Terraform</span>
                <span className="dash-tag">7 yrs exp</span>
                <span className="dash-tag">IIT Bombay</span>
              </div>
              <div className="dash-cand-actions">
                <button className="dash-ca-btn primary" onClick={() => setActiveTab('ai-recruitment')}>
                  <Eye size={11} /> View Profile
                </button>
                <button className="dash-ca-btn">
                  <Calendar size={11} /> Schedule
                </button>
                <button className="dash-ca-btn">
                  <X size={11} /> Reject
                </button>
              </div>
            </div>

            {/* Candidate 2 */}
            <div className="dash-cand-card">
              <div className="dash-cand-header">
                <div className="dash-cand-av ca-vio">SP</div>
                <div style={{ flex: 1 }}>
                  <div className="dash-cand-name">Sneha Pillai</div>
                  <div className="dash-cand-role">Product Manager</div>
                </div>
                <div className="dash-ai-score">
                  <div className="dash-ai-score-val" style={{ color: '#6366f1' }}>91%</div>
                  <div className="dash-ai-score-lbl">AI Match</div>
                </div>
              </div>
              <div className="dash-cand-tags">
                <span className="dash-tag match">Agile</span>
                <span className="dash-tag match">Roadmapping</span>
                <span className="dash-tag">5 yrs exp</span>
                <span className="dash-tag">MBA IIM-A</span>
              </div>
              <div className="dash-cand-actions">
                <button className="dash-ca-btn primary" onClick={() => setActiveTab('ai-recruitment')}>
                  <Eye size={11} /> View Profile
                </button>
                <button className="dash-ca-btn">
                  <Calendar size={11} /> Schedule
                </button>
                <button className="dash-ca-btn">
                  <X size={11} /> Reject
                </button>
              </div>
            </div>

            {/* Candidate 3 */}
            <div className="dash-cand-card">
              <div className="dash-cand-header">
                <div className="dash-cand-av ca-amb">RT</div>
                <div style={{ flex: 1 }}>
                  <div className="dash-cand-name">Rohan Tiwari</div>
                  <div className="dash-cand-role">ML Engineer</div>
                </div>
                <div className="dash-ai-score">
                  <div className="dash-ai-score-val" style={{ color: '#d97706' }}>84%</div>
                  <div className="dash-ai-score-lbl">AI Match</div>
                </div>
              </div>
              <div className="dash-cand-tags">
                <span className="dash-tag match">PyTorch</span>
                <span className="dash-tag">LLMs</span>
                <span className="dash-tag">4 yrs exp</span>
                <span className="dash-tag">NIT Trichy</span>
              </div>
              <div className="dash-cand-actions">
                <button className="dash-ca-btn primary" onClick={() => setActiveTab('ai-recruitment')}>
                  <Eye size={11} /> View Profile
                </button>
                <button className="dash-ca-btn">
                  <Calendar size={11} /> Schedule
                </button>
                <button className="dash-ca-btn">
                  <X size={11} /> Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Bottom grid (Jobs, AI Screening, Interviews today) */}
      <div className="dash-grid-3">
        {/* Job openings */}
        <div className="dash-card">
          <div className="dash-card-title">
            <Briefcase size={16} /> Active Job Openings <span className="dash-badge" style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#0284c7' }}>24</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-job-row">
              <div style={{ flex: 1 }}>
                <div className="dash-job-title">Senior DevOps Engineer</div>
                <div className="dash-job-dept">Engineering · L5-L6</div>
              </div>
              <div className="dash-job-count">38</div>
              <span className="dash-job-status js-urgent">Urgent</span>
            </div>
            <div className="dash-job-row">
              <div style={{ flex: 1 }}>
                <div className="dash-job-title">Product Manager</div>
                <div className="dash-job-dept">Product · L5</div>
              </div>
              <div className="dash-job-count">21</div>
              <span className="dash-job-status js-open">Open</span>
            </div>
            <div className="dash-job-row">
              <div style={{ flex: 1 }}>
                <div className="dash-job-title">Data Scientist</div>
                <div className="dash-job-dept">Analytics · L4</div>
              </div>
              <div className="dash-job-count">54</div>
              <span className="dash-job-status js-open">Open</span>
            </div>
            <div className="dash-job-row">
              <div style={{ flex: 1 }}>
                <div className="dash-job-title">UX Designer</div>
                <div className="dash-job-dept">Design · L3</div>
              </div>
              <div className="dash-job-count">17</div>
              <span className="dash-job-status js-hold">On Hold</span>
            </div>
            <div className="dash-job-row">
              <div style={{ flex: 1 }}>
                <div className="dash-job-title">Finance Analyst</div>
                <div className="dash-job-dept">Finance · L4</div>
              </div>
              <div className="dash-job-count">9</div>
              <span className="dash-job-status js-open">Open</span>
            </div>
          </div>
        </div>

        {/* AI Screening Engine */}
        <div className="dash-card">
          <div className="dash-card-title">
            <Sparkles size={16} /> AI Screening Engine <span className="dash-badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#7c3aed' }}>Active</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div className="dash-ai-box">
              <div className="dash-ai-head">
                <Brain size={14} />
                <span>Resume Analysis</span>
                <span className="dash-ai-badge">GPT-4o</span>
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Resumes scanned today</span>
                <span className="dash-ai-metric-r">247</span>
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Skills matched</span>
                <span className="dash-ai-metric-r">94.3%</span>
              </div>
              <div className="dash-ai-bar">
                <div className="dash-ai-bar-fill" style={{ width: '94%', background: '#818cf8' }} />
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Bias flags raised</span>
                <span className="dash-ai-metric-r">3</span>
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Auto-rejected</span>
                <span className="dash-ai-metric-r">189</span>
              </div>
            </div>
            
            <div className="dash-ai-box">
              <div className="dash-ai-head">
                <Mic size={14} />
                <span>Voice Screening</span>
                <span className="dash-ai-badge">Live</span>
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Calls completed</span>
                <span className="dash-ai-metric-r">18</span>
              </div>
              <div className="dash-ai-metric">
                <span className="dash-ai-metric-l">Avg sentiment score</span>
                <span className="dash-ai-metric-r">81%</span>
              </div>
              <div className="dash-ai-bar">
                <div className="dash-ai-bar-fill" style={{ width: '81%', background: '#0ea5e9' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Interviews today */}
        <div className="dash-card">
          <div className="dash-card-title">
            <Calendar size={16} /> Today's Interviews <span className="dash-badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#d97706' }}>11</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-itl-item">
              <div className="dash-itl-dot" style={{ background: '#059669' }} />
              <div style={{ flex: 1 }}>
                <div className="dash-itl-name">Aryan Kapoor — Tech Round</div>
                <div className="dash-itl-info">DevOps · Panel of 3</div>
              </div>
              <div className="dash-itl-time">10:00 AM</div>
            </div>
            <div className="dash-itl-item">
              <div className="dash-itl-dot" style={{ background: '#6366f1' }} />
              <div style={{ flex: 1 }}>
                <div className="dash-itl-name">Sneha Pillai — HR Round</div>
                <div className="dash-itl-info">Product · Meera Reddy</div>
              </div>
              <div className="dash-itl-time">11:30 AM</div>
            </div>
            <div className="dash-itl-item">
              <div className="dash-itl-dot" style={{ background: '#d97706' }} />
              <div style={{ flex: 1 }}>
                <div className="dash-itl-name">Rohan Tiwari — Final</div>
                <div className="dash-itl-info">ML Eng · VP + CTO</div>
              </div>
              <div className="dash-itl-time">02:00 PM</div>
            </div>
            <div className="dash-itl-item">
              <div className="dash-itl-dot" style={{ background: '#0ea5e9' }} />
              <div style={{ flex: 1 }}>
                <div className="dash-itl-name">Kavita Nair — HR Intro</div>
                <div className="dash-itl-info">Finance · L4 role</div>
              </div>
              <div className="dash-itl-time">03:30 PM</div>
            </div>
            <div className="dash-itl-item">
              <div className="dash-itl-dot" style={{ background: '#e11d48' }} />
              <div style={{ flex: 1 }}>
                <div className="dash-itl-name">Deepak Raj — Technical</div>
                <div className="dash-itl-info">Data Sci · Async AI screen</div>
              </div>
              <div className="dash-itl-time">05:00 PM</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
