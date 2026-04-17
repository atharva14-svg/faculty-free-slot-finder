import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, BookOpen, MapPin, Search } from 'lucide-react';
import axios from 'axios';

// The Backend API base URL
import API_BASE_URL from '../config';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const timeSlots = [
  { start: '09:30:00', end: '10:30:00', label: '09:30 - 10:30' },
  { start: '10:30:00', end: '11:30:00', label: '10:30 - 11:30' },
  { start: '11:30:00', end: '12:30:00', label: '11:30 - 12:30' },
  { start: '12:30:00', end: '13:30:00', label: '12:30 - 13:30' },
  { start: '13:30:00', end: '14:30:00', label: '13:30 - 14:30' },
  { start: '14:30:00', end: '15:30:00', label: '14:30 - 15:30' },
  { start: '15:30:00', end: '16:30:00', label: '15:30 - 16:30' },
  { start: '16:30:00', end: '17:30:00', label: '16:30 - 17:30' },
];

export default function FacultySearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [faculty, setFaculty] = useState(null);
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [facultyList, setFacultyList] = useState([]);

  useEffect(() => {
    const fetchFaculties = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/faculties`);
        setFacultyList(response.data);
      } catch (err) {
        console.error('Failed to load faculty list');
      }
    };
    fetchFaculties();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError(null);
    setFaculty(null);
    setTimetable(null);

    try {
      const response = await axios.get(`${API_BASE_URL}/faculty/${searchQuery}`);
      setFaculty(response.data.faculty);
      setTimetable(response.data.timetable);
    } catch (err) {
      setError(err.response?.data?.detail || 'An error occurred while fetching data.');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    // Remove "Dr." or "Prof." prefixes if existing for initials
    const cleanName = name.replace(/^(Dr\.|Prof\.)\s*/i, '');
    return cleanName.split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
    >
      <form onSubmit={handleSearch} className="search-container mb-8">
        <div className="input-group">
          <label>Faculty Name</label>
          <div className="search-input-wrapper">
            <input 
              type="text" 
              list="facultyOptions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type Faculty Name....."
            />
            <datalist id="facultyOptions">
              {facultyList.map((fac) => (
                <option key={fac.id} value={fac.name} />
              ))}
            </datalist>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? <Clock className="spinner" size={20} /> : <Search size={20} />}
              Search
            </button>
          </div>
        </div>
      </form>

      {error && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          className="empty-state"
          style={{ padding: '2rem', color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.3)' }}
        >
          <Search size={40} />
          <h3>{error}</h3>
          <p>Please check the spelling and try again.</p>
        </motion.div>
      )}

      {loading && !error && (
        <div className="loader-container">
          <Clock className="spinner" size={40} color="var(--primary-color)" />
        </div>
      )}

      {faculty && !loading && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          transition={{ delay: 0.2 }}
        >
          <div className="user-info-card">
            <div className="user-avatar">
              {getInitials(faculty.name)}
            </div>
            <div className="user-details">
              <h2>{faculty.name}</h2>
              <p>
                <BookOpen size={16} /> {faculty.department} Department
              </p>
            </div>
          </div>

          <div className="timetable-table-container">
            {timetable && timetable.length > 0 ? (
              <div className="table-responsive">
                <table className="faculty-timetable-table">
                  <thead>
                    <tr>
                      <th className="day-col-header">Day</th>
                      {timeSlots.map(ts => (
                        <th key={ts.start}>{ts.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {daysOfWeek.map(day => {
                      const dayEvents = timetable.filter(t => t.day === day);
                      if (dayEvents.length === 0) return null;

                      const cells = [];
                      let i = 0;
                      while (i < timeSlots.length) {
                        const currentSlot = timeSlots[i];
                        const event = dayEvents.find(e => e.start_time === currentSlot.start);
                        
                        if (event) {
                          const startHour = parseInt(event.start_time.split(':')[0]);
                          const endHour = parseInt(event.end_time.split(':')[0]);
                          const colSpan = Math.max(1, endHour - startHour);
                          
                          const isFree = event.subject.trim().toLowerCase() === 'free slot';
                          
                          cells.push(
                            <td key={i} colSpan={colSpan} className={`slot-cell ${isFree ? 'free' : 'busy'}`}>
                              <div className="slot-content">
                                <span className="subject">{event.subject}</span>
                                {!isFree && (
                                  <div className="slot-meta" style={{ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', gap: '4px', alignItems: 'center', marginTop: '4px', overflow: 'hidden' }}>
                                    {event.classroom && <span style={{ fontSize: '0.65rem', whiteSpace: 'nowrap' }}><MapPin size={10}/> {event.classroom}</span>}
                                    {event.semester && <span className="sem-badge" style={{ fontSize: '0.65rem', padding: '2px 4px', whiteSpace: 'nowrap' }}>{event.semester}</span>}
                                    {event.department && (
                                      <span className="sem-badge" style={{ backgroundColor: '#e0e7ff', color: '#3730a3', fontSize: '0.65rem', padding: '2px 4px', whiteSpace: 'nowrap' }}>
                                        🏛️ {event.department}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                          );
                          i += colSpan;
                        } else {
                          cells.push(<td key={i} className="slot-cell empty">-</td>);
                          i++;
                        }
                      }

                      return (
                        <tr key={day}>
                          <td className="day-col">{day}</td>
                          {cells}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state" style={{ width: '100%' }}>
                <Calendar size={48} />
                <h3>No Timetable Entries Found</h3>
                <p>This faculty member doesn't have any scheduled sessions.</p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
