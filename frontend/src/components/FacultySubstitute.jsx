import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Loader2, UserX, AlertCircle, Clock, Users,
  CheckCircle2, Download, ChevronDown, ChevronUp, Calendar
} from 'lucide-react';
import axios from 'axios';
import API_BASE_URL from '../config';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getToday() {
  return new Date().toISOString().split('T')[0];
}
function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

// ─── Shared lecture card ─────────────────────────────────────────────────────
function LectureCard({ lecture, index }) {
  return (
    <div key={lecture.lecture_id || index} className="lecture-card">
      <div className="lecture-time-badge">
        <Clock size={16} />
        {lecture.start_time} – {lecture.end_time}
      </div>

      <div className="lecture-info">
        <h4>{lecture.subject}</h4>
        <div className="lecture-meta">
          <span className="badge classroom">📍 Room: {lecture.classroom || 'N/A'}</span>
          <span className="badge sem">📚 Sem: {lecture.semester || 'N/A'}</span>
          <span className="badge dept">🏛️ Branch: {lecture.department || 'N/A'}</span>
        </div>
      </div>

      <div className="substitutes-section">
        {/* ── CLASS SUBSTITUTE ── */}
        <h5 style={{ marginBottom: '0.4rem', color: 'var(--primary-color)' }}>
          🔄 Class Substitute
        </h5>
        <p style={{ fontSize: '0.78rem', opacity: 0.6, marginBottom: '0.6rem' }}>
          Faculty who teach the same class and can exchange lectures on another day
        </p>
        {lecture.class_substitutes && lecture.class_substitutes.length > 0 ? (
          <div className="substitutes-grid">
            {lecture.class_substitutes.slice(0, 5).map((sub, idx) => (
              <div key={sub.id} className={`sub-card ${idx === 0 ? 'top-pick' : ''}`}>
                <div className="sub-header">
                  {idx === 0 && <span className="top-badge">Top Pick</span>}
                  <span className="sub-name">{sub.name}</span>
                </div>
                <div className="sub-stats">
                  <span className="stat-badge load">
                    <Users size={14} /> Load: {sub.lectures_today}
                  </span>
                  {sub.department && (
                    <span className="stat-badge dept">🏛️ {sub.department}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-subs" style={{ marginBottom: '1rem' }}>
            No faculty available from same class
          </p>
        )}

        {/* ── OTHER SUBSTITUTES ── */}
        <h5 style={{ marginTop: '1rem', marginBottom: '0.4rem', color: '#f59e0b' }}>
          👥 Other Substitutes
        </h5>
        <p style={{ fontSize: '0.78rem', opacity: 0.6, marginBottom: '0.6rem' }}>
          Free faculty from other classes available at this time
        </p>
        {lecture.other_substitutes && lecture.other_substitutes.length > 0 ? (
          <div className="substitutes-grid">
            {lecture.other_substitutes.slice(0, 5).map((sub, idx) => (
              <div key={sub.id} className="sub-card">
                <div className="sub-header">
                  <span className="sub-name">{sub.name}</span>
                </div>
                <div className="sub-stats">
                  <span className="stat-badge load">
                    <Users size={14} /> Load: {sub.lectures_today}
                  </span>
                  {sub.department && (
                    <span className="stat-badge dept">🏛️ {sub.department}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-subs">No other faculty available at this time.</p>
        )}
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function FacultySubstitute() {
  // Mode
  const [mode, setMode] = useState('single');

  // Faculty autocomplete
  const [facultyName, setFacultyName]     = useState('');
  const [searchTerm, setSearchTerm]       = useState('');
  const [faculties, setFaculties]         = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Single-day
  const [day, setDay] = useState('Monday');

  // Date-range
  const [startDate, setStartDate] = useState(getToday());
  const [endDate, setEndDate]     = useState(addDays(getToday(), 1));

  // Results
  const [substituteData, setSubstituteData] = useState(null);
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState(null);

  // Collapsible accordion
  const [collapsedDays, setCollapsedDays] = useState({});
  const toggleDay = (date) =>
    setCollapsedDays(prev => ({ ...prev, [date]: !prev[date] }));

  // Fetch all faculties once for autocomplete
  useState(() => {
    axios.get(`${API_BASE_URL}/faculties`)
      .then(r => setFaculties(r.data))
      .catch(e => console.error('Error fetching faculties:', e));
  }, []);

  const filteredFaculties = faculties.filter(f =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Days selected counter
  const daysSelected = startDate && endDate
    ? Math.round((new Date(endDate) - new Date(startDate)) / 86400000) + 1
    : 0;

  const handleStartDateChange = (e) => {
    const sd = e.target.value;
    setStartDate(sd);
    const maxEnd = addDays(sd, 14);
    if (!endDate || endDate < sd) setEndDate(sd);
    else if (endDate > maxEnd) setEndDate(maxEnd);
  };

  // ── Search ──────────────────────────────────────────────────────────────
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!facultyName.trim()) return;
    setIsDropdownOpen(false);
    setLoading(true);
    setError(null);
    setSubstituteData(null);
    setCollapsedDays({});

    try {
      if (mode === 'single') {
        const res = await axios.get(
          `${API_BASE_URL}/faculty/${encodeURIComponent(facultyName)}/substitutes`,
          { params: { day } }
        );
        setSubstituteData({ ...res.data, mode: 'single' });
      } else {
        if (daysSelected < 1) { setError('End date must be on or after start date.'); return; }
        if (daysSelected > 15) { setError('Date range cannot exceed 15 days.'); return; }
        const res = await axios.get(
          `${API_BASE_URL}/faculty/${encodeURIComponent(facultyName)}/substitutes-range`,
          { params: { start_date: startDate, end_date: endDate } }
        );
        setSubstituteData({ ...res.data, mode: 'range' });
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to find faculty. Please check the name.');
    } finally {
      setLoading(false);
    }
  };

  // ── Download PDF ──────────────────────────────────────────────────────────
  const downloadPDF = () => {
    if (!substituteData || substituteData.mode !== 'range') return;

    const fac  = substituteData.faculty;
    const days = substituteData.days;
    const totalLectures = days.reduce((s, d) => s + d.lectures.length, 0);

    // Build per-day HTML blocks
    const dayBlocks = days.map(dayData => {
      if (dayData.lectures.length === 0) {
        return `
          <div class="day-block">
            <div class="day-header">
              <span class="day-date">${dayData.date}</span>
              <span class="day-name">${dayData.weekday}</span>
              <span class="day-badge free">✓ Free Day</span>
            </div>
            <p class="no-lecture">No lectures scheduled on this day.</p>
          </div>`;
      }

      const lectureRows = dayData.lectures.map((lec, i) => {
        const classSubs = (lec.class_substitutes || []).slice(0, 5)
          .map(s => `<li><strong>${s.name}</strong> &nbsp;<span class="load">Load: ${s.lectures_today}</span> &nbsp;<span class="dept-tag">${s.department || ''}</span></li>`)
          .join('') || '<li class="none">No faculty available from same class</li>';
        const otherSubs = (lec.other_substitutes || []).slice(0, 5)
          .map(s => `<li><strong>${s.name}</strong> &nbsp;<span class="load">Load: ${s.lectures_today}</span> &nbsp;<span class="dept-tag">${s.department || ''}</span></li>`)
          .join('') || '<li class="none">None available at this time</li>';

        return `
          <div class="lecture-block ${i > 0 ? 'lecture-sep' : ''}">
            <div class="lec-meta">
              <span class="lec-time">🕒 ${lec.start_time} – ${lec.end_time}</span>
              <span class="lec-subject">${lec.subject}</span>
            </div>
            <div class="lec-tags">
              <span class="tag">📍 Room: ${lec.classroom || 'N/A'}</span>
              <span class="tag">📚 Sem: ${lec.semester || 'N/A'}</span>
              <span class="tag">🏛️ Branch: ${lec.department || 'N/A'}</span>
            </div>
            <div class="sub-cols">
              <div class="sub-col">
                <div class="sub-col-header class-header">🔄 Class Substitute</div>
                <ul>${classSubs}</ul>
              </div>
              <div class="sub-col">
                <div class="sub-col-header other-header">👥 Other Substitutes</div>
                <ul>${otherSubs}</ul>
              </div>
            </div>
          </div>`;
      }).join('');

      return `
        <div class="day-block">
          <div class="day-header">
            <span class="day-date">${dayData.date}</span>
            <span class="day-name">${dayData.weekday}</span>
            <span class="day-badge busy">${dayData.lectures.length} Lecture${dayData.lectures.length !== 1 ? 's' : ''}</span>
          </div>
          ${lectureRows}
        </div>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Substitute Schedule – ${fac.name}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1a1a2e; background: #fff; padding: 24px; }
  h1 { font-size: 20px; font-weight: 700; color: #1e1b4b; }
  .report-header { border-bottom: 3px solid #4f46e5; padding-bottom: 12px; margin-bottom: 20px; }
  .report-header p { color: #555; margin-top: 4px; font-size: 12px; }
  .report-meta { display: flex; gap: 24px; margin-top: 8px; flex-wrap: wrap; }
  .report-meta span { background: #eef2ff; color: #4338ca; padding: 3px 10px; border-radius: 999px; font-weight: 600; font-size: 11px; }
  .day-block { margin-bottom: 22px; border: 1px solid #e0e0f0; border-radius: 10px; overflow: hidden; page-break-inside: avoid; }
  .day-header { display: flex; align-items: center; gap: 12px; background: #4f46e5; color: #fff; padding: 10px 16px; }
  .day-date { font-weight: 700; font-size: 14px; }
  .day-name { font-size: 12px; opacity: 0.85; }
  .day-badge { margin-left: auto; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
  .day-badge.busy { background: rgba(255,255,255,0.25); }
  .day-badge.free { background: #10b981; }
  .no-lecture { padding: 14px 16px; color: #888; font-style: italic; }
  .lecture-block { padding: 12px 16px; }
  .lecture-sep { border-top: 1px solid #eee; }
  .lec-meta { display: flex; align-items: baseline; gap: 12px; margin-bottom: 6px; }
  .lec-time { font-weight: 700; color: #4f46e5; white-space: nowrap; }
  .lec-subject { font-weight: 600; font-size: 13px; color: #1e1b4b; }
  .lec-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .tag { background: #f1f5f9; color: #475569; padding: 2px 9px; border-radius: 6px; font-size: 11px; }
  .sub-cols { display: flex; gap: 16px; }
  .sub-col { flex: 1; min-width: 0; background: #fafafa; border: 1px solid #e8e8f0; border-radius: 8px; overflow: hidden; }
  .sub-col-header { padding: 6px 12px; font-size: 11px; font-weight: 700; }
  .class-header { background: #eef2ff; color: #4338ca; }
  .other-header { background: #fffbeb; color: #92400e; }
  ul { list-style: none; padding: 8px 12px; display: flex; flex-direction: column; gap: 4px; }
  li { font-size: 11px; color: #374151; }
  li.none { color: #aaa; font-style: italic; }
  .load { color: #6366f1; font-size: 10px; }
  .dept-tag { background: #e0e7ff; color: #3730a3; padding: 1px 6px; border-radius: 4px; font-size: 10px; }
  .footer { margin-top: 28px; border-top: 1px solid #ddd; padding-top: 10px; color: #999; font-size: 10px; text-align: center; }
  @media print {
    body { padding: 12px; }
    .day-block { page-break-inside: avoid; }
  }
</style>
</head>
<body>
  <div class="report-header">
    <h1>Substitute Schedule Report</h1>
    <p>Generated on ${new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
    <div class="report-meta">
      <span>👤 ${fac.name}</span>
      <span>🏛️ ${fac.department || 'N/A'}</span>
      <span>📅 ${substituteData.start_date} → ${substituteData.end_date}</span>
      <span>📆 ${substituteData.total_days} Days</span>
      <span>📋 ${totalLectures} Total Lectures</span>
    </div>
  </div>
  ${dayBlocks}
  <div class="footer">Faculty Free Slot Finder — Substitute Schedule | Confidential</div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => { win.focus(); win.print(); };
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="substitute-container"
    >
      {/* ── Form card ── */}
      <div className="search-card">
        <div className="header-text">
          <h2>Find Substitutes</h2>
          <p>Search for an absent faculty to find the best available substitutes for their classes.</p>
        </div>

        {/* Mode toggle */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {[
            { key: 'single', label: '📅 Single Day' },
            { key: 'range',  label: '📆 Date Range (up to 15 days)' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => { setMode(key); setSubstituteData(null); setError(null); }}
              className={mode === key ? 'primary' : ''}
              style={{
                flex: 1, padding: '0.6rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600,
                border: mode === key ? 'none' : '1px solid rgba(255,255,255,0.2)',
                background: mode === key ? undefined : 'transparent',
                color: mode !== key ? 'rgba(255,255,255,0.7)' : undefined,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="search-form">
          {/* Faculty autocomplete */}
          <div className="input-group autocomplete-wrapper">
            <label>Absent Faculty Name</label>
            <input
              type="text"
              placeholder="Type to search faculty..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setFacultyName(e.target.value); setIsDropdownOpen(true); }}
              onFocus={() => setIsDropdownOpen(true)}
              className="search-input"
            />
            {isDropdownOpen && filteredFaculties.length > 0 && (
              <div className="autocomplete-dropdown">
                {filteredFaculties.map(f => (
                  <div key={f.id} className="dropdown-item"
                    onClick={() => { setFacultyName(f.name); setSearchTerm(f.name); setIsDropdownOpen(false); }}
                  >
                    {f.name}
                  </div>
                ))}
              </div>
            )}
            {isDropdownOpen && <div className="dropdown-overlay" onClick={() => setIsDropdownOpen(false)} />}
          </div>

          {/* Single day selector */}
          {mode === 'single' && (
            <div className="input-group">
              <label>Day of Absence</label>
              <select value={day} onChange={e => setDay(e.target.value)} className="day-select">
                {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}

          {/* Date range selectors */}
          {mode === 'range' && (
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div className="input-group" style={{ flex: 1, minWidth: '150px' }}>
                <label>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  min={getToday()}
                  onChange={handleStartDateChange}
                  style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: 'inherit', width: '100%' }}
                />
              </div>
              <div className="input-group" style={{ flex: 1, minWidth: '150px' }}>
                <label>End Date</label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  max={addDays(startDate, 14)}
                  onChange={e => setEndDate(e.target.value)}
                  style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: 'inherit', width: '100%' }}
                />
              </div>
              {daysSelected > 0 && (
                <div style={{
                  padding: '0.6rem 1.1rem',
                  background: 'rgba(99,102,241,0.15)',
                  borderRadius: '8px', color: '#a5b4fc', fontWeight: 700, whiteSpace: 'nowrap'
                }}>
                  {daysSelected} day{daysSelected !== 1 ? 's' : ''} selected
                </div>
              )}
            </div>
          )}

          <button type="submit" className="primary search-btn" disabled={loading}>
            {loading ? <Loader2 className="spinner" size={20} /> : <Search size={20} />}
            Find Substitutes
          </button>
        </form>
      </div>

      {/* Error */}
      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="error-message">
          <AlertCircle size={24} />
          <div><h3>Search Failed</h3><p>{error}</p></div>
        </motion.div>
      )}

      {/* ── Single-day results ── */}
      {substituteData && substituteData.mode === 'single' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="results-container">
          <div className="absent-faculty-header">
            <div className="faculty-icon"><UserX size={32} /></div>
            <div>
              <h3>{substituteData.faculty.name}</h3>
              <p>Absent on {substituteData.day} • {substituteData.faculty.department} Department</p>
            </div>
          </div>

          {substituteData.lectures.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={48} color="#10b981" />
              <h3>Free Day!</h3>
              <p>No lectures on {substituteData.day}. No substitutes needed.</p>
            </div>
          ) : (
            <div className="lectures-timeline">
              {substituteData.lectures.map((lec, i) => <LectureCard key={i} lecture={lec} index={i} />)}
            </div>
          )}
        </motion.div>
      )}

      {/* ── Date-range results ── */}
      {substituteData && substituteData.mode === 'range' && (() => {
        const totalLectures = substituteData.days.reduce((s, d) => s + d.lectures.length, 0);
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="results-container">

            {/* Header row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div className="absent-faculty-header" style={{ margin: 0, flex: 1 }}>
                <div className="faculty-icon"><UserX size={32} /></div>
                <div>
                  <h3>{substituteData.faculty.name}</h3>
                  <p>
                    {substituteData.start_date} → {substituteData.end_date}
                    &nbsp;•&nbsp; {substituteData.total_days} days
                    &nbsp;•&nbsp; {totalLectures} total lectures
                  </p>
                </div>
              </div>

              <button
                onClick={downloadPDF}
                className="primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.3rem', whiteSpace: 'nowrap' }}
              >
                <Download size={18} /> Download PDF
              </button>
            </div>

            {/* Day accordion */}
            {substituteData.days.map(dayData => (
              <div
                key={dayData.date}
                style={{ marginBottom: '0.85rem', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', overflow: 'hidden' }}
              >
                {/* Day header — click to collapse/expand */}
                <div
                  onClick={() => toggleDay(dayData.date)}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.9rem 1.4rem',
                    background: 'rgba(255,255,255,0.04)', cursor: 'pointer', userSelect: 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Calendar size={20} style={{ color: 'var(--primary-color)', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 700 }}>{dayData.date}</div>
                      <div style={{ fontSize: '0.78rem', opacity: 0.55 }}>{dayData.weekday}</div>
                    </div>
                    <span style={{
                      background: dayData.lectures.length > 0 ? 'rgba(99,102,241,0.18)' : 'rgba(16,185,129,0.15)',
                      color:      dayData.lectures.length > 0 ? '#a5b4fc' : '#10b981',
                      padding: '0.2rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 600
                    }}>
                      {dayData.lectures.length > 0
                        ? `${dayData.lectures.length} lecture${dayData.lectures.length !== 1 ? 's' : ''}`
                        : '✓ Free Day'}
                    </span>
                  </div>
                  {collapsedDays[dayData.date]
                    ? <ChevronDown size={20} style={{ opacity: 0.5 }} />
                    : <ChevronUp   size={20} style={{ opacity: 0.5 }} />}
                </div>

                {/* Collapsible content */}
                <AnimatePresence initial={false}>
                  {!collapsedDays[dayData.date] && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeInOut' }}
                      style={{ overflow: 'hidden' }}
                    >
                      {dayData.lectures.length === 0 ? (
                        <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.5 }}>
                          <CheckCircle2 size={28} color="#10b981" style={{ margin: '0 auto 0.5rem auto' }} />
                          <p>No lectures scheduled — free day</p>
                        </div>
                      ) : (
                        <div className="lectures-timeline" style={{ padding: '1.25rem' }}>
                          {dayData.lectures.map((lec, i) => <LectureCard key={i} lecture={lec} index={i} />)}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </motion.div>
        );
      })()}
    </motion.div>
  );
}
