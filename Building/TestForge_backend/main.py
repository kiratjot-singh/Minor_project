import os
import time
import uuid
import shutil
import threading
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from playwright.sync_api import sync_playwright

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RECORDINGS_DIR = os.path.join(BASE_DIR, "recordings")
os.makedirs(RECORDINGS_DIR, exist_ok=True)

app = FastAPI(title="TestForge Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/recordings", StaticFiles(directory=RECORDINGS_DIR), name="recordings")


class TestStep(BaseModel):
    id: Optional[str] = None
    action: str  # navigate, fill, click, assert_text, wait
    target: Optional[str] = ""
    value: Optional[str] = ""
    description: Optional[str] = ""


class TestCaseCreate(BaseModel):
    name: str
    url: str
    description: Optional[str] = ""
    steps: List[TestStep]


class RunRequest(BaseModel):
    testId: str
    headless: Optional[bool] = True


# In-memory store with a pre-built working login test
TESTS: Dict[str, Dict[str, Any]] = {
    "test-login-demo": {
        "id": "test-login-demo",
        "name": "Practice Login Flow (Demo Site)",
        "url": "https://practicetestautomation.com/practice-test-login/",
        "description": "Automated login test on Practice Test Automation with video recording.",
        "status": "ready",
        "lastRun": None,
        "steps": [
            {
                "id": "s1",
                "action": "navigate",
                "target": "https://practicetestautomation.com/practice-test-login/",
                "value": "",
                "description": "Open login page",
            },
            {
                "id": "s2",
                "action": "fill",
                "target": "#username",
                "value": "student",
                "description": "Enter username",
            },
            {
                "id": "s3",
                "action": "fill",
                "target": "#password",
                "value": "Password123",
                "description": "Enter password",
            },
            {
                "id": "s4",
                "action": "click",
                "target": "#submit",
                "value": "",
                "description": "Click Submit button",
            },
            {
                "id": "s5",
                "action": "assert_text",
                "target": "h1.post-title",
                "value": "Logged In Successfully",
                "description": "Verify login success heading",
            },
        ],
    },
    "test-insta-login": {
        "id": "test-insta-login",
        "name": "Instagram Login Flow",
        "url": "https://www.instagram.com/accounts/login/",
        "description": "Automated Instagram login page test with video recording.",
        "status": "ready",
        "lastRun": None,
        "steps": [
            {
                "id": "s1",
                "action": "navigate",
                "target": "https://www.instagram.com/accounts/login/",
                "value": "",
                "description": "Open Instagram login page",
            },
            {
                "id": "s2",
                "action": "fill",
                "target": "input[name='email'], input[name='username']",
                "value": "test_user_demo",
                "description": "Enter Instagram username/email",
            },
            {
                "id": "s3",
                "action": "fill",
                "target": "input[name='pass'], input[name='password'], input[type='password']",
                "value": "TestPass@123",
                "description": "Enter Instagram password",
            },
            {
                "id": "s4",
                "action": "click",
                "target": "button[type='submit'], div[role='button']:has-text('Log in')",
                "value": "",
                "description": "Click Log in button",
            },
            {
                "id": "s5",
                "action": "wait",
                "target": "",
                "value": "8000",
                "description": "Wait for Instagram homepage to load",
            },
        ],
    },
}

RUNS: Dict[str, Dict[str, Any]] = {}


def execute_playwright_run(run_id: str, test: Dict[str, Any], headless: bool = True):
    run = RUNS[run_id]
    run["status"] = "running"
    run["startedAt"] = datetime.now().isoformat()
    start_ts = time.time()

    run_dir = os.path.join(RECORDINGS_DIR, run_id)
    os.makedirs(run_dir, exist_ok=True)

    logs = []
    step_results = []
    overall_status = "passed"
    error_message = None

    def log(msg: str):
        ts = datetime.now().strftime("%H:%M:%S")
        logs.append(f"[{ts}] {msg}")

    try:
        log(f"Starting Playwright execution for '{test['name']}' (headless={headless})")
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=headless)
            context = browser.new_context(
                record_video_dir=run_dir,
                record_video_size={"width": 1280, "height": 720},
                viewport={"width": 1280, "height": 720},
            )
            page = context.new_page()

            for idx, step in enumerate(test["steps"], start=1):
                action = step.get("action", "")
                target = step.get("target", "")
                value = step.get("value", "")
                desc = step.get("description") or f"{action} {target}"
                step_start = time.time()

                try:
                    log(f"Step {idx}: {desc}")
                    if action == "navigate":
                        url = target or test["url"]
                        page.goto(url, wait_until="domcontentloaded", timeout=30000)
                        page.wait_for_timeout(800)
                    elif action == "fill":
                        page.locator(target).first.wait_for(state="visible", timeout=15000)
                        page.locator(target).first.fill(value)
                        page.wait_for_timeout(400)
                    elif action == "click":
                        page.locator(target).first.wait_for(state="visible", timeout=15000)
                        page.locator(target).first.click()
                        page.wait_for_timeout(1000)
                    elif action == "assert_text":
                        loc = page.locator(target).first
                        loc.wait_for(state="visible", timeout=15000)
                        actual = loc.inner_text()
                        if value not in actual:
                            raise AssertionError(f"Expected '{value}' in '{actual}'")
                        page.wait_for_timeout(600)
                    elif action == "wait":
                        ms = int(value) if str(value).isdigit() else 1000
                        page.wait_for_timeout(ms)
                    else:
                        raise ValueError(f"Unsupported action: {action}")

                    step_results.append({
                        "step": idx,
                        "action": action,
                        "description": desc,
                        "status": "passed",
                        "duration": round(time.time() - step_start, 2),
                    })
                except Exception as step_err:
                    overall_status = "failed"
                    error_message = str(step_err)
                    log(f"Step {idx} FAILED: {error_message}")
                    shot_path = os.path.join(run_dir, f"failure_step_{idx}.png")
                    try:
                        page.screenshot(path=shot_path)
                        run["screenshotUrl"] = f"/recordings/{run_id}/failure_step_{idx}.png"
                    except Exception:
                        pass
                    step_results.append({
                        "step": idx,
                        "action": action,
                        "description": desc,
                        "status": "failed",
                        "error": error_message,
                        "duration": round(time.time() - step_start, 2),
                    })
                    break

            # Save final screenshot
            final_shot = os.path.join(run_dir, "final.png")
            try:
                page.screenshot(path=final_shot)
                if not run.get("screenshotUrl"):
                    run["screenshotUrl"] = f"/recordings/{run_id}/final.png"
            except Exception:
                pass

            video_path = page.video.path() if page.video else None
            context.close()
            browser.close()

            if video_path and os.path.exists(video_path):
                dest_video = os.path.join(run_dir, "recording.webm")
                shutil.move(video_path, dest_video)
                run["videoUrl"] = f"/recordings/{run_id}/recording.webm"
                log("Video recording saved.")

    except Exception as e:
        overall_status = "failed"
        error_message = str(e)
        log(f"Execution error: {error_message}")

    duration = round(time.time() - start_ts, 2)
    run["status"] = overall_status
    run["completedAt"] = datetime.now().isoformat()
    run["duration"] = f"{duration}s"
    run["logs"] = logs
    run["stepResults"] = step_results
    run["error"] = error_message
    TESTS[test["id"]]["lastRun"] = run["completedAt"]
    TESTS[test["id"]]["status"] = overall_status
    log(f"Run finished with status: {overall_status.upper()} in {duration}s")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/tests")
def get_tests():
    return list(TESTS.values())


@app.get("/api/tests/{test_id}")
def get_test(test_id: str):
    if test_id not in TESTS:
        raise HTTPException(status_code=404, detail="Test not found")
    return TESTS[test_id]


@app.post("/api/tests")
def create_test(payload: TestCaseCreate):
    test_id = f"test-{uuid.uuid4().hex[:8]}"
    steps = []
    for i, s in enumerate(payload.steps, start=1):
        d = s.model_dump()
        d["id"] = d.get("id") or f"s{i}"
        steps.append(d)
    test_obj = {
        "id": test_id,
        "name": payload.name,
        "url": payload.url,
        "description": payload.description,
        "status": "ready",
        "lastRun": None,
        "steps": steps,
    }
    TESTS[test_id] = test_obj
    return test_obj


@app.delete("/api/tests/{test_id}")
def delete_test(test_id: str):
    if test_id not in TESTS:
        raise HTTPException(status_code=404, detail="Test not found")
    del TESTS[test_id]
    return {"deleted": test_id}


@app.get("/api/runs")
def get_runs():
    return sorted(RUNS.values(), key=lambda r: r.get("createdAt", ""), reverse=True)


@app.get("/api/runs/{run_id}")
def get_run(run_id: str):
    if run_id not in RUNS:
        raise HTTPException(status_code=404, detail="Run not found")
    return RUNS[run_id]


@app.post("/api/runs")
def start_run(req: RunRequest):
    if req.testId not in TESTS:
        raise HTTPException(status_code=404, detail="Test not found")
    test = TESTS[req.testId]
    run_id = f"run-{uuid.uuid4().hex[:8]}"
    RUNS[run_id] = {
        "id": run_id,
        "testId": test["id"],
        "testName": test["name"],
        "url": test["url"],
        "status": "queued",
        "createdAt": datetime.now().isoformat(),
        "startedAt": None,
        "completedAt": None,
        "duration": "-",
        "logs": [],
        "stepResults": [],
        "videoUrl": None,
        "screenshotUrl": None,
        "error": None,
    }
    t = threading.Thread(
        target=execute_playwright_run,
        args=(run_id, test, bool(req.headless)),
        daemon=True,
    )
    t.start()
    return RUNS[run_id]


@app.get("/api/reports")
def get_reports():
    return [
        r for r in sorted(RUNS.values(), key=lambda r: r.get("createdAt", ""), reverse=True)
        if r["status"] in ("passed", "failed")
    ]


@app.get("/api/reports/{report_id}")
def get_report(report_id: str):
    if report_id not in RUNS:
        raise HTTPException(status_code=404, detail="Report not found")
    return RUNS[report_id]
