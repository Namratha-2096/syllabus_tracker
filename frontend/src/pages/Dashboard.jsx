import { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './Dashboard.css';

const Dashboard = () => {
  const [subjects, setSubjects] = useState([]);
  const [exploreSubjects, setExploreSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('my_subjects');
  const [joinCode, setJoinCode] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (activeTab === 'explore') {
      fetchExploreSubjects();
    }
  }, [activeTab]);

  const fetchSubjects = async () => {
    try {
      const { data } = await axios.get('/subjects');
      setSubjects(data);
    } catch (error) {
      console.error('Error fetching subjects', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExploreSubjects = async () => {
    try {
      setExploreLoading(true);
      const { data } = await axios.get('/subjects/explore');
      setExploreSubjects(data);
    } catch (error) {
      console.error('Error fetching explore subjects', error);
    } finally {
      setExploreLoading(false);
    }
  };

  const handleJoinSubject = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    
    try {
      setJoinLoading(true);
      setJoinError('');
      await axios.post(`/subjects/${joinCode}/join`);
      await fetchSubjects();
      if (activeTab === 'explore') {
        await fetchExploreSubjects();
      }
      setActiveTab('joined');
      setJoinCode('');
    } catch (error) {
      console.error('Failed to join subject', error);
      setJoinError('Invalid code or you have already joined this subject.');
    } finally {
      setJoinLoading(false);
    }
  };

  const handleJoinFromExplore = async (inviteCode) => {
    try {
      setJoinLoading(true);
      setJoinError('');
      await axios.post(`/subjects/${inviteCode}/join`);
      await fetchSubjects();
      await fetchExploreSubjects();
      setActiveTab('joined');
    } catch (error) {
      console.error('Failed to join subject', error);
      setJoinError('Could not join this subject. It may no longer be available.');
    } finally {
      setJoinLoading(false);
    }
  };

  const mySubjects = subjects.filter(s => s.createdBy._id === user?._id);
  const joinedSubjects = subjects.filter(s => s.createdBy._id !== user?._id);

  const displaySubjects = activeTab === 'my_subjects' ? mySubjects : joinedSubjects;
  const shouldShowExplore = activeTab === 'explore';

  return (
    <div className="dashboard-page">
      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="nav-brand">
          <div className="nav-logo">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
          </div>
          <span className="nav-title">SyllabusTracker</span>
        </div>

        <div className="nav-user">
          <div className="user-info">
            <span className="user-name">{user?.name}</span>
            <span className="user-email">{user?.email}</span>
          </div>
          <div className="user-avatar-wrapper" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
            <img 
              src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}`} 
              alt="Profile" 
              className="user-avatar"
            />
            {/* Dropdown Menu */}
            <div className={`dropdown-menu ${isDropdownOpen ? 'visible' : ''}`}>
              <Link 
                to="/profile"
                className="dropdown-item"
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                My Profile
              </Link>
              <button 
                onClick={logout}
                className="dropdown-item text-danger"
              >
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        
        {/* Header Section */}
        <div className="page-header">
          <div>
            <h1 className="welcome-title">Welcome back, {user?.name ? user.name.split(' ')[0] : 'User'}!</h1>
            <p className="welcome-subtitle">Here's an overview of your subjects and progress.</p>
          </div>
          <button 
            onClick={() => navigate('/create-subject')}
            className="btn-primary"
          >
            <svg style={{width:'1.25rem', height:'1.25rem', marginRight:'0.5rem'}} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            Create Tracker
          </button>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'my_subjects' ? 'active' : ''}`}
            onClick={() => setActiveTab('my_subjects')}
          >
            My Subjects 
            <span className="tab-badge">{mySubjects.length}</span>
            {activeTab === 'my_subjects' && <div className="tab-indicator"></div>}
          </button>
          
          <button 
            className={`tab ${activeTab === 'joined' ? 'active' : ''}`}
            onClick={() => setActiveTab('joined')}
          >
            Joined Groups
            <span className="tab-badge">{joinedSubjects.length}</span>
            {activeTab === 'joined' && <div className="tab-indicator"></div>}
          </button>

          <button 
            className={`tab ${activeTab === 'explore' ? 'active' : ''}`}
            onClick={() => setActiveTab('explore')}
          >
            Explore Subjects
            {activeTab === 'explore' && <div className="tab-indicator"></div>}
          </button>

          <button 
            className={`tab ${activeTab === 'join_code' ? 'active' : ''}`}
            onClick={() => setActiveTab('join_code')}
          >
            Join via Code
            {activeTab === 'join_code' && <div className="tab-indicator"></div>}
          </button>
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="loader-container" style={{minHeight:'40vh'}}>
             <div className="spinner spinner-large"></div>
          </div>
        ) : activeTab === 'join_code' ? (
          /* Join Code Section */
          <div className="join-section">
            <div className="join-card">
              <div className="join-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              </div>
              <h2 className="join-title">Join a Subject Group</h2>
              <p className="join-desc">Enter the invite code from your friend to join their tracker.</p>
              
              {joinError && (
                <div className="error-message" style={{marginBottom: '1rem'}}>
                  {joinError}
                </div>
              )}

              <form onSubmit={handleJoinSubject}>
                <input
                  type="text"
                  placeholder="e.g. 64d9f1a2..."
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="join-input"
                />
                <button 
                  type="submit" 
                  disabled={joinLoading || !joinCode.trim()}
                  className="join-btn"
                >
                  {joinLoading ? 'Joining...' : 'Join Tracker'}
                </button>
              </form>
            </div>
          </div>
        ) : shouldShowExplore ? (
          /* Explore Subjects */
          exploreLoading ? (
            <div className="loader-container" style={{minHeight:'40vh'}}>
              <div className="spinner spinner-large"></div>
            </div>
          ) : exploreSubjects.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{width:'2rem', height:'2rem'}}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              </div>
              <h3 className="empty-title">No subjects to explore yet</h3>
              <p className="empty-desc">
                There are no public groups available right now. Try creating your own tracker or join via a code.
              </p>
              <button onClick={() => setActiveTab('join_code')} className="empty-action">Join via invite code &rarr;</button>
            </div>
          ) : (
            <div className="subject-grid">
              {exploreSubjects.map(subject => (
                <div key={subject._id} className="subject-card">
                  <div className="card-content">
                    <div className="card-accent-line"></div>

                    <div className="card-header">
                      <h3 className="card-title">{subject.name}</h3>
                      {subject.isGroup && (
                        <span className="badge badge-brand">Group</span>
                      )}
                    </div>

                    <div className="card-meta">
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                      {subject.syllabus.reduce((acc, topic) => acc + topic.subtopics.length, 0)} Topics
                    </div>

                    <div className="card-meta" style={{marginBottom: '1rem'}}>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      {subject.createdBy.name}
                    </div>

                    <div className="card-footer">
                      <button
                        onClick={() => handleJoinFromExplore(subject.inviteCode || subject._id)}
                        className="btn-primary"
                        disabled={joinLoading}
                      >
                        {joinLoading ? 'Joining...' : 'Join Group'}
                      </button>
                      <span className="card-id">Code: {subject.inviteCode}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : displaySubjects.length === 0 ? (
          /* Empty State */
          <div className="empty-state">
            <div className="empty-icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{width:'2rem', height:'2rem'}}><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <h3 className="empty-title">
              {activeTab === 'my_subjects' ? 'No subjects created yet' : 'No joined groups yet'}
            </h3>
            <p className="empty-desc">
              {activeTab === 'my_subjects' 
                ? 'Create your first syllabus tracker to start monitoring your progress and invite friends.' 
                : 'Join a group using an invite code to collaborate on a syllabus with others.'}
            </p>
            {activeTab === 'my_subjects' ? (
              <Link to="/create-subject" className="empty-action">Create your first subject &rarr;</Link>
            ) : (
              <button onClick={() => setActiveTab('join_code')} className="empty-action">Enter an invite code &rarr;</button>
            )}
          </div>
        ) : (
          /* Cards Grid */
          <div className="subject-grid">
            {displaySubjects.map(subject => (
              <Link to={`/subject/${subject._id}`} key={subject._id} className="subject-card">
                <div className="card-content">
                  <div className="card-accent-line"></div>
                  
                  <div className="card-header">
                    <h3 className="card-title">{subject.name}</h3>
                    {subject.isGroup && (
                      <span className="badge badge-brand">Group</span>
                    )}
                  </div>
                  
                  <div className="card-meta">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                    {subject.syllabus.reduce((acc, topic) => acc + topic.subtopics.length, 0)} Topics
                  </div>
                  
                  {activeTab === 'joined' && (
                    <div className="card-meta" style={{marginBottom: '1rem'}}>
                      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      {subject.createdBy.name}
                    </div>
                  )}

                  <div className="card-footer">
                    <span className="card-link">Open Tracker &rarr;</span>
                    {subject.isGroup && activeTab === 'my_subjects' && (
                      <span className="card-id">Code: {subject.inviteCode || subject._id.substring(0, 8) + '...'}</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
