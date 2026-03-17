import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CalendarSearch, Search, UserMinus } from 'lucide-react';
import FacultySearch from './components/FacultySearch';
import FreeSlotFinder from './components/FreeSlotFinder';
import FacultySubstitute from './components/FacultySubstitute';
import Chatbot from './components/Chatbot';

function App() {
  const [activeTab, setActiveTab] = useState('faculty');

  return (
    <>
      <div className="app-container" style={{ position: 'relative' }}>

        <header className="header">
          <div className="header-left">
            <div className="header-titles">
              <h1>Faculty Insight</h1>
              <p>Administrative Timetable Portal</p>
            </div>
          </div>
          <img src="/logo.png" alt="GH Raisoni College" className="college-logo" />
        </header>

        <main className="main-content">
          <div className="tabs">
            <button 
              className={`tab-button ${activeTab === 'faculty' ? 'active' : ''}`}
              onClick={() => setActiveTab('faculty')}
            >
              <CalendarSearch size={18} />
              Faculty Timetable
            </button>
            <button 
              className={`tab-button ${activeTab === 'freeslot' ? 'active' : ''}`}
              onClick={() => setActiveTab('freeslot')}
            >
              <Search size={18} />
              Find Free Faculty
            </button>
            <button 
              className={`tab-button ${activeTab === 'substitute' ? 'active' : ''}`}
              onClick={() => setActiveTab('substitute')}
            >
              <UserMinus size={18} />
              Find Substitutes
            </button>
          </div>

          <div style={{ position: 'relative', width: '100%' }}>
            <AnimatePresence mode="wait">
              {activeTab === 'faculty' && <FacultySearch key="faculty" />}
              {activeTab === 'freeslot' && <FreeSlotFinder key="freeslot" />}
              {activeTab === 'substitute' && <FacultySubstitute key="substitute" />}
            </AnimatePresence>
          </div>
        </main>
        
        {/* Floating Chatbot */}
        <Chatbot />
      </div>
    </>
  );
}

export default App;
