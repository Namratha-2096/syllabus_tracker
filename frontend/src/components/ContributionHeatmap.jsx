import React from 'react';
import './ContributionHeatmap.css';

const ContributionHeatmap = ({ subject, progress }) => {
  if (!subject || !subject.isGroup || !subject.members) return null;

  // Calculate stats per member per topic
  // Rows: Topics, Columns: Members
  const members = subject.members;
  const topics = subject.syllabus;

  if (topics.length === 0 || members.length === 0) return null;

  const getIntensityClass = (completed, total) => {
    if (total === 0) return 'heat-0';
    const percent = completed / total;
    if (percent === 0) return 'heat-0';
    if (percent <= 0.33) return 'heat-1';
    if (percent <= 0.66) return 'heat-2';
    if (percent < 1) return 'heat-3';
    return 'heat-4'; // 100%
  };

  return (
    <div className="heatmap-container">
      <h3 className="heatmap-title">Contribution Heatmap</h3>
      <div className="heatmap-table-wrapper">
        <table className="heatmap-table">
          <thead>
            <tr>
              <th className="heatmap-row-header">Topics</th>
              {members.map(member => (
                <th key={member._id} className="heatmap-col-header">
                  <div className="heatmap-member">
                    <img src={member.avatar || `https://ui-avatars.com/api/?name=${member.name}`} alt={member.name} />
                    <span className="heatmap-member-name" title={member.name}>
                      {member.name.split(' ')[0]}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topics.map((topic, tIndex) => {
              const totalSubtopics = topic.subtopics ? topic.subtopics.length : 0;
              
              return (
                <tr key={topic._id || tIndex}>
                  <td className="heatmap-row-title" title={topic.title}>
                    <div className="heatmap-topic-name">
                      <span className="topic-num">{tIndex + 1}.</span> {topic.title}
                    </div>
                  </td>
                  
                  {members.map(member => {
                    // How many subtopics in THIS topic did THIS member complete?
                    const completed = topic.subtopics?.filter(sub => {
                      return progress.some(p => 
                        p.subtopicId === sub._id && 
                        p.userId?._id === member._id && 
                        p.status === 'done'
                      );
                    }).length || 0;

                    const intensity = getIntensityClass(completed, totalSubtopics);
                    
                    return (
                      <td key={`${topic._id}-${member._id}`} className="heatmap-cell">
                        <div 
                          className={`heat-square ${intensity}`}
                          title={`${member.name} completed ${completed}/${totalSubtopics} in ${topic.title}`}
                        >
                          {totalSubtopics > 0 && <span className="heat-label">{completed}/{totalSubtopics}</span>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="heatmap-legend">
        <span>0%</span>
        <div className="heat-square heat-0"></div>
        <div className="heat-square heat-1"></div>
        <div className="heat-square heat-2"></div>
        <div className="heat-square heat-3"></div>
        <div className="heat-square heat-4"></div>
        <span>100%</span>
      </div>
    </div>
  );
};

export default ContributionHeatmap;
