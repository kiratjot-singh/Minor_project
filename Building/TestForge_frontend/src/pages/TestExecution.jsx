import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Play, FileText } from 'lucide-react';
import { api, API_BASE } from '../services/api';

export default function TestExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [run, setRun] = useState(null);

  useEffect(() => {
    let active = true;
    let timer;

    const load = async () => {
      try {
        const data = await api.getTestRun(id);
        if (!active) return;
        setRun(data);
        if (data && (data.status === 'queued' || data.status === 'running')) {
          timer = setTimeout(load, 1000);
        }
      } catch (err) {
        console.error(err);
      }
    };

    load();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [id]);

  const handleRunAgain = async () => {
    if (!run?.testId) return;
    const newRun = await api.startRun(run.testId);
    navigate(`/test-runs/${newRun.id}`);
  };

  if (!run) return <div style={{ padding: 20 }}>Loading execution...</div>;

  const isRunning = run.status === 'queued' || run.status === 'running';
  const statusColor =
    run.status === 'passed'
      ? { bg: '#e6f4ea', color: '#31654e' }
      : run.status === 'failed'
      ? { bg: '#f9e3e3', color: '#a94d46' }
      : { bg: '#e8eef6', color: '#53677f' };

  return (
    <>
      <header className="topbar">
        <div className="title-area">
          <h1>Execution: {run.testName}</h1>
          <span
            className="save-state"
            style={{ background: statusColor.bg, color: statusColor.color, textTransform: 'uppercase' }}
          >
            {run.status}
          </span>
        </div>
        <div className="toolbar">
          <button className="outline-btn" onClick={handleRunAgain}>
            <Play size={16} /> Run Again
          </button>
          <button className="run-btn" onClick={() => navigate(`/reports/${run.id}`)}>
            <FileText size={16} /> View Report
          </button>
        </div>
      </header>

      <section className="workspace" style={{ display: 'flex' }}>
        <div className="config-panel" style={{ width: '320px', overflowY: 'auto' }}>
          <div className="panel-heading">
            <h2>Execution Steps</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {run.stepResults && run.stepResults.length > 0 ? (
              run.stepResults.map((s) => (
                <div
                  key={s.step}
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'center',
                    color: s.status === 'passed' ? '#31654e' : '#a94d46',
                  }}
                >
                  {s.status === 'passed' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  <div>
                    <strong>{s.description}</strong>
                    <div style={{ fontSize: '11px', color: '#7b827e' }}>{s.duration}s</div>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', color: '#765e52' }}>
                <Loader2 size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                <strong>Running Playwright browser...</strong>
              </div>
            )}
          </div>
        </div>

        <div className="canvas" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              background: '#fffefa',
              border: '1px solid #ddd9cf',
              borderRadius: '12px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '40px',
                borderBottom: '1px solid #ddd9cf',
                background: '#fbfaf7',
                display: 'flex',
                alignItems: 'center',
                padding: '0 15px',
                gap: '10px',
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#a94d46' }}></div>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#b36b31' }}></div>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#75977b' }}></div>
              <div
                style={{
                  background: '#fff',
                  border: '1px solid #e5e1d9',
                  borderRadius: '6px',
                  padding: '3px 10px',
                  fontSize: '11px',
                  flex: 1,
                  marginLeft: '10px',
                  color: '#737a75',
                }}
              >
                {run.url}
              </div>
            </div>

            <div style={{ flex: 1, background: '#111', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
              {run.videoUrl ? (
                <video
                  src={`${API_BASE}${run.videoUrl}`}
                  controls
                  autoPlay
                  style={{ width: '100%', height: '100%', maxHeight: '420px', objectFit: 'contain' }}
                />
              ) : run.screenshotUrl ? (
                <img
                  src={`${API_BASE}${run.screenshotUrl}`}
                  alt="Execution screenshot"
                  style={{ width: '100%', height: '100%', maxHeight: '420px', objectFit: 'contain' }}
                />
              ) : (
                <div style={{ color: '#a6aaa4', textAlign: 'center' }}>
                  {isRunning ? 'Recording browser session...' : 'No video available'}
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              height: '200px',
              background: '#17211f',
              borderRadius: '12px',
              padding: '15px',
              color: '#a6aaa4',
              fontFamily: 'monospace',
              fontSize: '13px',
              overflow: 'auto',
            }}
          >
            {run.logs && run.logs.length > 0 ? (
              run.logs.map((line, i) => (
                <div key={i} style={{ color: line.includes('FAILED') ? '#f28b82' : '#e6f4ea' }}>
                  {line}
                </div>
              ))
            ) : (
              <div style={{ color: '#fff' }}>Initializing Playwright runner...</div>
            )}
          </div>
        </div>
      </section>
      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
