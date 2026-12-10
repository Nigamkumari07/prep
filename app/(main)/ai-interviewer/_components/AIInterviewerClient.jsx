"use client";

import { useEffect, useState } from "react";
import styles from "./AIInterviewer.module.css";

const initialAnswers = ["", "", ""];

export default function AIInterviewerClient() {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState(initialAnswers);
  const [step, setStep] = useState("setup");
  const [mode, setMode] = useState("");
  const [agentId, setAgentId] = useState("");
  const [minutesLeft, setMinutesLeft] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/ai-interviewer/usage")
      .then((response) => response.json())
      .then((data) => {
        if (active) setMinutesLeft(data.minutesLeft ?? null);
      })
      .catch(() => {
        if (active) setMinutesLeft(null);
      });

    return () => {
      active = false;
    };
  }, []);

  async function readError(response, fallback) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || fallback);
  }

  async function generateQuestions(event) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please type your name so I know what to call you.");
      return;
    }

    if (!role.trim()) {
      setError("Please type the role you are applying for.");
      return;
    }

    if (!file) {
      setError("Please upload your resume as a PDF.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("That file is not a PDF. Please upload your resume as a .pdf file.");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("role", role.trim());
      formData.append("name", name.trim());

      const response = await fetch("/api/ai-interviewer/questions", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        await readError(response, "Could not generate interview questions.");
      }

      const data = await response.json();
      setQuestions(data.questions);
      setResumeText(data.resumeText);
      setAnswers(initialAnswers);
      setStep("questions");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function chooseMode(selectedMode) {
    setError("");
    setMode(selectedMode);

    if (selectedMode === "text") {
      setStep("text");
      return;
    }

    if (minutesLeft !== null && minutesLeft < 2) {
      setError(
        "The free avatar minutes for this month are used up. You can still practise in Text mode."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/ai-interviewer/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, questions }),
      });

      if (!response.ok) {
        await readError(response, "The video interviewer could not start.");
      }

      const data = await response.json();
      setAgentId(data.agentId);
      setStep("video");
    } catch (err) {
      setError(err.message || "The video interviewer could not start right now.");
    } finally {
      setLoading(false);
    }
  }

  async function submitTextAnswers(event) {
    event.preventDefault();
    setError("");

    if (answers.every((answer) => !answer.trim())) {
      setError("Please answer at least one question before submitting.");
      return;
    }

    await scoreAnswers(answers);
  }

  async function finishVideo() {
    setError("");
    setLoading(true);

    try {
      const transcriptResponse = await fetch("/api/ai-interviewer/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId }),
      });

      if (!transcriptResponse.ok) {
        await readError(
          transcriptResponse,
          "I couldn't get the interview transcript. Please try again or use Text mode."
        );
      }

      const transcriptData = await transcriptResponse.json();

      await scoreAnswers(null, transcriptData.conversationText);
    } catch (err) {
      setError(err.message || "Could not retrieve your interview transcript.");
      setLoading(false);
    }
  }

  async function scoreAnswers(textAnswers, conversationText) {
    setLoading(true);
    setError("");

    try {
      const payload = {
        role,
        resumeText,
        questions,
        ...(conversationText
          ? { conversationText }
          : { answers: textAnswers }),
      };

      const response = await fetch("/api/ai-interviewer/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        await readError(
          response,
          "The AI could not score your interview right now. Please try again."
        );
      }

      const data = await response.json();
      setResult(data.result);
      setStep("results");
    } catch (err) {
      setError(err.message || "Could not score your interview. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function restart() {
    setFile(null);
    setResumeText("");
    setQuestions([]);
    setAnswers(initialAnswers);
    setMode("");
    setAgentId("");
    setResult(null);
    setError("");
    setStep("setup");
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <div>
            <div className={styles.eyebrow}>PREP · PRACTICE LAB</div>
            <h1>AI Interviewer</h1>
            <p>Practise with questions tailored to your resume and target role.</p>
          </div>
          <div className={styles.headerMark}>AI</div>
        </header>

        <div className={styles.progress}>
          {["Your profile", "Questions", "Interview", "Scorecard"].map((label, index) => {
            const stages = ["setup", "questions", "mode", "text", "video", "results"];
            const current = stages.indexOf(step);
            const completed =
              step === "results" ||
              (index === 0 && current > 0) ||
              (index === 1 && current > 1) ||
              (index === 2 && current > 2);

            return (
              <div
                className={`${styles.progressItem} ${completed ? styles.completed : ""} ${
                  (index === 0 && step === "setup") ||
                  (index === 1 && step === "questions") ||
                  (index === 2 && ["mode", "text", "video"].includes(step)) ||
                  (index === 3 && step === "results")
                    ? styles.current
                    : ""
                }`}
                key={label}
              >
                <span>{completed ? "✓" : index + 1}</span>
                {label}
              </div>
            );
          })}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {step === "setup" && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>STEP 01</div>
            <h2>Let&apos;s get to know you</h2>
            <p className={styles.muted}>
              Share your details and upload your resume to generate a personalised interview.
            </p>

            <form onSubmit={generateQuestions} className={styles.form}>
              <label>
                Your name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your name"
                  maxLength={40}
                  required
                />
              </label>

              <label>
                Target role
                <input
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  placeholder="e.g. Software Engineer"
                  maxLength={60}
                  required
                />
              </label>

              <label>
                Upload resume (PDF)
                <div className={styles.upload}>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(event) => setFile(event.target.files?.[0] || null)}
                  />
                  <span className={styles.uploadIcon}>↑</span>
                  <strong>{file ? file.name : "Choose your resume"}</strong>
                  <small>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "PDF format · Maximum 5 MB"}</small>
                </div>
              </label>

              <button className={styles.primaryButton} disabled={loading}>
                {loading ? "Analysing your resume..." : "Generate interview questions →"}
              </button>
            </form>
          </section>
        )}

        {step === "questions" && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>STEP 02</div>
            <h2>Your interview questions</h2>
            <p className={styles.muted}>
              These questions are generated using your resume and the {role} role.
            </p>

            <div className={styles.questionList}>
              {questions.map((question, index) => (
                <article className={styles.question} key={index}>
                  <span>QUESTION 0{index + 1}</span>
                  <p>{question}</p>
                </article>
              ))}
            </div>

            <button className={styles.primaryButton} onClick={() => setStep("mode")}>
              Continue to interview →
            </button>
            <button className={styles.secondaryButton} onClick={restart}>
              Start over
            </button>
          </section>
        )}

        {step === "mode" && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>STEP 03</div>
            <h2>Choose your interview mode</h2>
            <p className={styles.muted}>
              Choose how you want to answer your three interview questions.
            </p>

            <div className={styles.modeGrid}>
              <button
                className={styles.modeCard}
                onClick={() => chooseMode("text")}
                disabled={loading}
              >
                <span className={styles.modeIcon}>⌨</span>
                <strong>Text interview</strong>
                <small>Type your answers at your own pace.</small>
                <b>Start text interview →</b>
              </button>

              <button
                className={styles.modeCard}
                onClick={() => chooseMode("video")}
                disabled={loading || (minutesLeft !== null && minutesLeft < 2)}
              >
                <span className={styles.modeIcon}>◉</span>
                <strong>Video interview</strong>
                <small>Practise speaking with your AI interviewer.</small>
                <b>
                  {loading
                    ? "Starting..."
                    : minutesLeft === null
                      ? "Try video interview →"
                      : `${minutesLeft} free minutes · Start →`}
                </b>
                {minutesLeft !== null && minutesLeft < 2 && (
                  <small className={styles.warning}>Not enough free avatar minutes.</small>
                )}
              </button>
            </div>
            <button className={styles.secondaryButton} onClick={() => setStep("questions")}>
              ← Back to questions
            </button>
          </section>
        )}

        {step === "text" && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>TEXT INTERVIEW</div>
            <h2>Answer the questions</h2>
            <p className={styles.muted}>
              Answer at least one question. Be clear and explain your reasoning.
            </p>

            <form onSubmit={submitTextAnswers} className={styles.form}>
              {questions.map((question, index) => (
                <label key={index}>
                  <span className={styles.questionLabel}>QUESTION 0{index + 1}</span>
                  {question}
                  <textarea
                    value={answers[index]}
                    onChange={(event) =>
                      setAnswers((previous) =>
                        previous.map((answer, answerIndex) =>
                          answerIndex === index ? event.target.value : answer
                        )
                      )
                    }
                    placeholder="Write your answer here..."
                    rows={5}
                  />
                </label>
              ))}

              <button className={styles.primaryButton} disabled={loading}>
                {loading ? "Evaluating your answers..." : "Submit and view scorecard →"}
              </button>
            </form>
          </section>
        )}

        {step === "video" && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>VIDEO INTERVIEW</div>
            <h2>Your interviewer is ready</h2>
            <p className={styles.muted}>
              Allow camera and microphone access. Complete the interview, then select Finish interview.
            </p>

            <div className={styles.videoFrame}>
              <iframe
                src={`https://bey.chat/${encodeURIComponent(agentId)}`}
                title="AI Interviewer video session"
                allow="camera; microphone; fullscreen; autoplay"
                allowFullScreen
              />
            </div>

            <button className={styles.primaryButton} onClick={finishVideo} disabled={loading}>
              {loading ? "Getting transcript and evaluating..." : "Finish interview and view scorecard →"}
            </button>
            <p className={styles.smallNote}>
              Keep this page open until your scorecard is ready.
            </p>
          </section>
        )}

        {step === "results" && result && (
          <section className={styles.panel}>
            <div className={styles.sectionTag}>YOUR RESULTS</div>
            <h2>Interview scorecard</h2>
            <p className={styles.muted}>
              Here&apos;s how your answers matched the expectations for {role}.
            </p>

            <div className={styles.scoreGrid}>
              <div className={styles.scoreCard}>
                <strong>{result.interview_score}<small>/100</small></strong>
                <span>Interview score</span>
              </div>
              <div className={styles.scoreCard}>
                <strong>{result.resume_fit_percent}<small>%</small></strong>
                <span>Resume fit</span>
              </div>
            </div>

            <h3>Question-wise feedback</h3>
            <div className={styles.questionList}>
              {(result.answers || []).map((item, index) => (
                <article className={styles.question} key={index}>
                  <div className={styles.feedbackTop}>
                    <span>QUESTION 0{index + 1}</span>
                    <b>{item.score}/10</b>
                  </div>
                  <p>{item.question}</p>
                  <p className={styles.feedbackSummary}>{item.summary}</p>
                  {item.missing?.length > 0 && (
                    <div className={styles.missing}>
                      <strong>Points to improve</strong>
                      <ul>
                        {item.missing.map((point, pointIndex) => (
                          <li key={pointIndex}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <h3>Skills to work on</h3>
            <div className={styles.skillList}>
              {(result.missing_skills || []).map((skill, index) => (
                <span key={index}>{skill}</span>
              ))}
            </div>

            <h3>Suggested project</h3>
            <div className={styles.projectIdea}>{result.project_idea}</div>

            <button className={styles.primaryButton} onClick={restart}>
              Practise again ↻
            </button>
          </section>
        )}

        <footer className={styles.footer}>
          Your resume and interview responses are used for this session and are not saved to your PREP profile.
        </footer>
      </div>
    </main>
  );
}
