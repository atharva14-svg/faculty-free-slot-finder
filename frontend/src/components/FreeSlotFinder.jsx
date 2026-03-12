import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Users, CheckCircle, BookOpen, Clock } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function FreeSlotFinder() {
  const [formData, setFormData] = useState({
    day: 'Monday',
    start_time: '10:30',
    end_time: '11:30',
    department: '',
    semester: '',
    subject_preference: ''
  });

  const [freeFaculty, setFreeFaculty] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [subjectsList, setSubjectsList] = useState([]);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const params = {};
        if (formData.department) params.department = formData.department;
        if (formData.semester) params.semester = formData.semester;

        const response = await axios.get(`${API_BASE_URL}/subjects`, { params });
        setSubjectsList(response.data);
      } catch (err) {
        console.error('Failed to fetch subjects', err);
      }
    };
    fetchSubjects();
  }, [formData.department, formData.semester]);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const timeOptions = [
    { label: '09:30 AM', value: '09:30' },
    { label: '10:30 AM', value: '10:30' },
    { label: '11:30 AM', value: '11:30' },
    { label: '12:30 PM', value: '12:30' },
    { label: '01:30 PM', value: '13:30' },
    { label: '02:30 PM', value: '14:30' },
    { label: '03:30 PM', value: '15:30' },
    { label: '04:30 PM', value: '16:30' },
    { label: '05:30 PM', value: '17:30' }
  ];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFreeFaculty(null);

    try {
      // Append seconds because backend expects HH:MM:SS format
      const params = {
        ...formData,
        start_time: `${formData.start_time}:00`,
        end_time: `${formData.end_time}:00`,
      };

      // Clean empty strings so they aren't sent to API
      Object.keys(params).forEach(key => {
        if (!params[key]) {
          delete params[key];
        }
      });

      const response = await axios.get(`${API_BASE_URL}/free-faculty`, { params });
      setFreeFaculty(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch free faculty');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
    >
      <form onSubmit={handleSearch} className="search-container mb-8">
        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>

          <div className="input-group" style={{ minWidth: '200px' }}>
            <label>Day of Week</label>
            <select name="day" value={formData.day} onChange={handleChange} required>
              {daysOfWeek.map(day => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Time Window</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <select
                name="start_time"
                value={formData.start_time}
                onChange={handleChange}
                required
                style={{ flex: 1, appearance: 'auto', paddingRight: '1rem' }}
              >
                {timeOptions.map(time => (
                  <option key={`start-${time.value}`} value={time.value}>{time.label}</option>
                ))}
              </select>
              <span style={{ color: 'var(--text-secondary)' }}>to</span>
              <select
                name="end_time"
                value={formData.end_time}
                onChange={handleChange}
                required
                style={{ flex: 1, appearance: 'auto', paddingRight: '1rem' }}
              >
                {timeOptions.map(time => (
                  <option key={`end-${time.value}`} value={time.value}>{time.label}</option>
                ))}
              </select>
            </div>
          </div>

        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '1rem 0', opacity: 0.5 }} />

        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '-0.5rem' }}>Optional Filters</p>

        <div className="input-row">
          <div className="input-group">
            <label>Department</label>
            <select name="department" value={formData.department} onChange={handleChange}>
              <option value="">Any Department</option>
              <option value="CSE">CSE</option>
              <option value="CSE-AI">CSE-AI</option>
              <option value="AIML">AIML</option>
              <option value="AI">AI</option>
              <option value="IT">IT</option>
              <option value="DATA SCIENCE">DATA SCIENCE</option>
              <option value="CYBER SECURITY">CYBER SECURITY</option>
              <option value="IOT">IOT</option>
              <option value="MECH">MECH</option>
              <option value="CIVIL">CIVIL</option>
              <option value="EE">EE</option>
              <option value="ETRX">ETRX</option>
              <option value="ENTC">ENTC</option>
            </select>
          </div>

          <div className="input-group">
            <label>Semester</label>
            <select name="semester" value={formData.semester} onChange={handleChange}>
              <option value="">Any Semester</option>
              <option value="I">I</option>
              <option value="II">II</option>
              <option value="III">III</option>
              <option value="IV">IV</option>
              <option value="V">V</option>
              <option value="VI">VI</option>
              <option value="VII">VII</option>
              <option value="VIII">VIII</option>
            </select>
          </div>

          <div className="input-group">
            <label>Subject Expertise</label>
            <select name="subject_preference" value={formData.subject_preference} onChange={handleChange}>
              <option value="">Any Subject</option>
              {subjectsList.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? <Clock className="spinner" size={20} /> : <Search size={20} />}
            Find Free Faculty
          </button>
        </div>
      </form>

      {error && (
        <div className="empty-state" style={{ padding: '2rem', color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.3)' }}>
          <Users size={40} />
          <h3>{error}</h3>
        </div>
      )}

      {loading && !error && (
        <div className="loader-container">
          <Clock className="spinner" size={40} color="var(--primary-color)" />
        </div>
      )}

      {freeFaculty && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={24} color="#10b981" />
              Available Faculty <span style={{ opacity: 0.5, fontWeight: 'normal' }}>({freeFaculty.length} found)</span>
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <AnimatePresence>
              {freeFaculty.length > 0 ? (
                freeFaculty.map((fac, index) => (
                  <motion.div
                    key={fac.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index, duration: 0.3 }}
                    className="faculty-card"
                  >
                    <div className="faculty-avatar">
                      {fac.name.replace(/^(Dr\.|Prof\.)\s*/i, '')[0]}
                    </div>
                    <div className="faculty-info">
                      <h3>{fac.name}</h3>
                      <p>
                        <span><BookOpen size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} /> {fac.department || 'General'}</span>
                        {fac.expertise && <span>• {fac.expertise}</span>}
                      </p>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end' }}>
                      {fac.free_slots && fac.free_slots.length > 0 ? (
                        fac.free_slots.map((slot, i) => {
                          const formatTime = (t) => {
                            if (!t) return '';
                            const [h, m] = t.split(':');
                            const hours = parseInt(h, 10);
                            return `${hours % 12 || 12}:${m} ${hours >= 12 ? 'PM' : 'AM'}`;
                          };
                          return (
                            <span key={i} className="status-badge" style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                              <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: '-2px' }} />
                              {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                            </span>
                          );
                        })
                      ) : (
                        <span className="status-badge">Available Now</span>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="empty-state">
                  <Users size={48} />
                  <h3>No Available Faculty</h3>
                  <p>Try adjusting your time window or removing some filters.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
