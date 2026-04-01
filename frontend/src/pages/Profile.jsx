import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './Profile.css';

const Profile = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({
    createdSubjects: 0,
    joinedGroups: 0,
    completedTopics: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await axios.get('/auth/profile');
        if (data.stats) {
          setStats(data.stats);
        }
      } catch (error) {
        console.error('Error fetching profile stats', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="loader-container">
        <div className="spinner spinner-large"></div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        
        <div className="flex items-center space-x-4 mb-8">
          <button onClick={() => navigate('/dashboard')} className="btn-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Profile & Stats</h1>
        </div>

        {/* Profile Header */}
        <div className="profile-header">
          <img 
            src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&size=128`} 
            alt="Profile Avatar" 
            className="profile-avatar-large"
          />
          <div className="profile-info">
            <h2 className="profile-name">{user?.name}</h2>
            <p className="profile-email">{user?.email}</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.completedTopics}</span>
              <span className="stat-label">Topics Completed</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.createdSubjects}</span>
              <span className="stat-label">Subjects Created</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon emerald">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            </div>
            <div className="stat-content">
              <span className="stat-value">{stats.joinedGroups}</span>
              <span className="stat-label">Groups Joined</span>
            </div>
          </div>
        </div>

        {/* Settings Area */}
        <div className="settings-section">
          <div className="settings-header">
            <h3 className="settings-title">Account Settings</h3>
          </div>
          <div className="settings-list">
            <div className="settings-item" onClick={() => alert('Editing profile is coming soon!')}>
              <div className="settings-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              </div>
              Edit Profile Name
            </div>
            <div className="settings-item danger" onClick={logout}>
              <div className="settings-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              </div>
              Sign Out
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;
