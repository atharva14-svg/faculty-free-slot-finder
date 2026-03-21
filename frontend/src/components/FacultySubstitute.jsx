import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, UserX, AlertCircle, BookOpen, Clock, Users, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import API_BASE_URL from '../config';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function FacultySubstitute() {
  const [facultyName, setFacultyName] = useState('');
  const [day, setDay] = useState('Monday');
  const [substituteData, setSubstituteData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchedName, setSearchedName] = useState('');
  
  // Autocomplete state
  const [faculties, setFaculties] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all faculty names for autocomplete
  useState(() => {
    const fetchFaculties = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/faculties`);
        setFaculties(response.data);
      } catch (error) {
        console.error("Error fetching faculties:", error);
      }
    };
    fetchFaculties();
  }, []);

  const filteredFaculties = faculties.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!facultyName.trim()) return;

    setIsDropdownOpen(false);
    setLoading(true);
    setError(null);
    setSubstituteData(null);
    setSearchedName(facultyName);

    try {
      const response = await axios.get(
        `${API_BASE_URL}/faculty/${encodeURIComponent(facultyName)}/substitutes`,
        { params: { day } }
      );
      setSubstituteData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Failed to find faculty. Please check the name.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="substitute-container"
    >
      <div className="search-card">
        <div className="header-text">
          <h2>Find Substitutes</h2>
          <p>Search for an absent faculty to find the best available substitutes for their classes.</p>
        </div>

        <form onSubmit={handleSearch} className="search-form">
          <div className="input-group autocomplete-wrapper" style={{ position: 'relative' }}>
            <label>Absent Faculty Name</label>
            <input
              type="text"
              placeholder="Type to search faculty..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setFacultyName(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              className="search-input"
            />
            {isDropdownOpen && filteredFaculties.length > 0 && (
              <div 
                className="autocomplete-dropdown" 
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '0 0 8px 8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  maxHeight: '250px',
                  overflowY: 'auto',
                  zIndex: 50
                }}
              >
                {filteredFaculties.map((f) => (
                  <div 
                    key={f.id} 
                    className="dropdown-item"
                    style={{
                      padding: '0.8rem 1rem',
                      cursor: 'pointer',
                      borderBottom: '1px solid #f1f5f9'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = '#f8fafc';
                      e.target.style.color = '#5c187e';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'white';
                      e.target.style.color = 'inherit';
                    }}
                    onClick={() => {
                      setFacultyName(f.name);
                      setSearchTerm(f.name);
                      setIsDropdownOpen(false);
                    }}
                  >
                    {f.name}
                  </div>
                ))}
              </div>
            )}
            
            {/* Overlay to close dropdown when clicking outside */}
            {isDropdownOpen && (
              <div 
                style={{ position: 'fixed', top: 0, bottom: 0, left: 0, right: 0, zIndex: 40 }}
                onClick={() => setIsDropdownOpen(false)}
              />
            )}
          </div>

          <div className="input-group">
            <label>Day of Absence</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="day-select"
            >
              {DAYS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <button type="submit" className="primary" disabled={loading} style={{ alignSelf: 'flex-end', height: '44px' }}>
            {loading ? <Loader2 className="spinner" size={20} /> : <Search size={20} />}
            Find Substitutes
          </button>
        </form>
      </div>

      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="error-message">
          <AlertCircle size={24} />
          <div>
            <h3>Search Failed</h3>
            <p>{error}</p>
          </div>
        </motion.div>
      )}

      {substituteData && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="results-container"
        >
          <div className="absent-faculty-header">
            <div className="faculty-icon">
              <UserX size={32} />
            </div>
            <div>
              <h3>{substituteData.faculty.name}</h3>
              <p>Leaves on {substituteData.day} • {substituteData.faculty.department} Department</p>
            </div>
          </div>

          {substituteData.lectures.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={48} color="#10b981" />
              <h3>Free Day!</h3>
              <p>This faculty has no scheduled lectures on {substituteData.day}. No substitutes needed.</p>
            </div>
          ) : (
            <div className="lectures-timeline">
              {substituteData.lectures.map((lecture, index) => (
                <div key={lecture.lecture_id || index} className="lecture-card">
                  <div className="lecture-time-badge">
                    <Clock size={16} />
                    {lecture.start_time} - {lecture.end_time}
                  </div>
                  
                  <div className="lecture-info">
                    <h4>{lecture.subject}</h4>
                    <div className="lecture-meta">
                      <span className="badge classroom">{lecture.classroom}</span>
                      <span className="badge sem">{lecture.semester}</span>
                    </div>
                  </div>

                  <div className="substitutes-section">
                    <h5>Recommended Substitutes</h5>
                    {lecture.substitutes.length > 0 ? (
                      <div className="substitutes-grid">
                        {lecture.substitutes.slice(0, 5).map((sub, idx) => (
                          <div key={sub.id} className={`sub-card ${idx === 0 ? 'top-pick' : ''}`}>
                            <div className="sub-header">
                              {idx === 0 && <span className="top-badge">Top Pick</span>}
                              <span className="sub-name">{sub.name}</span>
                            </div>
                            
                            <div className="sub-stats">
                              {sub.teaches_same_subject && (
                                <span className="stat-badge expert" title="Teaches this subject">
                                  <BookOpen size={14} /> Subject Expert
                                </span>
                              )}
                              <span className="stat-badge load" title={`Has ${sub.lectures_today} lectures today`}>
                                <Users size={14} /> Load: {sub.lectures_today}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-subs">No free faculty found for this timeslot.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
