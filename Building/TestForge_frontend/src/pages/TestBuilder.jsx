import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Plus, Trash2, HelpCircle, Sparkles } from "lucide-react";
import { api } from "../services/api";

const SELECTOR_OPTIONS = [
  { label: "Instagram: Username / Email (input[name='email'], input[name='username'])", value: "input[name='email'], input[name='username']" },
  { label: "Instagram: Password (input[name='pass'], input[type='password'])", value: "input[name='pass'], input[name='password'], input[type='password']" },
  { label: "Instagram: Log in Button (button[type='submit'], Log in)", value: "button[type='submit'], div[role='button']:has-text('Log in')" },
  { label: "Demo Site: Username (#username)", value: "#username" },
  { label: "Demo Site: Password (#password)", value: "#password" },
  { label: "Demo Site: Submit Button (#submit)", value: "#submit" },
  { label: "Demo Site: Success Heading (h1.post-title)", value: "h1.post-title" },
  { label: "Page Body (body)", value: "body" },
];

const TEMPLATES = {
  demo: {
    name: "Practice Login Flow",
    url: "https://practicetestautomation.com/practice-test-login/",
    steps: [
      { id: "1", action: "navigate", target: "https://practicetestautomation.com/practice-test-login/", value: "", description: "Open login page" },
      { id: "2", action: "fill", target: "#username", value: "student", description: "Enter username" },
      { id: "3", action: "fill", target: "#password", value: "Password123", description: "Enter password" },
      { id: "4", action: "click", target: "#submit", value: "", description: "Click Submit" },
      { id: "5", action: "assert_text", target: "h1.post-title", value: "Logged In Successfully", description: "Verify login success" },
    ],
  },
  insta: {
    name: "Instagram Login Flow",
    url: "https://www.instagram.com/",
    steps: [
      { id: "1", action: "navigate", target: "https://www.instagram.com/", value: "", description: "Open Instagram login" },
      { id: "2", action: "fill", target: "input[name='email'], input[name='username']", value: "your_username", description: "Enter username/email" },
      { id: "3", action: "fill", target: "input[name='pass'], input[name='password'], input[type='password']", value: "your_password", description: "Enter password" },
      { id: "4", action: "click", target: "button[type='submit'], div[role='button']:has-text('Log in')", value: "", description: "Click Log in" },
      { id: "5", action: "wait", target: "", value: "8000", description: "Wait for Instagram homepage to load" },
    ],
  },
};

export default function TestBuilder() {
  const navigate = useNavigate();
  const [testName, setTestName] = useState("My Login Test");
  const [url, setUrl] = useState("https://practicetestautomation.com/practice-test-login/");
  const [steps, setSteps] = useState(TEMPLATES.demo.steps);
  const [headless, setHeadless] = useState(true);
  const [running, setRunning] = useState(false);

  const loadTemplate = (key) => {
    const tpl = TEMPLATES[key];
    setTestName(tpl.name);
    setUrl(tpl.url);
    setSteps(tpl.steps.map((s, i) => ({ ...s, id: `${Date.now()}-${i}` })));
  };

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      { id: `${Date.now()}`, action: "click", target: "", value: "", description: "New step" },
    ]);
  };

  const updateStep = (id, field, val) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: val } : s)));
  };

  const removeStep = (id) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const runTest = async () => {
    setRunning(true);
    try {
      const created = await api.createTest({
        name: testName || "Custom Test",
        url,
        description: "Created in Simple Test Builder",
        steps: steps.map(({ action, target, value, description }) => ({
          action,
          target,
          value,
          description,
        })),
      });
      const run = await api.startRun(created.id, headless);
      navigate(`/test-runs/${run.id}`);
    } catch (err) {
      console.error(err);
      alert("Could not start test. Make sure the backend server is running on port 8000.");
      setRunning(false);
    }
  };

  return (
    <>
      <header className="topbar">
        <div className="title-area">
          <h1>Simple Test Builder</h1>
        </div>
        <div className="toolbar">
          <button className="outline-btn" onClick={() => loadTemplate("demo")}>
            <Sparkles size={15} /> Load Demo Login
          </button>
          <button className="outline-btn" onClick={() => loadTemplate("insta")}>
            <Sparkles size={15} /> Load Instagram Login
          </button>
          <button className="run-btn" onClick={runTest} disabled={running}>
            <Play size={16} fill="currentColor" /> {running ? "Starting..." : "Run Test & Record Video"}
          </button>
        </div>
      </header>

      <section className="workspace" style={{ padding: "24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Step-by-Step Training Guide */}
        <div style={{ background: "#f4f8f5", border: "1px solid #cde0d3", borderRadius: "12px", padding: "16px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, color: "#274e3b", marginBottom: "8px" }}>
            <HelpCircle size={18} /> How to Build & Run a Test Case (3 Easy Steps)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", fontSize: "13px", color: "#3d5245" }}>
            <div>
              <strong>1. Pick Website & Name</strong>
              <div>Enter your test name and URL, or click <em>Load Demo Login</em> / <em>Load Instagram Login</em> above.</div>
            </div>
            <div>
              <strong>2. Add & Edit Steps</strong>
              <div>Choose an action (<code>navigate</code>, <code>fill</code>, <code>click</code>, <code>assert_text</code>), enter the CSS selector (e.g. <code>#username</code>), and the value.</div>
            </div>
            <div>
              <strong>3. Run & Watch Video</strong>
              <div>Click <strong>Run Test & Record Video</strong>. Playwright will execute each step and show the recorded video.</div>
            </div>
          </div>
        </div>

        {/* Test Info */}
        <div style={{ background: "#fffefa", border: "1px solid #ddd9cf", borderRadius: "12px", padding: "20px", display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: "16px", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#65706b", marginBottom: "6px" }}>Test Name</label>
            <input
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #ddd9cf" }}
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "#65706b", marginBottom: "6px" }}>Target Website URL</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #ddd9cf" }}
            />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#27332f", paddingBottom: "8px", cursor: "pointer" }}>
            <input type="checkbox" checked={!headless} onChange={(e) => setHeadless(!e.target.checked)} />
            Show Browser Window
          </label>
        </div>

        {/* Steps List */}
        <div style={{ background: "#fffefa", border: "1px solid #ddd9cf", borderRadius: "12px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ margin: 0, fontSize: "16px" }}>Test Steps ({steps.length})</h2>
            <button className="outline-btn" onClick={addStep}>
              <Plus size={15} /> Add Step
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {steps.map((step, idx) => (
              <div
                key={step.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "36px 140px 1fr 1fr 1fr 40px",
                  gap: "10px",
                  alignItems: "center",
                  padding: "12px",
                  background: "#fbfaf7",
                  border: "1px solid #e6e2d8",
                  borderRadius: "10px",
                }}
              >
                <strong style={{ color: "#65706b", textAlign: "center" }}>#{idx + 1}</strong>
                <select
                  value={step.action}
                  onChange={(e) => updateStep(step.id, "action", e.target.value)}
                  style={{ padding: "8px", borderRadius: "6px", border: "1px solid #ddd9cf" }}
                >
                  <option value="navigate">navigate</option>
                  <option value="fill">fill</option>
                  <option value="click">click</option>
                  <option value="assert_text">assert_text</option>
                  <option value="wait">wait (ms)</option>
                </select>
                <select
                  value={step.target}
                  onChange={(e) => updateStep(step.id, "target", e.target.value)}
                  style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #ddd9cf" }}
                >
                  <option value="">-- Select Target Element --</option>
                  {SELECTOR_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {step.target && !SELECTOR_OPTIONS.some((o) => o.value === step.target) && (
                    <option value={step.target}>{step.target}</option>
                  )}
                </select>
                <input
                  placeholder="Value / Text"
                  value={step.value}
                  onChange={(e) => updateStep(step.id, "value", e.target.value)}
                  style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #ddd9cf" }}
                />
                <input
                  placeholder="Step description"
                  value={step.description}
                  onChange={(e) => updateStep(step.id, "description", e.target.value)}
                  style={{ padding: "8px 10px", borderRadius: "6px", border: "1px solid #ddd9cf" }}
                />
                <button
                  className="tool-btn danger"
                  onClick={() => removeStep(step.id)}
                  title="Remove step"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
