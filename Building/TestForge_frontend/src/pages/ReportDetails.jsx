import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { api, API_BASE } from '../services/api';

export default function ReportDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.getReport(id).then(setReport);
  }, [id]);

  if (!report) return <div style={{ padding: 20 }}>Loading report...</div>;

  const steps = report.stepResults || [];
  const passedCount = steps.filter((s) => s.status === 'passed').length;
  const isPassed = report.status?.toLowerCase() === 'passed';

  const handleRunAgain = async () => {
    if (!report.testId) return;
    const newRun = await api.startRun(report.testId);
    navigate(`/test-runs/${newRun.id}`);
  };

  return (
    <>
      <header className="topbar">
        <div className="title-area">
          <button className="icon-button" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} />
          </button>
          <h1>Report: {report.testName}</h1>
          <span
            className={`save-state ${isPassed ? 'saved' : 'draft'}`}
            style={{ background: !isPassed ? '#f9e3e3' : '', textTransform: 'uppercase' }}
          >
            {report.status}
          </span>
        </div>
        <div className="toolbar">
          <button className="run-btn" onClick={handleRunAgain}>
            <Play size={16} fill="currentColor" /> Run Again
          </button>
        </div>
      </header>
      <section className="workspace" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px', overflow: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          <div style={{ background: '#fffefa', padding: '20px', borderRadius: '12px', border: '1px solid #ddd9cf' }}>
            <small style={{ color: '#7b827e', fontSize: '12px', fontWeight: 600 }}>Browser</small>
            <strong style={{ fontSize: '16px', display: 'block', color: '#17211f', marginTop: '5px' }}>Chromium (Playwright)</strong>
          </div>
          <div style={{ background: '#fffefa', padding: '20px', borderRadius: '12px', border: '1px solid #ddd9cf' }}>
            <small style={{ color: '#7b827e', fontSize: '12px', fontWeight: 600 }}>Duration</small>
            <strong style={{ fontSize: '16px', display: 'block', color: '#17211f', marginTop: '5px' }}>{report.duration}</strong>
          </div>
          <div style={{ background: '#fffefa', padding: '20px', borderRadius: '12px', border: '1px solid #ddd9cf' }}>
            <small style={{ color: '#7b827e', fontSize: '12px', fontWeight: 600 }}>Steps Passed</small>
            <strong style={{ fontSize: '16px', display: 'block', color: '#31654e', marginTop: '5px' }}>
              {passedCount} / {steps.length}
            </strong>
          </div>
          <div style={{ background: '#fffefa', padding: '20px', borderRadius: '12px', border: '1px solid #ddd9cf' }}>
            <small style={{ color: '#7b827e', fontSize: '12px', fontWeight: 600 }}>Completed</small>
            <strong style={{ fontSize: '14px', display: 'block', color: '#17211f', marginTop: '5px' }}>
              {report.completedAt ? new Date(report.completedAt).toLocaleString() : '-'}
            </strong>
          </div>
        </div>

        {report.videoUrl && (
          <div style={{ background: '#fffefa', borderRadius: '12px', border: '1px solid #ddd9cf', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #ddd9cf' }}>
              <h2 style={{ margin: 0, fontSize: '16px' }}>Recorded Execution Video</h2>
            </div>
            <div style={{ background: '#111', display: 'flex', justifyContent: 'center', padding: '10px' }}>
              <video
                src={`${API_BASE}${report.videoUrl}`}
                controls
                style={{ width: '100%', maxWidth: '900px', maxHeight: '460px', borderRadius: '8px' }}
              />
            </div>
          </div>
        )}

        <div style={{ background: '#fffefa', borderRadius: '12px', border: '1px solid #ddd9cf', overflow: 'hidden' }}>
          <div style={{ padding: '20px', borderBottom: '1px solid #ddd9cf' }}>
            <h2 style={{ margin: 0, fontSize: '16px' }}>Step Results</h2>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fbfaf7', color: '#7b827e' }}>
                <th style={{ padding: '15px 20px', fontWeight: 600 }}>#</th>
                <th style={{ padding: '15px 20px', fontWeight: 600 }}>Action</th>
                <th style={{ padding: '15px 20px', fontWeight: 600 }}>Description</th>
                <th style={{ padding: '15px 20px', fontWeight: 600 }}>Duration</th>
                <th style={{ padding: '15px 20px', fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((s) => (
                <tr key={s.step} style={{ borderTop: '1px solid #e6e2d8', background: s.status === 'failed' ? '#fdf2f2' : 'transparent' }}>
                  <td style={{ padding: '15px 20px', color: '#65706b' }}>{s.step}</td>
                  <td style={{ padding: '15px 20px', fontWeight: 600, color: '#27332f' }}>{s.action}</td>
                  <td style={{ padding: '15px 20px', color: '#65706b' }}>{s.description}</td>
                  <td style={{ padding: '15px 20px', color: '#65706b' }}>{s.duration}s</td>
                  <td style={{ padding: '15px 20px' }}>
                    {s.status === 'failed' ? (
                      <span style={{ color: '#a94d46', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                        <XCircle size={16} /> Failed
                      </span>
                    ) : (
                      <span style={{ color: '#31654e', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                        <CheckCircle2 size={16} /> Passed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
