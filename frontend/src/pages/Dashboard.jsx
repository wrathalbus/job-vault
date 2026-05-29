import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Briefcase, 
  Calendar, 
  Download, 
  Eye, 
  FileText, 
  Trash2, 
  Search, 
  Plus, 
  TrendingUp, 
  CheckCircle, 
  XCircle, 
  Clock 
} from 'lucide-react';

import config from '../../config.js';

const API_BASE = config.API_BASE;

export default function Dashboard({ onNavigate, onViewDetails }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/applications`);
      setApplications(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch job applications. Make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.put(`${API_BASE}/api/applications/${id}/status`, { status: newStatus });
      setApplications(prev => 
        prev.map(app => app.id === id ? { ...app, status: newStatus } : app)
      );
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this job application? This will permanently delete the database record and generated PDF files.')) {
      return;
    }
    try {
      await axios.delete(`${API_BASE}/api/applications/${id}`);
      setApplications(prev => prev.filter(app => app.id !== id));
    } catch (err) {
      console.error(err);
      alert('Failed to delete application');
    }
  };

  // Filter application list
  const filteredApps = applications.filter(app => {
    const matchesSearch = app.company_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.job_title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate metrics
  const totalApps = applications.length;
  const interviewingApps = applications.filter(a => a.status === 'Interviewing').length;
  const offeredApps = applications.filter(a => a.status === 'Offered').length;
  const rejectedApps = applications.filter(a => a.status === 'Rejected').length;
  const appliedApps = applications.filter(a => a.status === 'Applied').length;
  
  const interviewRate = totalApps > 0 ? ((interviewingApps / totalApps) * 100).toFixed(0) : 0;
  const offerRate = totalApps > 0 ? ((offeredApps / totalApps) * 100).toFixed(0) : 0;

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-gradient">Application Dashboard</h2>
          <p className="text-gray-400 mt-1">Keep track of your tailored resumes and job application stages.</p>
        </div>
        <button
          onClick={() => onNavigate('tailor')}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-semibold shadow-lg shadow-blue-500/25 transition-all hover:-translate-y-0.5 cursor-pointer text-white"
        >
          <Plus size={18} />
          Tailor New Resume
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-8 p-4 rounded-xl border border-red-500/30 bg-red-950/20 text-red-400 flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl"></div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm font-medium">Total Applied</span>
            <span className="p-2 rounded-lg bg-blue-500/10 text-blue-400"><Briefcase size={16} /></span>
          </div>
          <span className="text-3xl font-bold">{totalApps}</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl"></div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm font-medium">Interviewing</span>
            <span className="p-2 rounded-lg bg-yellow-500/10 text-yellow-400"><Clock size={16} /></span>
          </div>
          <span className="text-3xl font-bold">{interviewingApps}</span>
          <span className="text-xs text-yellow-500 ml-2">({interviewRate}% Rate)</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-full blur-xl"></div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm font-medium">Offers Received</span>
            <span className="p-2 rounded-lg bg-green-500/10 text-green-400"><CheckCircle size={16} /></span>
          </div>
          <span className="text-3xl font-bold text-green-400">{offeredApps}</span>
          <span className="text-xs text-green-500 ml-2">({offerRate}% Rate)</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl"></div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm font-medium">Rejections</span>
            <span className="p-2 rounded-lg bg-red-500/10 text-red-400"><XCircle size={16} /></span>
          </div>
          <span className="text-3xl font-bold text-red-400">{rejectedApps}</span>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="glass-panel p-4 rounded-2xl mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search company or job title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-900/60 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {['All', 'Applied', 'Interviewing', 'Offered', 'Rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-slate-900/60 text-gray-400 border border-slate-700/60 hover:text-gray-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-gray-400">
            <div className="inline-block w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p>Loading applications...</p>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="py-20 text-center text-gray-400">
            <Briefcase className="mx-auto text-gray-600 mb-4" size={48} />
            <h3 className="text-xl font-semibold mb-1">No Applications Found</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              {applications.length === 0 
                ? "Get started by tailoring your first resume to a job description!" 
                : "No applications match your filter settings."}
            </p>
            {applications.length === 0 && (
              <button
                onClick={() => onNavigate('tailor')}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
              >
                Tailor a Resume
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700/50 bg-slate-900/40 text-gray-300 text-sm font-semibold">
                  <th className="px-6 py-4">Company & Role</th>
                  <th className="px-6 py-4">Date Applied</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Resumes</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {filteredApps.map((app) => {
                  const dateStr = new Date(app.date_applied).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  });

                  return (
                    <tr key={app.id} className="hover:bg-slate-900/20 transition-colors">
                      {/* Company & Role */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white">{app.company_name}</div>
                        <div className="text-sm text-gray-400">{app.job_title}</div>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-gray-300 text-sm">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} className="text-gray-500" />
                          {dateStr}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold focus:outline-none border border-transparent cursor-pointer ${
                            app.status === 'Applied' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                            app.status === 'Interviewing' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                            app.status === 'Offered' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                            'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}
                        >
                          <option value="Applied" className="bg-slate-900">Applied</option>
                          <option value="Interviewing" className="bg-slate-900">Interviewing</option>
                          <option value="Offered" className="bg-slate-900">Offered</option>
                          <option value="Rejected" className="bg-slate-900">Rejected</option>
                        </select>
                      </td>

                      {/* Resumes */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center items-center gap-3">
                          <a
                            href={`${API_BASE}/api/applications/${app.id}/download-tailored`}
                            target="_blank"
                            rel="noreferrer"
                            title="Download Tailored Resume"
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 hover:text-blue-300 text-xs font-medium transition-colors"
                          >
                            <Download size={12} />
                            Tailored PDF
                          </a>
                          <a
                            href={`${API_BASE}/api/applications/${app.id}/download-base`}
                            target="_blank"
                            rel="noreferrer"
                            title="Download Original Resume"
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-gray-300 text-xs font-medium transition-colors"
                          >
                            <FileText size={12} />
                            Original PDF
                          </a>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => onViewDetails(app.id)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 hover:text-white transition-colors cursor-pointer"
                            title="View Application Details"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(app.id)}
                            className="p-2 rounded-lg bg-red-950/20 hover:bg-red-900/30 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
