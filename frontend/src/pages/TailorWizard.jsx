import React, { useCallback, useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { 
  ArrowLeft, 
  Upload, 
  Sparkles, 
  Save, 
  FileText, 
  Plus, 
  Minus, 
  Check, 
  AlertCircle,
  Maximize2
} from 'lucide-react';

import config from '../../config.js';

const API_BASE = config.API_BASE;

export default function TailorWizard({ onNavigate }) {
  // Wizard steps: 'input' -> 'loading' -> 'edit_preview'
  const [step, setStep] = useState('input');
  
  // Step 1 Form State
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [baseResumeFile, setBaseResumeFile] = useState(null);
  const [provider, setProvider] = useState('gemini');
  const [ollamaModel, setOllamaModel] = useState('');
  const [ollamaModels, setOllamaModels] = useState([]);
  const [ollamaModelsLoading, setOllamaModelsLoading] = useState(false);
  const [ollamaModelsError, setOllamaModelsError] = useState('');
  
  // API Responses
  const [baseResumePath, setBaseResumePath] = useState('');
  const [tailoredResume, setTailoredResume] = useState(null); // Will hold the resume schema object
  
  // Loading details
  const [loadingMsg, setLoadingMsg] = useState('Analyzing uploaded PDF...');
  
  // Error state
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  const loadOllamaModels = useCallback(async () => {
    setOllamaModelsLoading(true);
    setOllamaModelsError('');
    try {
      const res = await axios.get(`${API_BASE}/api/ollama-models`);
      const models = Array.isArray(res.data) ? res.data.filter(Boolean) : [];
      setOllamaModels(models);
      setOllamaModel((current) => current && models.includes(current) ? current : models[0] || '');
      if (models.length === 0) {
        setOllamaModelsError('No Ollama models found. Pull a model locally, then refresh this list.');
      }
    } catch (err) {
      console.error(err);
      setOllamaModels([]);
      setOllamaModel('');
      setOllamaModelsError(err.response?.data?.detail || 'Unable to fetch Ollama models.');
    } finally {
      setOllamaModelsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (provider === 'ollama') {
      loadOllamaModels();
    }
  }, [provider, loadOllamaModels]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setBaseResumeFile(e.target.files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setBaseResumeFile(e.dataTransfer.files[0]);
    }
  };

  // Run the tailoring process
  const handleTailorSubmit = async (e) => {
    e.preventDefault();
    if (!baseResumeFile) {
      setError('Please upload a base resume in PDF format.');
      return;
    }
    if (!companyName || !jobTitle || !jobDescription) {
      setError('Please fill in all company, job title, and description fields.');
      return;
    }
    if (provider === 'ollama' && !ollamaModel) {
      setError(ollamaModelsError || 'Please select an Ollama model before generating.');
      return;
    }

    setError(null);
    setStep('loading');
    
    // Animate loading messages
    const isOllama = provider === 'ollama';
    const msgs = [
      'Extracting text from base resume...',
      'Analyzing requirements in job description...',
      'Identifying skill and experience overlap...',
      isOllama 
        ? `Calling local Ollama (${ollamaModel}) to rewrite summary & bullet points...`
        : 'Calling Gemini API to rewrite summary & bullet points...',
      'Structuring tailored content into JSON format...',
      'Refining accomplishments using STAR method...'
    ];
    let msgIdx = 0;
    const interval = setInterval(() => {
      if (msgIdx < msgs.length - 1) {
        msgIdx++;
        setLoadingMsg(msgs[msgIdx]);
      }
    }, 2500);

    const formData = new FormData();
    formData.append('file', baseResumeFile);
    formData.append('company_name', companyName);
    formData.append('job_title', jobTitle);
    formData.append('job_description', jobDescription);
    formData.append('provider', provider);
    formData.append('ollama_model', ollamaModel);

    try {
      const res = await axios.post(`${API_BASE}/api/tailor`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      clearInterval(interval);
      setBaseResumePath(res.data.base_resume_path);
      setTailoredResume(res.data.tailored_resume);
      setStep('edit_preview');
    } catch (err) {
      clearInterval(interval);
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to tailor resume. Check console logs or server.');
      setStep('input');
    }
  };

  // Save tailored resume edits and create application entry
  const handleFinalSave = async () => {
    try {
      const formData = new FormData();
      formData.append('company_name', companyName);
      formData.append('job_title', jobTitle);
      formData.append('job_description', jobDescription);
      formData.append('base_resume_path', baseResumePath);
      formData.append('tailored_resume_json', JSON.stringify(tailoredResume));
      formData.append('status_str', 'Applied');

      await axios.post(`${API_BASE}/api/applications`, formData);
      onNavigate('dashboard');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to save application');
    }
  };

  // Field update helpers for nested resume schema
  const updateResumeField = (path, value) => {
    setTailoredResume(prev => {
      const updated = { ...prev };
      let current = updated;
      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return updated;
    });
  };

  const handleListFieldChange = (section, index, field, value) => {
    setTailoredResume(prev => {
      const updated = { ...prev };
      updated[section][index][field] = value;
      return updated;
    });
  };

  const handleBulletChange = (expIdx, bulletIdx, value) => {
    setTailoredResume(prev => {
      const updated = { ...prev };
      updated.experience[expIdx].description[bulletIdx] = value;
      return updated;
    });
  };

  const addBullet = (expIdx) => {
    setTailoredResume(prev => {
      const updated = { ...prev };
      updated.experience[expIdx].description.push('New achievement bullet point...');
      return updated;
    });
  };

  const removeBullet = (expIdx, bulletIdx) => {
    setTailoredResume(prev => {
      const updated = { ...prev };
      updated.experience[expIdx].description.splice(bulletIdx, 1);
      return updated;
    });
  };

  const handleSkillsChange = (category, value) => {
    // splits comma separated skills
    const skillList = value.split(',').map(s => s.trim()).filter(s => s);
    setTailoredResume(prev => ({
      ...prev,
      skills: {
        ...prev.skills,
        [category]: skillList
      }
    }));
  };

  // Accordion active sections state
  const [activeAccordion, setActiveAccordion] = useState('summary');

  const getNameParts = (name = '') => {
    const parts = name.trim().split(/\s+/);
    if (parts.length <= 1) {
      return { first: name, rest: '' };
    }
    return { first: parts[0], rest: parts.slice(1).join(' ') };
  };

  const SectionHeader = ({ title }) => (
    <div className="flex items-center gap-3 mt-5 mb-2">
      <div className="w-20 h-1.5 bg-black shrink-0"></div>
      <h2 className="text-[16px] font-normal text-black leading-none">{title}</h2>
    </div>
  );

  const BulletList = ({ bullets = [] }) => (
    <div className="space-y-0.5">
      {bullets.map((bullet, idx) => (
        <div key={idx} className="grid grid-cols-[12px_1fr] gap-1 text-[11px] leading-snug text-black">
          <span className="text-[#2e7acb] leading-snug">&#9702;</span>
          <span>{bullet}</span>
        </div>
      ))}
    </div>
  );

  const previewName = getNameParts(tailoredResume?.name || '');
  const previewSkillRows = tailoredResume?.skills ? [
    ['Languages', tailoredResume.skills.languages],
    ['GenAI & LLMs', tailoredResume.skills.genai_llms],
    ['Frameworks', tailoredResume.skills.frameworks_tools],
    ['MLOps & Cloud', tailoredResume.skills.mlops_cloud],
    ['Databases', tailoredResume.skills.databases],
    ['Other', tailoredResume.skills.other],
  ].filter(([, items]) => items?.length > 0) : [];

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8">
      {/* Wizard Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => onNavigate('dashboard')}
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-3xl font-extrabold text-gradient">Tailor Resume</h2>
          <p className="text-gray-400 mt-1">Submit job specs and align your profile using AI intelligence.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-950/20 text-red-400 flex items-center gap-3">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: INPUT FORM */}
      {step === 'input' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Metadata & PDF Upload */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <FileText size={18} className="text-blue-400" />
                Job Metadata
              </h3>
              
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Google, Stripe"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Job Title</label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* AI Model Settings Card */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-blue-400" />
                AI Model Settings
              </h3>
              
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Model Provider</label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
                  >
                    <option value="gemini" className="bg-slate-950">Google Gemini</option>
                    <option value="ollama" className="bg-slate-950">Local Ollama</option>
                  </select>
                </div>

                {provider === 'ollama' && (
                  <div>
                    <div className="flex items-center justify-between mb-2 gap-3">
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider">Ollama Model</label>
                      <button
                        type="button"
                        onClick={loadOllamaModels}
                        disabled={ollamaModelsLoading}
                        className="text-xs text-blue-300 hover:text-blue-200 disabled:text-gray-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        {ollamaModelsLoading ? 'Loading...' : 'Refresh'}
                      </button>
                    </div>
                    <select
                      required
                      value={ollamaModel}
                      onChange={(e) => setOllamaModel(e.target.value)}
                      disabled={ollamaModelsLoading || ollamaModels.length === 0}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:text-gray-500"
                    >
                      {ollamaModels.length === 0 ? (
                        <option value="" className="bg-slate-950">
                          {ollamaModelsLoading ? 'Loading models...' : 'No models available'}
                        </option>
                      ) : (
                        ollamaModels.map((model) => (
                          <option key={model} value={model} className="bg-slate-950">
                            {model}
                          </option>
                        ))
                      )}
                    </select>
                    {ollamaModelsError && (
                      <p className="text-xs text-red-400 mt-2">{ollamaModelsError}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Drag & Drop File Upload */}
            <div className="glass-panel p-6 rounded-2xl flex-1 flex flex-col">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Upload size={18} className="text-blue-400" />
                Base Resume (PDF)
              </h3>
              
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current.click()}
                className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all ${
                  baseResumeFile 
                    ? 'border-blue-500/50 bg-blue-500/5 text-blue-300' 
                    : 'border-slate-700/60 bg-slate-900/40 text-gray-400 hover:border-slate-600 hover:bg-slate-900/60'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf"
                  className="hidden"
                />
                
                <FileText size={40} className={`mb-3 ${baseResumeFile ? 'text-blue-400' : 'text-gray-500'}`} />
                {baseResumeFile ? (
                  <div>
                    <p className="font-semibold text-white truncate max-w-[200px] mx-auto">{baseResumeFile.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{(baseResumeFile.size / 1024).toFixed(0)} KB • Click to swap</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-semibold text-gray-300">Drag & drop your resume PDF</p>
                    <p className="text-xs text-gray-500 mt-1">or click to browse files</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Job Description Textarea */}
          <div className="lg:col-span-2 flex flex-col">
            <div className="glass-panel p-6 rounded-2xl flex-1 flex flex-col">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-blue-400" />
                Target Job Description
              </h3>
              <textarea
                required
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the target job description text here (requirements, stack, responsibility details)..."
                className="w-full flex-1 min-h-[300px] px-4 py-3 bg-slate-900 border border-slate-700/60 rounded-xl text-gray-200 focus:outline-none focus:border-blue-500 transition-colors font-mono text-sm leading-relaxed"
              ></textarea>
              <button
                onClick={handleTailorSubmit}
                className="mt-6 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-bold text-white shadow-lg shadow-blue-500/20 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <Sparkles size={18} />
                Generate AI Tailored Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: LOADING SCREEN */}
      {step === 'loading' && (
        <div className="glass-panel p-12 rounded-3xl text-center max-w-xl mx-auto my-12">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-blue-500/10"></div>
            <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles size={24} className="text-blue-400 animate-pulse" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Tailoring Profile</h3>
          <p className="text-gray-400 animate-pulse text-sm font-medium">{loadingMsg}</p>
          <div className="w-full bg-slate-800 rounded-full h-1.5 mt-8 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full w-2/3 rounded-full animate-[progress_15s_ease-out_infinite]"></div>
          </div>
        </div>
      )}

      {/* STEP 3: EDIT & LIVE PREVIEW SPLIT SCREEN */}
      {step === 'edit_preview' && tailoredResume && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Form Editor (Accordion-based) */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="glass-panel p-5 rounded-2xl">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-700/50">
                <h3 className="font-bold text-white text-lg flex items-center gap-2">
                  <Sparkles size={16} className="text-blue-400" />
                  Edit Tailored Fields
                </h3>
                <span className="text-xs text-gray-400">Make final adjustments below</span>
              </div>

              {/* Accordion List */}
              <div className="flex flex-col gap-3">
                {/* 1. Contact / Header */}
                <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setActiveAccordion(activeAccordion === 'contact' ? '' : 'contact')}
                    className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>Contact Info</span>
                    <span className="text-xs text-gray-500">{activeAccordion === 'contact' ? 'Collapse' : 'Expand'}</span>
                  </button>
                  {activeAccordion === 'contact' && (
                    <div className="p-4 bg-slate-950/40 border-t border-slate-800 flex flex-col gap-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-400">Full Name</label>
                          <input
                            type="text"
                            value={tailoredResume.name}
                            onChange={(e) => updateResumeField(['name'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400">Location</label>
                          <input
                            type="text"
                            value={tailoredResume.contact.location}
                            onChange={(e) => updateResumeField(['contact', 'location'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-400">Email</label>
                          <input
                            type="email"
                            value={tailoredResume.contact.email}
                            onChange={(e) => updateResumeField(['contact', 'email'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400">Phone</label>
                          <input
                            type="text"
                            value={tailoredResume.contact.phone}
                            onChange={(e) => updateResumeField(['contact', 'phone'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-400">LinkedIn</label>
                          <input
                            type="text"
                            value={tailoredResume.contact.linkedin}
                            onChange={(e) => updateResumeField(['contact', 'linkedin'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400">GitHub</label>
                          <input
                            type="text"
                            value={tailoredResume.contact.github}
                            onChange={(e) => updateResumeField(['contact', 'github'], e.target.value)}
                            className="w-full mt-1 px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Professional Summary */}
                <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setActiveAccordion(activeAccordion === 'summary' ? '' : 'summary')}
                    className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>Professional Summary</span>
                    <span className="text-xs text-gray-500">{activeAccordion === 'summary' ? 'Collapse' : 'Expand'}</span>
                  </button>
                  {activeAccordion === 'summary' && (
                    <div className="p-4 bg-slate-950/40 border-t border-slate-800">
                      <textarea
                        value={tailoredResume.summary}
                        onChange={(e) => updateResumeField(['summary'], e.target.value)}
                        className="w-full h-32 px-3 py-2 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none leading-relaxed"
                      />
                    </div>
                  )}
                </div>

                {/* 3. Work Experience */}
                <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setActiveAccordion(activeAccordion === 'experience' ? '' : 'experience')}
                    className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>Work Experience ({tailoredResume.experience?.length || 0})</span>
                    <span className="text-xs text-gray-500">{activeAccordion === 'experience' ? 'Collapse' : 'Expand'}</span>
                  </button>
                  {activeAccordion === 'experience' && (
                    <div className="p-4 bg-slate-950/40 border-t border-slate-800 flex flex-col gap-5">
                      {tailoredResume.experience?.map((exp, expIdx) => (
                        <div key={expIdx} className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl flex flex-col gap-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-400">Position</label>
                              <input
                                type="text"
                                value={exp.position}
                                onChange={(e) => handleListFieldChange('experience', expIdx, 'position', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">Company</label>
                              <input
                                type="text"
                                value={exp.company}
                                onChange={(e) => handleListFieldChange('experience', expIdx, 'company', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-400">Start Date</label>
                              <input
                                type="text"
                                value={exp.start_date}
                                onChange={(e) => handleListFieldChange('experience', expIdx, 'start_date', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">End Date</label>
                              <input
                                type="text"
                                value={exp.end_date}
                                onChange={(e) => handleListFieldChange('experience', expIdx, 'end_date', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-xs font-semibold text-gray-400">Tailored Accomplishments</label>
                              <button
                                onClick={() => addBullet(expIdx)}
                                className="flex items-center gap-1 text-[10px] text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                              >
                                <Plus size={10} /> Add Bullet
                              </button>
                            </div>
                            <div className="flex flex-col gap-2">
                              {exp.description?.map((bullet, bulletIdx) => (
                                <div key={bulletIdx} className="flex gap-2 items-start">
                                  <textarea
                                    value={bullet}
                                    onChange={(e) => handleBulletChange(expIdx, bulletIdx, e.target.value)}
                                    className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-gray-300 text-xs focus:outline-none leading-relaxed"
                                    rows={2}
                                  />
                                  <button
                                    onClick={() => removeBullet(expIdx, bulletIdx)}
                                    className="mt-1 p-1 bg-red-950/20 hover:bg-red-900/30 text-red-400 rounded-md transition-colors cursor-pointer"
                                  >
                                    <Minus size={12} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Skills */}
                <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setActiveAccordion(activeAccordion === 'skills' ? '' : 'skills')}
                    className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>Skills</span>
                    <span className="text-xs text-gray-500">{activeAccordion === 'skills' ? 'Collapse' : 'Expand'}</span>
                  </button>
                  {activeAccordion === 'skills' && (
                    <div className="p-4 bg-slate-950/40 border-t border-slate-800 flex flex-col gap-3">
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">Languages (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.languages?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('languages', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">Frameworks & Tools (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.frameworks_tools?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('frameworks_tools', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">GenAI & LLMs (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.genai_llms?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('genai_llms', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">MLOps & Cloud (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.mlops_cloud?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('mlops_cloud', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">Databases (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.databases?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('databases', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 block mb-1">Other Skills (comma separated)</label>
                        <input
                          type="text"
                          value={tailoredResume.skills.other?.join(', ') || ''}
                          onChange={(e) => handleSkillsChange('other', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-lg text-gray-200 text-sm focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. Projects */}
                {tailoredResume.projects && (
                  <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setActiveAccordion(activeAccordion === 'projects' ? '' : 'projects')}
                      className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                    >
                      <span>Projects ({tailoredResume.projects.length})</span>
                      <span className="text-xs text-gray-500">{activeAccordion === 'projects' ? 'Collapse' : 'Expand'}</span>
                    </button>
                    {activeAccordion === 'projects' && (
                      <div className="p-4 bg-slate-950/40 border-t border-slate-800 flex flex-col gap-4">
                        {tailoredResume.projects.map((proj, projIdx) => (
                          <div key={projIdx} className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl flex flex-col gap-2">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs text-gray-400">Project Name</label>
                                <input
                                  type="text"
                                  value={proj.name}
                                  onChange={(e) => handleListFieldChange('projects', projIdx, 'name', e.target.value)}
                                  className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="text-xs text-gray-400">Link</label>
                                <input
                                  type="text"
                                  value={proj.link || ''}
                                  onChange={(e) => handleListFieldChange('projects', projIdx, 'link', e.target.value)}
                                  className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">Technologies (comma separated)</label>
                              <input
                                type="text"
                                value={proj.technologies?.join(', ') || ''}
                                onChange={(e) => {
                                  const list = e.target.value.split(',').map(s => s.trim()).filter(s => s);
                                  handleListFieldChange('projects', projIdx, 'technologies', list);
                                }}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">Description</label>
                              <textarea
                                value={proj.description}
                                onChange={(e) => handleListFieldChange('projects', projIdx, 'description', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-gray-300 text-xs focus:outline-none"
                                rows={2}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 6. Education */}
                <div className="border border-slate-700/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setActiveAccordion(activeAccordion === 'education' ? '' : 'education')}
                    className="w-full px-4 py-3 bg-slate-900/60 hover:bg-slate-900 text-left font-semibold text-gray-200 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span>Education ({tailoredResume.education?.length || 0})</span>
                    <span className="text-xs text-gray-500">{activeAccordion === 'education' ? 'Collapse' : 'Expand'}</span>
                  </button>
                  {activeAccordion === 'education' && (
                    <div className="p-4 bg-slate-950/40 border-t border-slate-800 flex flex-col gap-4">
                      {tailoredResume.education?.map((edu, eduIdx) => (
                        <div key={eduIdx} className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl flex flex-col gap-2">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-400">Institution</label>
                              <input
                                type="text"
                                value={edu.institution}
                                onChange={(e) => handleListFieldChange('education', eduIdx, 'institution', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">Graduation Date</label>
                              <input
                                type="text"
                                value={edu.graduation_date}
                                onChange={(e) => handleListFieldChange('education', eduIdx, 'graduation_date', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-xs text-gray-400">Degree</label>
                              <input
                                type="text"
                                value={edu.degree}
                                onChange={(e) => handleListFieldChange('education', eduIdx, 'degree', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-400">Field of Study</label>
                              <input
                                type="text"
                                value={edu.field_of_study}
                                onChange={(e) => handleListFieldChange('education', eduIdx, 'field_of_study', e.target.value)}
                                className="w-full mt-1 px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-gray-200 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Final Submit Block */}
              <div className="mt-6 pt-4 border-t border-slate-700/50 flex gap-4">
                <button
                  onClick={() => setStep('input')}
                  className="flex-1 py-3 border border-slate-700 hover:border-slate-500 rounded-xl font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer text-center text-sm"
                >
                  Back to Inputs
                </button>
                
                <button
                  onClick={handleFinalSave}
                  className="flex-2 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-bold text-white shadow-lg shadow-blue-500/25 hover:-translate-y-0.5 transition-all cursor-pointer text-sm"
                >
                  <Save size={16} />
                  Save & Track Job
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Resume Preview Sheet */}
          <div className="lg:col-span-6 sticky top-8 flex flex-col gap-3">
            <div className="flex items-center justify-between px-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Live PDF Sheet Preview</span>
              <span className="text-xs text-gray-500 flex items-center gap-1"><Check size={12} className="text-green-500" /> Auto-sync active</span>
            </div>
            
            {/* The white resume sheet */}
            <div className="bg-white text-black px-9 py-8 rounded-xl shadow-2xl border border-slate-200 overflow-y-auto max-h-[85vh] text-[11px] leading-snug select-text font-sans">
              {/* Header */}
              <div className="grid grid-cols-[1fr_190px] gap-6 mb-12">
                <div>
                  <h1 className="text-[38px] leading-none font-normal">
                    <span className="text-gray-500">{previewName.first}</span>
                    {previewName.rest && <span className="text-black"> {previewName.rest}</span>}
                  </h1>
                  {tailoredResume.title && (
                    <div className="mt-5 text-[20px] italic text-black">{tailoredResume.title}</div>
                  )}
                </div>
                <div className="text-right italic text-[11px] leading-tight text-black [&>span]:hidden">
                  {tailoredResume.contact.location && <div>{tailoredResume.contact.location}</div>}
                  {tailoredResume.contact.phone && <div>{tailoredResume.contact.phone}</div>}
                  {tailoredResume.contact.email && <div>{tailoredResume.contact.email}</div>}
                  {tailoredResume.contact.linkedin && <div>{tailoredResume.contact.linkedin}</div>}
                  {tailoredResume.contact.github && <div>{tailoredResume.contact.github}</div>}
                  {tailoredResume.contact.website && <div>{tailoredResume.contact.website}</div>}
                  {tailoredResume.contact.phone && <span>• {tailoredResume.contact.phone}</span>}
                  {tailoredResume.contact.location && <span>• {tailoredResume.contact.location}</span>}
                  {tailoredResume.contact.linkedin && <span>• {tailoredResume.contact.linkedin}</span>}
                  {tailoredResume.contact.github && <span>• {tailoredResume.contact.github}</span>}
                </div>
              </div>

              {/* Summary */}
              {tailoredResume.summary && (
                <div>
                  <SectionHeader title="Summary" />
                  <p className="text-[11.5px] leading-snug text-justify text-black">{tailoredResume.summary}</p>
                </div>
              )}

              {/* Work Experience */}
              {tailoredResume.experience && tailoredResume.experience.length > 0 && (
                <div>
                  <SectionHeader title="Experience" />
                  <div className="flex flex-col gap-2">
                    {tailoredResume.experience.map((exp, expIdx) => (
                      <div key={expIdx} className="grid grid-cols-[80px_1fr] gap-3">
                        <div className="text-right text-[11px] leading-tight text-black">
                          <div>{exp.start_date}</div>
                          {exp.end_date && <div>{exp.end_date}</div>}
                        </div>
                        <div>
                          <div className="text-[11.5px] leading-tight">
                            <span className="font-bold">{exp.position}</span>
                            {exp.company && <span>, <span className="italic">{exp.company}</span></span>}
                            {exp.location && <span>, {exp.location}</span>}
                          </div>
                          {exp.sub_headings?.length > 0 ? (
                            <div className="mt-1 space-y-1">
                              {exp.sub_headings.map((sub, subIdx) => (
                                <div key={subIdx}>
                                  <BulletList bullets={sub.bullets?.length ? [`${sub.title}: ${sub.bullets[0]}`] : [sub.title]} />
                                  {sub.bullets?.length > 1 && <BulletList bullets={sub.bullets.slice(1)} />}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="mt-1">
                              <BulletList bullets={exp.description || []} />
                            </div>
                          )}
                        </div>
                        <div className="hidden">
                          <span className="font-bold text-slate-800">{exp.position}</span>
                          <span className="text-slate-500 font-medium">{exp.start_date} – {exp.end_date}</span>
                        </div>
                        <div className="hidden">{exp.company}</div>
                        <ul className="hidden">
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
              {tailoredResume.projects && tailoredResume.projects.length > 0 && (
                <div>
                  <SectionHeader title="Projects" />
                  <div className="flex flex-col gap-2">
                    {tailoredResume.projects.map((proj, projIdx) => (
                      <div key={projIdx} className="grid grid-cols-[80px_1fr] gap-3">
                        <div className="text-right text-[11px] text-black">Project</div>
                        <div>
                          <div className="text-[11.5px] leading-tight">
                            <span className="font-bold">{proj.name}</span>
                            {proj.description && <span>, <span className="italic">{proj.description}</span></span>}
                          </div>
                          <div className="mt-1">
                            <BulletList bullets={proj.bullets?.length ? proj.bullets : (proj.technologies?.length ? [`Technologies: ${proj.technologies.join(', ')}`] : [])} />
                          </div>
                        </div>
                        <div className="hidden">
                          <span className="font-bold text-slate-800">{proj.name}</span>
                          {proj.technologies && (
                            <span className="text-slate-500 font-medium italic text-[8.5px]">Technologies: {proj.technologies.join(', ')}</span>
                          )}
                        </div>
                        <p className="hidden">{proj.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills */}
              {previewSkillRows.length > 0 && (
                <div>
                  <SectionHeader title="Skills" />
                  <div className="space-y-1">
                    {previewSkillRows.map(([label, items]) => (
                      <div key={label} className="grid grid-cols-[80px_1fr] gap-3 text-[11px] leading-snug">
                        <div className="text-right text-black">{label}</div>
                        <div className="text-black">{items.join(', ')}</div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden">
                    {tailoredResume.skills.languages?.length > 0 && (
                      <>
                        <div className="col-span-3 font-bold text-slate-800">Languages:</div>
                        <div className="col-span-9 text-slate-700">{tailoredResume.skills.languages.join(', ')}</div>
                      </>
                    )}
                    {tailoredResume.skills.frameworks_tools?.length > 0 && (
                      <>
                        <div className="col-span-3 font-bold text-slate-800">Frameworks & Tools:</div>
                        <div className="col-span-9 text-slate-700">{tailoredResume.skills.frameworks_tools.join(', ')}</div>
                      </>
                    )}
                    {tailoredResume.skills.other?.length > 0 && (
                      <>
                        <div className="col-span-3 font-bold text-slate-800">Other Skills:</div>
                        <div className="col-span-9 text-slate-700">{tailoredResume.skills.other.join(', ')}</div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Education */}
              {tailoredResume.education && tailoredResume.education.length > 0 && (
                <div>
                  <SectionHeader title="Education" />
                  <div className="flex flex-col gap-1">
                    {tailoredResume.education.map((edu, eduIdx) => (
                      <div key={eduIdx} className="grid grid-cols-[80px_1fr] gap-3 text-[11px] leading-snug">
                        <div className="text-right text-black">{edu.graduation_date}</div>
                        <div>
                          <span className="font-bold text-black">{edu.degree}{edu.field_of_study ? ` in ${edu.field_of_study}` : ''}</span>
                          {edu.institution && <span>, <span className="italic">{edu.institution}</span></span>}
                          {edu.location && <span>, {edu.location}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tailoredResume.spoken_languages?.length > 0 && (
                <div>
                  <SectionHeader title="Languages" />
                  <div className="grid grid-cols-[80px_1fr] gap-3 text-[11px] leading-snug">
                    <div className="text-right text-black">Fluent</div>
                    <div className="text-black">{tailoredResume.spoken_languages.join(', ')}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
