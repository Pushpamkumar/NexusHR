import React from 'react';
import { 
  Users, UserCheck, CreditCard, TrendingUp, BarChart2, Brain, AlertTriangle, 
  FileText, Clock, Plus, Check, Download, Calendar, Sparkles, Bell, Target, Settings
} from 'lucide-react';

export default function AdminDashboard({ setActiveTab, user }) {
  const currentDate = new Date();
  const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const formattedDate = currentDate.toLocaleDateString('en-US', dateOptions);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
      {/* Top action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Command Dashboard</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>{formattedDate} · Live</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="dash-ca-btn">
            <Download size={14} /> Export Report
          </button>
          <button className="dash-ca-btn">
            <Calendar size={14} /> Jun 2026
          </button>
          <button 
            className="dash-ca-btn primary" 
            style={{ background: '#6366f1', color: '#fff', borderColor: '#6366f1' }}
          >
            <Sparkles size={14} /> AI Insights
          </button>
          <button className="dash-ca-btn" style={{ padding: '8px' }}>
            <Bell size={16} />
            <span style={{ width: '6px', height: '6px', background: '#ef4444', borderRadius: '50%', display: 'inline-block', marginLeft: '4px', verticalAlign: 'top' }}></span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="dash-kpi-row">
        {/* KPI 1 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon indigo"><Users size={18} /></div>
            <span className="dash-kpi-trend up">↑ 2.4%</span>
          </div>
          <span className="dash-kpi-val">5,248</span>
          <span className="dash-kpi-label">Total Employees</span>
          <svg className="dash-kpi-spark" viewBox="0 0 120 28" preserveAspectRatio="none">
            <polyline points="0,22 20,18 40,20 60,12 80,8 100,10 120,4" fill="none" stroke="#6366f1" strokeWidth="1.5"/>
          </svg>
        </div>

        {/* KPI 2 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon emerald"><UserCheck size={18} /></div>
            <span className="dash-kpi-trend up">↑ 1.1%</span>
          </div>
          <span className="dash-kpi-val">94.7%</span>
          <span className="dash-kpi-label">Attendance Rate</span>
          <svg className="dash-kpi-spark" viewBox="0 0 120 28" preserveAspectRatio="none">
            <polyline points="0,14 20,12 40,10 60,14 80,8 100,6 120,8" fill="none" stroke="#059669" strokeWidth="1.5"/>
          </svg>
        </div>

        {/* KPI 3 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon amber"><CreditCard size={18} /></div>
            <span className="dash-kpi-trend down">↓ 0.3%</span>
          </div>
          <span className="dash-kpi-val">₹4.2Cr</span>
          <span className="dash-kpi-label">Monthly Payroll</span>
          <svg className="dash-kpi-spark" viewBox="0 0 120 28" preserveAspectRatio="none">
            <polyline points="0,10 20,12 40,10 60,14 80,12 100,16 120,14" fill="none" stroke="#d97706" strokeWidth="1.5"/>
          </svg>
        </div>

        {/* KPI 4 */}
        <div className="dash-kpi">
          <div className="dash-kpi-header">
            <div className="dash-kpi-icon rose"><TrendingUp size={18} /></div>
            <span className="dash-kpi-trend up">↑ 0.8%</span>
          </div>
          <span className="dash-kpi-val">87.3%</span>
          <span className="dash-kpi-label">Avg Performance</span>
          <svg className="dash-kpi-spark" viewBox="0 0 120 28" preserveAspectRatio="none">
            <polyline points="0,18 20,16 40,14 60,16 80,10 100,8 120,6" fill="none" stroke="#e11d48" strokeWidth="1.5"/>
          </svg>
        </div>
      </div>

      {/* Row 2: Charts and Insights */}
      <div className="dash-grid-2">
        {/* Dept headcount */}
        <div className="dash-card">
          <div className="dash-card-title">
            <BarChart2 size={16} /> Department Headcount & Performance <span className="dash-badge">Live</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Engineering</span><span>1,142 · 91%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill" style={{ width: '91%' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Sales & BD</span><span>834 · 88%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill emerald" style={{ width: '88%' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Operations</span><span>721 · 84%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill sky" style={{ width: '84%' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>HR & Admin</span><span>412 · 89%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill amber" style={{ width: '89%' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Finance</span><span>289 · 92%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill" style={{ width: '92%', background: '#6366f1' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Marketing</span><span>241 · 86%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill rose" style={{ width: '86%' }}></div></div>
            </div>
            <div className="dash-bar-wrap">
              <div className="dash-bar-label"><span>Product</span><span>209 · 93%</span></div>
              <div className="dash-bar-track"><div className="dash-bar-fill emerald" style={{ width: '93%' }}></div></div>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="dash-card">
          <div className="dash-card-title"><Brain size={16} /> AI Intelligence Feed</div>
          <div className="dash-ai-pill"><Sparkles size={10} /> Powered by NexAI v3.2</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto' }}>
            <div className="dash-ai-insight">
              <span>Attrition risk:</span> 18 employees in Engineering flagged — predicted 90-day departure probability &gt;72%.
            </div>
            <div className="dash-ai-insight">
              <span>Payroll anomaly:</span> ₹1.2L variance detected in Q2 overtime claims vs historical baseline.
            </div>
            <div className="dash-ai-insight">
              <span>Hiring bottleneck:</span> Senior Dev positions averaging 47 days to fill — 23 days above benchmark.
            </div>
            <div className="dash-ai-insight">
              <span>Top performer:</span> Product team shows highest engagement score (94.1) — recommend recognition trigger.
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Grid 3 (Active, Alerts, Payroll Breakdown) */}
      <div className="dash-grid-3">
        {/* Active employees */}
        <div className="dash-card">
          <div className="dash-card-title">
            <Users size={16} /> Active Today <span className="dash-badge green">4,891 online</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-emp-row">
              <div className="dash-emp-av a">RK</div>
              <div style={{ flex: 1 }}>
                <div className="dash-emp-name">Rahul Kumar</div>
                <div className="dash-emp-dept">Engineering · L5</div>
              </div>
              <span className="dash-emp-status online">In Office</span>
            </div>
            <div className="dash-emp-row">
              <div className="dash-emp-av b">PS</div>
              <div style={{ flex: 1 }}>
                <div className="dash-emp-name">Priya Sharma</div>
                <div className="dash-emp-dept">Product · L6</div>
              </div>
              <span className="dash-emp-status online">Remote</span>
            </div>
            <div className="dash-emp-row">
              <div className="dash-emp-av c">AM</div>
              <div style={{ flex: 1 }}>
                <div className="dash-emp-name">Arjun Mehta</div>
                <div className="dash-emp-dept">Sales · L4</div>
              </div>
              <span className="dash-emp-status leave">On Leave</span>
            </div>
            <div className="dash-emp-row">
              <div className="dash-emp-av d">NV</div>
              <div style={{ flex: 1 }}>
                <div className="dash-emp-name">Nisha Verma</div>
                <div className="dash-emp-dept">Finance · L5</div>
              </div>
              <span className="dash-emp-status offsite">Client Site</span>
            </div>
            <div className="dash-emp-row">
              <div className="dash-emp-av e">SK</div>
              <div style={{ flex: 1 }}>
                <div className="dash-emp-name">Suresh Kaur</div>
                <div className="dash-emp-dept">HR · L3</div>
              </div>
              <span className="dash-emp-status online">In Office</span>
            </div>
          </div>
        </div>

        {/* Alerts */}
        <div className="dash-card">
          <div className="dash-card-title">
            <AlertTriangle size={16} /> System Alerts <span className="dash-badge amber">7 pending</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-alert-item" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('onboard-employee')}>
              <div className="dash-alert-icon danger"><FileText size={14} /></div>
              <div className="dash-alert-text">3 employees missing compliance docs — deadline in 2 days</div>
              <div className="dash-alert-time">Now</div>
            </div>
            <div className="dash-alert-item" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('manage-payroll')}>
              <div className="dash-alert-icon warn"><Clock size={14} /></div>
              <div className="dash-alert-text">Payroll processing due June 10 — pending 42 approvals</div>
              <div className="dash-alert-time">1h ago</div>
            </div>
            <div className="dash-alert-item" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('onboard-employee')}>
              <div className="dash-alert-icon info"><Plus size={14} /></div>
              <div className="dash-alert-text">4 new hire onboarding tasks overdue by &gt;3 days</div>
              <div className="dash-alert-time">3h ago</div>
            </div>
            <div className="dash-alert-item" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('ai-recruitment')}>
              <div className="dash-alert-icon success"><Check size={14} /></div>
              <div className="dash-alert-text">AI screening completed — 12 shortlisted for DevOps role</div>
              <div className="dash-alert-time">5h ago</div>
            </div>
          </div>
        </div>

        {/* Payroll by dept */}
        <div className="dash-card">
          <div className="dash-card-title">
            <CreditCard size={16} /> Payroll Breakdown <span className="dash-badge">Jun 2026</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">Engineering</span>
              <span className="dash-payroll-amt">₹1.42Cr</span>
              <span className="dash-payroll-chg up">+1.2%</span>
            </div>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">Sales & BD</span>
              <span className="dash-payroll-amt">₹0.91Cr</span>
              <span className="dash-payroll-chg up">+3.1%</span>
            </div>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">Operations</span>
              <span className="dash-payroll-amt">₹0.74Cr</span>
              <span className="dash-payroll-chg dn">−0.4%</span>
            </div>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">HR & Admin</span>
              <span className="dash-payroll-amt">₹0.41Cr</span>
              <span className="dash-payroll-chg up">+0.8%</span>
            </div>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">Finance</span>
              <span className="dash-payroll-amt">₹0.38Cr</span>
              <span className="dash-payroll-chg dn">−0.2%</span>
            </div>
            <div className="dash-payroll-row">
              <span className="dash-payroll-dept">Other</span>
              <span className="dash-payroll-amt">₹0.24Cr</span>
              <span className="dash-payroll-chg up">+0.5%</span>
            </div>
            <div style={{ borderTop: '1px solid var(--border)', marginTop: '8px', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--foreground)' }}>Total</span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#6366f1' }}>₹4.10Cr</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Heatmap and Performance Ring */}
      <div className="dash-grid-2" style={{ marginBottom: 0 }}>
        {/* Attendance Heatmap */}
        <div className="dash-card">
          <div className="dash-card-title"><Calendar size={16} /> Attendance Heatmap — 2026</div>
          <div className="dash-month-labels">
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
              <span key={m} className="dash-ml">{m}</span>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {/* Week rows */}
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
            <div className="dash-heatmap">
              {['#818cf8', '#a5b4fc', '#4f46e5', '#818cf8', '#6366f1', '#c7d2fe', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff', '#e0e7ff'].map((bg, idx) => (
                <div key={idx} className="dash-hm-cell" style={{ background: bg }} />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '10px', color: 'var(--muted-foreground)' }}>Low</span>
            <div style={{ display: 'flex', gap: '2px' }}>
              {['#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5'].map((color, idx) => (
                <div key={idx} style={{ width: '10px', height: '10px', borderRadius: '2px', background: color }} />
              ))}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--muted-foreground)' }}>High</span>
          </div>
        </div>

        {/* Performance Ring mapping */}
        <div className="dash-card">
          <div className="dash-card-title"><Target size={16} /> Performance Distribution</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="dash-score-ring">
              <div className="dash-ring-val" style={{ color: '#059669' }}>93%</div>
              <div className="dash-ring-info">
                <div className="title">Exceptional (A+)</div>
                <div className="sub">284 employees</div>
                <div className="dash-mini-bar"><div className="dash-mini-fill" style={{ width: '54%', background: '#059669' }}></div></div>
              </div>
            </div>
            <div className="dash-score-ring">
              <div className="dash-ring-val" style={{ color: '#6366f1' }}>87%</div>
              <div className="dash-ring-info">
                <div className="title">Meets expectations (A)</div>
                <div className="sub">1,842 employees</div>
                <div className="dash-mini-bar"><div className="dash-mini-fill" style={{ width: '72%', background: '#6366f1' }}></div></div>
              </div>
            </div>
            <div className="dash-score-ring">
              <div className="dash-ring-val" style={{ color: '#d97706' }}>74%</div>
              <div className="dash-ring-info">
                <div className="title">Developing (B)</div>
                <div className="sub">2,891 employees</div>
                <div className="dash-mini-bar"><div className="dash-mini-fill" style={{ width: '48%', background: '#d97706' }}></div></div>
              </div>
            </div>
            <div className="dash-score-ring">
              <div className="dash-ring-val" style={{ color: '#e11d48' }}>58%</div>
              <div className="dash-ring-info">
                <div className="title">Needs improvement (C)</div>
                <div className="sub">231 employees</div>
                <div className="dash-mini-bar"><div className="dash-mini-fill" style={{ width: '18%', background: '#e11d48' }}></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
