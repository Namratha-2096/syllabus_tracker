import { useState, useEffect, useContext, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import io from 'socket.io-client';
import { AuthContext } from '../context/AuthContext';
import ContributionHeatmap from '../components/ContributionHeatmap';
import './SubjectTracker.css';

const SubjectTracker = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  
  const [subject, setSubject] = useState(null);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [isEditingSyllabus, setIsEditingSyllabus] = useState(false);
  const [draftSyllabus, setDraftSyllabus] = useState([]);

  const fetchSubjectData = useCallback(async () => {
    try {
      setLoading(true);
      const [subjectRes, progressRes] = await Promise.all([
        axios.get(`/subjects/${id}`),
        axios.get(`/subjects/${id}/progress`)
      ]);
      setSubject(subjectRes.data);
      setProgress(progressRes.data);
    } catch (error) {
      console.error('Error fetching subject', error);
      if (error.response?.status === 404) {
        navigate('/dashboard');
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchSubjectData();
  }, [fetchSubjectData]);

  const handleExportPDF = () => {
    const element = document.getElementById('syllabus-export-area');
    const opt = {
      margin: 0.5,
      filename: `${subject.name}_Tracker.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  };

  const handleStatusChange = async (subtopicId, newStatus) => {
    try {
      // Optimistic update
      const existingRecordIndex = progress.findIndex(p => p.subtopicId === subtopicId && p.userId._id === user._id);
      let newProgress = [...progress];
      
      if (existingRecordIndex >= 0) {
        newProgress[existingRecordIndex].status = newStatus;
      } else {
        newProgress.push({
          subtopicId,
          status: newStatus,
          userId: { _id: user._id, name: user.name, avatar: user.avatar }
        });
      }
      setProgress(newProgress);

      // API Call
      await axios.put(`/subjects/${id}/progress`, {
        subtopicId,
        status: newStatus
      });
    } catch (error) {
      console.error('Failed to update status', error);
      // Revert on error
      fetchSubjectData();
    }
  };

  const handleToggleLock = async (subtopicId, locked) => {
    try {
      await axios.put(`/subjects/${id}/subtopic/${subtopicId}/lock`, { locked });
      fetchSubjectData();
    } catch (error) {
      console.error('Failed to update lock status', error);
    }
  };

  const handleAddNote = async (subtopicId) => {
    const text = (noteDrafts[subtopicId] || '').trim();
    if (!text) return;

    try {
      await axios.post(`/subjects/${id}/subtopic/${subtopicId}/notes`, { text });
      setNoteDrafts((prev) => ({ ...prev, [subtopicId]: '' }));
      fetchSubjectData();
    } catch (error) {
      console.error('Failed to add note', error);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await axios.delete(`/subjects/${id}/members/${memberId}`);
      fetchSubjectData();
    } catch (error) {
      console.error('Failed to remove member', error);
    }
  };

  const handleSaveSyllabus = async () => {
    try {
      await axios.put(`/subjects/${id}`, { syllabus: draftSyllabus });
      setIsEditingSyllabus(false);
      fetchSubjectData();
    } catch (error) {
      console.error('Failed to update syllabus', error);
    }
  };

  const updateDraftSyllabus = (topicIndex, title) => {
    const newDraft = [...draftSyllabus];
    newDraft[topicIndex].title = title;
    setDraftSyllabus(newDraft);
  };

  const updateDraftSubtopic = (topicIndex, subIndex, title) => {
    const newDraft = [...draftSyllabus];
    newDraft[topicIndex].subtopics[subIndex].title = title;
    setDraftSyllabus(newDraft);
  };

  const removeDraftTopic = (topicIndex) => {
    const newDraft = draftSyllabus.filter((_, i) => i !== topicIndex);
    setDraftSyllabus(newDraft);
  };

  const removeDraftSubtopic = (topicIndex, subIndex) => {
    const newDraft = [...draftSyllabus];
    newDraft[topicIndex].subtopics = newDraft[topicIndex].subtopics.filter((_, i) => i !== subIndex);
    setDraftSyllabus(newDraft);
  };

  const addDraftTopic = () => {
    setDraftSyllabus([...draftSyllabus, { title: 'New Topic', subtopics: [] }]);
  };

  const addDraftSubtopic = (topicIndex) => {
    const newDraft = [...draftSyllabus];
    newDraft[topicIndex].subtopics.push({ title: 'New Subtopic', statusByUser: {} });
    setDraftSyllabus(newDraft);
  };

  const getMyStatus = (subtopicId) => {
    const record = progress.find(p => p.subtopicId === subtopicId && p.userId._id === user._id);
    return record ? record.status : 'not_started';
  };

  useEffect(() => {
    const socket = io('http://localhost:5000');
    socket.emit('joinSubject', id);

    const refresh = () => fetchSubjectData();

    socket.on('progressUpdated', refresh);
    socket.on('subtopicLocked', refresh);
    socket.on('subtopicNoteAdded', refresh);
    socket.on('memberJoined', refresh);
    socket.on('memberRemoved', refresh);

    return () => {
      socket.emit('leaveSubject', id);
      socket.disconnect();
    };
  }, [id, fetchSubjectData]);

  if (loading) {
    return (
      <div className="loader-container">
        <div className="spinner spinner-large"></div>
      </div>
    );
  }

  if (!subject) return null;

  // Calculate overall completion
  let totalSubtopics = 0;
  let completedSubtopics = 0;
  
  subject.syllabus.forEach(t => {
    t.subtopics.forEach(st => {
      totalSubtopics++;
      if (getMyStatus(st._id) === 'done') completedSubtopics++;
    });
  });

  const completionPercentage = totalSubtopics === 0 ? 0 : Math.round((completedSubtopics / totalSubtopics) * 100);

  return (
    <div className="tracker-page">
      <div className="tracker-container">
        
        {/* Header */}
        <div className="tracker-header">
          <div className="header-left">
            <button onClick={() => navigate('/dashboard')} className="btn-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div>
              <div className="title-row">
                <h1 className="tracker-title">{subject.name}</h1>
                {subject.isGroup && (
                  <span className="badge badge-brand">Group</span>
                )}
              </div>
              <p className="creator-name">Created by {subject.createdBy._id === user._id ? 'You' : subject.createdBy.name}</p>
              
              {subject.isGroup && (
                <div className="join-id-badge">
                  <span className="join-id-label">Invite Code:</span>
                  <code className="join-id-code">{subject.inviteCode || subject._id}</code>
                </div>
              )}

              {subject.isGroup && subject.createdBy._id === user._id && (
                <div className="members-panel">
                  <div className="members-header">Group Members</div>
                  <div className="members-list">
                    {subject.members.map((member) => (
                      <div key={member._id} className="member-item">
                        <div className="member-avatar">
                          <img src={member.avatar || `https://ui-avatars.com/api/?name=${member.name}`} alt={member.name} />
                        </div>
                        <div className="member-info">
                          <div className="member-name">{member.name}</div>
                          <div className="member-email">{member.email}</div>
                        </div>
                        {member._id !== user._id && (
                          <button
                            className="btn-small btn-danger"
                            onClick={() => handleRemoveMember(member._id)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                {subject.createdBy._id === user._id && !isEditingSyllabus && (
                  <button 
                    onClick={() => {
                      setDraftSyllabus(JSON.parse(JSON.stringify(subject.syllabus)));
                      setIsEditingSyllabus(true);
                    }} 
                    className="btn-secondary"
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                  >
                    Edit Syllabus
                  </button>
                )}
                
                {isEditingSyllabus && (
                  <>
                    <button 
                      onClick={handleSaveSyllabus} 
                      className="btn-primary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      Save Changes
                    </button>
                    <button 
                      onClick={() => setIsEditingSyllabus(false)} 
                      className="btn-secondary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      Cancel
                    </button>
                  </>
                )}

                {!isEditingSyllabus && (
                  <button onClick={handleExportPDF} className="export-pdf-btn">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    Export as PDF
                  </button>
                )}
              </div>
            </div>
          </div>
          
          {/* Progress Bar overall */}
          <div className="progress-card">
            <div className="progress-header">
              <span className="progress-label">Your Progress</span>
              <span className="progress-value">{completionPercentage}%</span>
            </div>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${completionPercentage}%` }}></div>
            </div>
          </div>
        </div>

        {/* Heatmap (Only for Groups) */}
        {!isEditingSyllabus && subject.isGroup && (
          <ContributionHeatmap subject={subject} progress={progress} />
        )}

        {/* Syllabus Tree */}
        <div className="syllabus-tree" id="syllabus-export-area">
          {/* Injecting a hidden printable title just for the PDF export */}
          <div className="pdf-only-header" style={{ display: 'none' }}>
            <h2>{subject.name} - Progress Report</h2>
            <p>Student: {user?.name}</p>
            <p>Completion: {completionPercentage}%</p>
            <hr />
          </div>

          {(isEditingSyllabus ? draftSyllabus : subject.syllabus).map((topic, index) => {
            
            // Topic completion calculations (stubbed during edit mode)
            const topicTotal = topic.subtopics ? topic.subtopics.length : 0;
            const topicCompleted = isEditingSyllabus ? 0 : topic.subtopics.filter(st => getMyStatus(st._id) === 'done').length;
            const isTopicDone = !isEditingSyllabus && topicTotal > 0 && topicCompleted === topicTotal;

            return (
              <div key={isEditingSyllabus ? `draft-${index}` : topic._id} className="topic-panel">
                <div className={`topic-panel-header ${isTopicDone ? 'done' : ''}`}>
                  <div className="topic-title-group" style={{ flex: 1 }}>
                    <div className="topic-index">{index + 1}</div>
                    {isEditingSyllabus ? (
                      <input 
                        type="text" 
                        className="input-field" 
                        value={topic.title} 
                        onChange={(e) => updateDraftSyllabus(index, e.target.value)}
                        style={{ padding: '0.25rem 0.5rem', width: '100%', maxWidth: '300px' }}
                      />
                    ) : (
                      <h2 className="topic-name">{topic.title}</h2>
                    )}
                  </div>
                  
                  {isEditingSyllabus ? (
                    <button className="btn-small btn-danger" onClick={() => removeDraftTopic(index)}>Delete Topic</button>
                  ) : (
                    <div className="topic-stats">
                      {topicCompleted} / {topicTotal}
                    </div>
                  )}
                </div>
                
                <div className="subtopics-list">
                  {(topic.subtopics || []).map((subtopic, subIndex) => {
                    if (isEditingSyllabus) {
                      return (
                        <div key={`draft-sub-${subIndex}`} className="subtopic-row" style={{ padding: '0.75rem 1.5rem' }}>
                          <div style={{ display: 'flex', gap: '1rem', width: '100%', alignItems: 'center' }}>
                            <span style={{ color: 'var(--text-muted)' }}>↳</span>
                            <input 
                              type="text" 
                              className="input-field" 
                              value={subtopic.title} 
                              onChange={(e) => updateDraftSubtopic(index, subIndex, e.target.value)}
                              style={{ padding: '0.25rem 0.5rem', flex: 1 }}
                            />
                            <button className="btn-small btn-danger" onClick={() => removeDraftSubtopic(index, subIndex)}>X</button>
                          </div>
                        </div>
                      );
                    }

                    const status = getMyStatus(subtopic._id);
                    const isCreator = subject.createdBy._id === user._id;
                    const isLocked = Boolean(subtopic.locked);

                    let completions = [];
                    let completionRatio = 0;
                    if (subject.isGroup && subject.members?.length > 0) {
                      const allCompletions = progress
                        .filter(p => p.subtopicId === subtopic._id && p.status === 'done')
                        .map(p => p.userId);
                        
                      const uniqueUsers = [];
                      const seen = new Set();
                      for (const u of allCompletions) {
                        if (u && u._id && !seen.has(u._id)) {
                          seen.add(u._id);
                          uniqueUsers.push(u);
                        }
                      }
                      completions = uniqueUsers;
                      completionRatio = Math.round((completions.length / subject.members.length) * 100);
                    }
                    
                    return (
                      <div key={subtopic._id} className="subtopic-row">
                        <div className="subtopic-info">
                          <span className={`subtopic-title ${status === 'done' ? 'done' : ''}`}>
                            {subtopic.title}
                            {isLocked && (
                              <span className="locked-badge" title="Locked">
                                🔒
                              </span>
                            )}
                          </span>

                          {subject.isGroup && (
                            <div className="subtopic-meta">
                              <div className={`completion-pill ${completionRatio === 100 ? 'is-complete' : ''}`}>
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="12" height="12"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                {completionRatio}%
                              </div>
                              
                              {completions.length > 0 && (
                                <div className="avatar-stack">
                                  {completions.slice(0, 3).map(u => (
                                    <div key={u._id} className="stack-avatar" title={u.name}>
                                      <img src={u.avatar || `https://ui-avatars.com/api/?name=${u.name}`} alt={u.name} />
                                    </div>
                                  ))}
                                  {completions.length > 3 && (
                                    <div className="avatar-overflow">
                                      +{completions.length - 3}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        
                        {/* Custom Controls */}
                        <div className="status-controls">
                          <button
                            onClick={() => handleStatusChange(subtopic._id, 'not_started')}
                            className={`status-btn ${status === 'not_started' ? 'active-todo' : ''}`}
                            disabled={isLocked && !isCreator}
                          >
                            Todo
                          </button>
                          <button
                            onClick={() => handleStatusChange(subtopic._id, 'in_progress')}
                            className={`status-btn ${status === 'in_progress' ? 'active-doing' : ''}`}
                            disabled={isLocked && !isCreator}
                          >
                            Doing
                          </button>
                          <button
                            onClick={() => handleStatusChange(subtopic._id, 'done')}
                            className={`status-btn ${status === 'done' ? 'active-done' : ''}`}
                            disabled={isLocked && !isCreator}
                          >
                            {status === 'done' && (
                              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                            )}
                            Done
                          </button>

                          {subject.isGroup && isCreator && (
                            <button
                              className={`status-btn ${isLocked ? 'locked' : 'unlocked'}`}
                              onClick={() => handleToggleLock(subtopic._id, !isLocked)}
                            >
                              {isLocked ? 'Unlock' : 'Lock'}
                            </button>
                          )}
                        </div>

                        {subject.isGroup && (
                          <div className="notes-section">
                            <div className="notes-header">
                              <span>Notes</span>
                              {isLocked && (!isCreator) && (
                                <span className="note-lock-hint">(Locked - creator only)</span>
                              )}
                            </div>
                            <div className="notes-list">
                              {subtopic.notes?.length ? (
                                subtopic.notes.map((note) => (
                                  <div key={note._id} className="note-item">
                                    <div className="note-author">{note.userName}</div>
                                    <div className="note-text">{note.text}</div>
                                  </div>
                                ))
                              ) : (
                                <div className="note-empty">No notes yet</div>
                              )}
                            </div>

                            <div className="notes-input">
                              <input
                                type="text"
                                placeholder="Add a quick note..."
                                value={noteDrafts[subtopic._id] || ''}
                                onChange={(e) => setNoteDrafts(prev => ({ ...prev, [subtopic._id]: e.target.value }))}
                                disabled={isLocked && !isCreator}
                              />
                              <button
                                className="btn-small"
                                onClick={() => handleAddNote(subtopic._id)}
                                disabled={isLocked && !isCreator}
                              >
                                Add Note
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  
                  {isEditingSyllabus && (
                    <div style={{ padding: '0.75rem 1.5rem' }}>
                      <button className="btn-small" onClick={() => addDraftSubtopic(index)}>+ Add Subtopic</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isEditingSyllabus && (
            <button 
              className="btn-secondary" 
              onClick={addDraftTopic}
              style={{ width: '100%', padding: '1rem', borderStyle: 'dashed' }}
            >
              + Add New Topic
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectTracker;
