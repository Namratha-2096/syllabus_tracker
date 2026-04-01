import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './CreateSubject.css';

const CreateSubject = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [isGroup, setIsGroup] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Default structure
  const [syllabus, setSyllabus] = useState([
    {
      title: 'Topic 1',
      subtopics: [{ title: '' }]
    }
  ]);

  const addTopic = () => {
    setSyllabus([...syllabus, { title: `Topic ${syllabus.length + 1}`, subtopics: [{ title: '' }] }]);
  };

  const removeTopic = (topicIndex) => {
    const newSyllabus = [...syllabus];
    newSyllabus.splice(topicIndex, 1);
    setSyllabus(newSyllabus);
  };

  const updateTopicTitle = (topicIndex, title) => {
    const newSyllabus = [...syllabus];
    newSyllabus[topicIndex].title = title;
    setSyllabus(newSyllabus);
  };

  const addSubtopic = (topicIndex) => {
    const newSyllabus = [...syllabus];
    newSyllabus[topicIndex].subtopics.push({ title: '' });
    setSyllabus(newSyllabus);
  };

  const removeSubtopic = (topicIndex, subtopicIndex) => {
    const newSyllabus = [...syllabus];
    newSyllabus[topicIndex].subtopics.splice(subtopicIndex, 1);
    setSyllabus(newSyllabus);
  };

  const updateSubtopic = (topicIndex, subtopicIndex, value) => {
    const newSyllabus = [...syllabus];
    newSyllabus[topicIndex].subtopics[subtopicIndex].title = value;
    setSyllabus(newSyllabus);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || syllabus.length === 0) return;

    // Filter out empty topics and subtopics
    const cleanedSyllabus = syllabus.map(topic => ({
      title: topic.title,
      subtopics: topic.subtopics.filter(st => st.title.trim() !== '')
    })).filter(topic => topic.title.trim() !== '');

    if (cleanedSyllabus.length === 0) {
      alert("Please add at least one valid topic with subtopics.");
      return;
    }

    try {
      setLoading(true);
      const { data } = await axios.post('/subjects', {
        name,
        isGroup,
        syllabus: cleanedSyllabus
      });
      navigate(`/subject/${data._id}`);
    } catch (error) {
      console.error('Failed to create subject', error);
      alert('Failed to create subject. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-page">
      <div className="create-container">
        
        <div className="create-header">
          <button 
            onClick={() => navigate('/dashboard')} 
            className="btn-icon"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div>
            <h1 className="create-title">Create New Subject</h1>
            <p className="create-subtitle">Define the syllabus layout and start tracking.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          
          <div className="form-panel">
            <div className="base-info-section">
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advanced Data Structures"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>

              <label className="checkbox-group">
                <input
                  type="checkbox"
                  checked={isGroup}
                  onChange={(e) => setIsGroup(e.target.checked)}
                  className="checkbox-input"
                />
                <div className="checkbox-label">
                  Collaborative Group Subject
                  <span className="checkbox-desc">Other users can join this tracker using an invite code</span>
                </div>
              </label>
            </div>

            <div>
              <h2 className="section-title">Syllabus Structure</h2>
              
              <div className="topics-container">
                {syllabus.map((topic, tIndex) => (
                  <div key={tIndex} className="topic-card">
                    <div className="topic-header">
                      <div className="topic-number">{tIndex + 1}</div>
                      <input
                        type="text"
                        placeholder="Topic Title (e.g. Trees)"
                        value={topic.title}
                        onChange={(e) => updateTopicTitle(tIndex, e.target.value)}
                        className="topic-input"
                      />
                      {syllabus.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => removeTopic(tIndex)}
                          className="btn-remove-topic"
                        >
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </div>
                    
                    <div className="subtopics-container">
                      {topic.subtopics.map((subtopic, sIndex) => (
                        <div key={sIndex} className="subtopic-item">
                          <div className="subtopic-dot"></div>
                          <input
                            type="text"
                            placeholder={`Subtopic ${sIndex + 1}`}
                            value={subtopic.title}
                            onChange={(e) => updateSubtopic(tIndex, sIndex, e.target.value)}
                            className="subtopic-input"
                          />
                          {topic.subtopics.length > 1 && (
                            <button 
                              type="button" 
                              onClick={() => removeSubtopic(tIndex, sIndex)}
                              className="btn-remove-subtopic"
                            >
                              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          )}
                        </div>
                      ))}
                      
                      <button 
                        type="button" 
                        onClick={() => addSubtopic(tIndex)}
                        className="btn-add-subtopic"
                      >
                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                        Add Subtopic
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                type="button" 
                onClick={addTopic}
                className="btn-add-topic"
              >
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                Add Another Topic
              </button>
            </div>
            
            <div className="form-actions">
              <button 
                type="button" 
                onClick={() => navigate('/dashboard')}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Creating...' : 'Create Tracker'}
              </button>
            </div>

          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSubject;
