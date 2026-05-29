import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ArrowLeft, 
  Download, 
  Calendar, 
  Briefcase, 
  FileText,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';

import config from  '../../config.js';

const API_BASE = config.API_BASE;

export default function ApplicationDetails({ appId, onNavigate }) {
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('Applied');

  useEffect(() => {
    fetchApplicationDetails();
  }, [appId]);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/applications/${appId}`);
      setApp(res.data);
      setStatus(res.data.status);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to load application details.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await axios.put(`${API_BASE}/api/applications/${appId}/status`, { status: newStatus });
      setStatus(newStatus);
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 text-gray-400">
        <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p>Loading application details...</p>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-8 text-center">
        <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/20 text-red-400">
          <p>{error || 'Application not found.'}</p>
          <button 
            onClick={() => onNavigate('dashboard')}
            className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-gray-200 rounded-lg text-sm transition-colors cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const dateStr = new Date(app.date_applied).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Parse resume data
  let resumeData = {};
  try {
    resumeData = JSON.parse(app.tailored_resume_json);
  } catch (e) {
    console.error('Failed to parse resume JSON', e);
  }

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8">
      {/* Detail Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => onNavigate('dashboard')}
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-extrabold text-white">{app.company_name}</h2>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
              status === 'Applied' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
              status === 'Interviewing' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
              status === 'Offered' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
              'bg-red-500/10 text-red-400 border-red-500/20'
            }`}>
              {status}
            </span>
          </div>
          <p className="text-gray-400 mt-1">{app.job_title}</p>
        </div>

        {/* Action Downloads */}
        <div className="flex items-center gap-3">
          <a
            href={`${API_BASE}/api/applications/${app.id}/download-tailored`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 font-bold text-white shadow-lg shadow-blue-500/20 hover:-translate-y-0.5 transition-all text-sm"
          >
            <Download size={16} />
            Download Tailored PDF
          </a>
          <a
            href={`${API_BASE}/api/applications/${app.id}/download-base`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-gray-300 transition-colors text-sm"
          >
            <FileText size={16} />
            Original PDF
          </a>
        </div>
      </div>

      {/* Main Grid: Details Panel vs. Resume Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Metadata & JD */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Metadata Info Panel */}
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4 border-b border-slate-700/50 pb-2">Application Info</h3>
            
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Calendar size={16} className="text-gray-500" />
                <span className="text-gray-400 w-24">Date Applied:</span>
                <span className="font-medium text-white">{dateStr}</span>
              </div>

              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Briefcase size={16} className="text-gray-500" />
                <span className="text-gray-400 w-24">Role:</span>
                <span className="font-medium text-white">{app.job_title}</span>
              </div>

              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Clock size={16} className="text-gray-500" />
                <span className="text-gray-400 w-24">Set Stage:</span>
                <select
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="px-3 py-1 bg-slate-900 border border-slate-700/60 rounded-lg text-sm text-gray-200 focus:outline-none cursor-pointer"
                >
                  <option value="Applied">Applied</option>
                  <option value="Interviewing">Interviewing</option>
                  <option value="Offered">Offered</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          {/* Job Description Panel */}
          <div className="glass-panel p-6 rounded-2xl flex-1 flex flex-col">
            <h3 className="text-lg font-bold text-white mb-3">Target Job Description</h3>
            <div className="flex-1 bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 overflow-y-auto max-h-[450px] font-mono text-xs leading-relaxed text-gray-300 whitespace-pre-wrap select-text">
              {app.job_description}
            </div>
          </div>
        </div>

        {/* Right Column: Tailored Resume Sheet Preview */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Tailored Resume Applied With</span>
          </div>

          <div className="bg-white text-slate-800 p-10 rounded-xl shadow-2xl border border-slate-200 overflow-y-auto max-h-[85vh] text-[10px] leading-relaxed select-text font-serif">
            {/* Header */}
            <div className="text-center border-b border-blue-800 pb-3 mb-4">
              <h1 className="text-xl font-bold font-sans text-blue-900 uppercase tracking-wide leading-none">{resumeData.name || 'Candidate Name'}</h1>
              <div className="text-slate-500 text-[8px] mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 font-sans">
                {resumeData.contact?.email && <span>{resumeData.contact.email}</span>}
                {resumeData.contact?.phone && <span>• {resumeData.contact.phone}</span>}
                {resumeData.contact?.location && <span>• {resumeData.contact.location}</span>}
                {resumeData.contact?.linkedin && <span>• {resumeData.contact.linkedin}</span>}
                {resumeData.contact?.github && <span>• {resumeData.contact.github}</span>}
              </div>
            </div>

            {/* Summary */}
            {resumeData.summary && (
              <div className="mb-4">
                <h2 className="text-[10px] font-bold font-sans text-blue-900 border-b border-slate-300 uppercase tracking-wide pb-0.5 mb-1.5">Professional Summary</h2>
                <p className="text-slate-700 text-justify">{resumeData.summary}</p>
              </div>
            )}

            {/* Experience */}
            {resumeData.experience && resumeData.experience.length > 0 && (
              <div className="mb-4">
                <h2 className="text-[10px] font-bold font-sans text-blue-900 border-b border-slate-300 uppercase tracking-wide pb-0.5 mb-1.5">Work Experience</h2>
                <div className="flex flex-col gap-3">
                  {resumeData.experience.map((exp, expIdx) => (
                    <div key={expIdx}>
                      <div className="flex justify-between items-baseline font-sans text-[9px]">
                        <span className="font-bold text-slate-800">{exp.position}</span>
                        <span className="text-slate-500 font-medium">{exp.start_date} – {exp.end_date}</span>
                      </div>
                      <div className="italic text-slate-600 font-sans text-[8.5px] mb-1">{exp.company}</div>
                      <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                        {exp.description?.map((bullet, bulletIdx) => (
                          <li key={bulletIdx} className="text-justify">{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects */}
            {resumeData.projects && resumeData.projects.length > 0 && (
              <div className="mb-4">
                <h2 className="text-[10px] font-bold font-sans text-blue-900 border-b border-slate-300 uppercase tracking-wide pb-0.5 mb-1.5">Projects</h2>
                <div className="flex flex-col gap-3">
                  {resumeData.projects.map((proj, projIdx) => (
                    <div key={projIdx}>
                      <div className="flex justify-between items-baseline font-sans text-[9px]">
                        <span className="font-bold text-slate-800">{proj.name}</span>
                        {proj.technologies && (
                          <span className="text-slate-500 font-medium italic text-[8.5px]">Technologies: {proj.technologies.join(', ')}</span>
                        )}
                      </div>
                      <p className="text-slate-700 mt-0.5 text-justify">{proj.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            {resumeData.skills && (
              <div className="mb-4">
                <h2 className="text-[10px] font-bold font-sans text-blue-900 border-b border-slate-300 uppercase tracking-wide pb-0.5 mb-1.5">Skills</h2>
                <div className="grid grid-cols-12 gap-y-1 font-sans text-[8.5px]">
                  {resumeData.skills.languages?.length > 0 && (
                    <>
                      <div className="col-span-3 font-bold text-slate-800">Languages:</div>
                      <div className="col-span-9 text-slate-700">{resumeData.skills.languages.join(', ')}</div>
                    </>
                  )}
                  {resumeData.skills.frameworks_tools?.length > 0 && (
                    <>
                      <div className="col-span-3 font-bold text-slate-800">Frameworks & Tools:</div>
                      <div className="col-span-9 text-slate-700">{resumeData.skills.frameworks_tools.join(', ')}</div>
                    </>
                  )}
                  {resumeData.skills.other?.length > 0 && (
                    <>
                      <div className="col-span-3 font-bold text-slate-800">Other Skills:</div>
                      <div className="col-span-9 text-slate-700">{resumeData.skills.other.join(', ')}</div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Education */}
            {resumeData.education && resumeData.education.length > 0 && (
              <div>
                <h2 className="text-[10px] font-bold font-sans text-blue-900 border-b border-slate-300 uppercase tracking-wide pb-0.5 mb-1.5">Education</h2>
                <div className="flex flex-col gap-2">
                  {resumeData.education.map((edu, eduIdx) => (
                    <div key={eduIdx} className="flex justify-between items-baseline font-sans text-[9px]">
                      <div>
                        <span className="font-bold text-slate-800">{edu.degree}{edu.field_of_study ? ` in ${edu.field_of_study}` : ''}</span>
                        <div className="italic text-slate-600 text-[8.5px] mt-0.5">{edu.institution}</div>
                      </div>
                      <span className="text-slate-500 font-medium">{edu.graduation_date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
