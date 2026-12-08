"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import "./careers.css";
const fields = [
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["email", "Email address", "email"],
  ["phone", "Phone number", "tel"],
  ["location", "Current location"],
  ["qualification", "Highest educational qualification"],
  ["experience", "Relevant years of experience", "number"],
  ["employer", "Current or previous employer", "text", true],
  ["linkedin", "LinkedIn profile", "url", true],
  ["portfolio", "Portfolio or professional website", "url", true],
];
async function api(path, body) {
  const response = await fetch("/api/recruitment/" + path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Please try again.");
  return result;
}
export default function PublicCareers({ vacancyId, subsidiary = "", siteTheme = "holdings", applicationsEnabled = false }) {
  const [vacancies, setVacancies] = useState([]),
    [vacancy, setVacancy] = useState(null),
    [search, setSearch] = useState(""),
    [site, setSite] = useState(""),
    [data, setData] = useState({
      experience: "0",
      answers: {},
      website_confirm: "",
      privacy_accepted: false,
    }),
    [cv, setCv] = useState(null),
    [receipt, setReceipt] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () => {
        setLoading(true);
        api(
          vacancyId
            ? `vacancies/${vacancyId}`
            : `vacancies?${new URLSearchParams({ search, subsidiary: subsidiary || site })}`,
        )
          .then((value) => {
            if (active) {
              if (vacancyId) setVacancy(value);
              else setVacancies(value);
              setError("");
            }
          })
          .catch((e) => {
            if (active) setError(e.message);
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      },
      vacancyId ? 0 : 250,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [vacancyId, search, site, subsidiary]);
  const put = (key, value) =>
    setData((current) => ({ ...current, [key]: value }));
  const applicationsOpen = applicationsEnabled && vacancy?.applications_open === true;
  async function submit(event) {
    event.preventDefault();
    if (busy || !applicationsOpen) return;
    setBusy(true);
    setError("");
    try {
      if (!cv) throw Error("Please upload your CV.");
      if (cv.size > vacancy.max_cv_bytes)
        throw Error(
          `CV must be below ${Math.round(vacancy.max_cv_bytes / 1048576)} MB.`,
        );
      const bytes = new Uint8Array(await cv.arrayBuffer());
      let binary = "";
      for (let n = 0; n < bytes.length; n += 8192)
        binary += String.fromCharCode(...bytes.subarray(n, n + 8192));
      setReceipt(
        await api(`vacancies/${vacancyId}/applications`, {
          ...data,
          cv_name: cv.name,
          cv_data: btoa(binary),
          privacy_version: vacancy.privacy_version,
          form_proof: vacancy.form_proof,
        }),
      );
      setCv(null);
      setData({ answers: {}, privacy_accepted: false });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className={vacancyId ? "adesa-careers is-application" : "adesa-careers"}
      data-site={siteTheme}
      id="open-positions"
    >
      <header>
        <Image
          src={
            subsidiary === "ADESA Energy"
              ? "/careers-assets/energy.png"
              : subsidiary === "ADESA Media"
                ? "/careers-assets/media.png"
                : "/careers-assets/holdings.webp"
          }
          alt={subsidiary || "ADESA Holdings"}
          width={100}
          height={75}
          unoptimized
        />
        <span>BUILD YOUR FUTURE WITH ADESA</span>
        <h2>
          {vacancyId ? "Make your next move." : "Find your next opportunity."}
        </h2>
        <p>{subsidiary || "ADESA Holdings and its subsidiaries"} · Careers</p>
      </header>
      {loading && <p role="status">Loading opportunities…</p>}
      {error && (
        <p role="alert" className="careers-error">
          {error}
        </p>
      )}
      {receipt ? (
        <div className="careers-receipt" role="status">
          <h3>Application received</h3>
          <p>{receipt.message}</p>
          <strong>{receipt.reference}</strong>
          <p>Your acknowledgement email has been queued.</p>
          <Link className="careers-back" href="/careers"><span aria-hidden="true">←</span>Back to careers</Link>
        </div>
      ) : vacancyId ? (
        !loading && vacancy ? (
          <>
            <Link className="careers-back" href="/careers"><span aria-hidden="true">←</span>Back to opportunities</Link>
            <article className="careers-job">
              <h3>{vacancy.title}</h3>
              <p>
                {vacancy.subsidiary} · {vacancy.location} ·{" "}
                {vacancy.employment_type}
              </p>
              {applicationsOpen && <p>
                Applications close{" "}
                {new Date(vacancy.closes_at).toLocaleString()}
              </p>}
              {[
                ["description", "About the role"],
                ["responsibilities", "Responsibilities"],
                ["requirements", "Requirements"],
                ["qualifications", "Qualifications"],
                ["experience", "Experience"],
              ].map(([key, label]) => (
                <div key={key}>
                  <h4>{label}</h4>
                  <p className="careers-prose">{vacancy[key]}</p>
                </div>
              ))}
              {vacancy.salary_min != null && (
                <p>
                  Salary: {vacancy.currency}{" "}
                  {Number(vacancy.salary_min).toLocaleString()}
                  {vacancy.salary_max != null
                    ? ` – ${Number(vacancy.salary_max).toLocaleString()}`
                    : ""}
                </p>
              )}
            </article>
            {applicationsOpen ? <form className="careers-form" onSubmit={submit}>
              <h3>Your application</h3>
              <p>
                Fields marked * are required. You do not need to create an
                account.
              </p>
              <div className="careers-grid">
                {fields.map(([key, label, type = "text", optional = false]) => (
                  <label key={key}>
                    {label}
                    {optional ? " (optional)" : " *"}
                    <input
                      type={type}
                      min={type === "number" ? "0" : undefined}
                      max={type === "number" ? "80" : undefined}
                      step={type === "number" ? ".1" : undefined}
                      required={!optional}
                      value={data[key] ?? ""}
                      maxLength={
                        key === "linkedin" || key === "portfolio" ? 500 : 254
                      }
                      onChange={(e) => put(key, e.target.value)}
                    />
                  </label>
                ))}
              </div>
              <label>
                Cover letter or suitability statement *
                <textarea
                  required
                  maxLength={15000}
                  value={data.cover_letter ?? ""}
                  onChange={(e) => put("cover_letter", e.target.value)}
                />
              </label>
              {vacancy.questions.map((q) => (
                <label key={q.id}>
                  {q.label}
                  {q.required ? " *" : " (optional)"}
                  {q.type === "TEXT" ? (
                    <textarea
                      required={q.required}
                      value={data.answers[q.id] ?? ""}
                      onChange={(e) =>
                        put("answers", {
                          ...data.answers,
                          [q.id]: e.target.value,
                        })
                      }
                    />
                  ) : (
                    <select
                      required={q.required}
                      value={data.answers[q.id] ?? ""}
                      onChange={(e) =>
                        put("answers", {
                          ...data.answers,
                          [q.id]: e.target.value,
                        })
                      }
                    >
                      <option value="">Choose an answer</option>
                      {(q.type === "YES_NO" ? ["Yes", "No"] : q.options).map(
                        (choice) => (
                          <option key={choice}>{choice}</option>
                        ),
                      )}
                    </select>
                  )}
                </label>
              ))}
              <label className="careers-upload">
                Upload CV *
                <input
                  type="file"
                  required
                  accept=".pdf,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (
                      file &&
                      (!/\.(pdf|docx)$/i.test(file.name) ||
                        file.size > vacancy.max_cv_bytes)
                    ) {
                      setError(
                        "Choose a PDF or DOCX within the stated file limit.",
                      );
                      e.target.value = "";
                      setCv(null);
                    } else {
                      setCv(file || null);
                      setError("");
                    }
                  }}
                />
                <small>
                  PDF or DOCX · Maximum{" "}
                  {Math.round(vacancy.max_cv_bytes / 1048576)} MB · Files are
                  privately stored and scanned.
                </small>
                {cv && <span>{cv.name}</span>}
              </label>
              <div className="careers-honeypot" aria-hidden="true">
                <label>
                  Leave this field empty
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={data.website_confirm ?? ""}
                    onChange={(e) => put("website_confirm", e.target.value)}
                  />
                </label>
              </div>
              <h4>Applicant privacy notice</h4>
              <p className="careers-privacy">{vacancy.privacy}</p>
              <label className="careers-consent">
                <input
                  type="checkbox"
                  required
                  checked={data.privacy_accepted}
                  onChange={(e) => put("privacy_accepted", e.target.checked)}
                />
                <span>I acknowledge the applicant privacy notice. *</span>
              </label>
              <button disabled={busy} type="submit">
                {busy ? "Submitting securely…" : "Submit application"}
              </button>
            </form> : <p role="status">Applications are not open yet.</p>}
          </>
        ) : null
      ) : (
        <>
          <div className="careers-filters">
            <label>
              Search roles
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Job title or location"
              />
            </label>
            {!subsidiary && (
              <label>
                Business
                <select value={site} onChange={(e) => setSite(e.target.value)}>
                  <option value="">Across the group</option>
                  {[
                    "ADESA Holdings",
                    "ADESA Energy",
                    "ADESA Media",
                    "ADESA Distribution",
                    "ADESA Solutions",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="careers-list">
            {vacancies.map((v) => (
              <article className="careers-job" key={v.id}>
                <small>{v.subsidiary}</small>
                <h3>{v.title}</h3>
                <p>
                  {v.location} · {v.employment_type}
                </p>
                <p>Closes {new Date(v.closes_at).toLocaleDateString()}</p>
                <Link className="careers-apply" href={`/careers/apply/${v.id}`}>
                  View role <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
          {!loading && !error && !vacancies.length && (
            <p>
              No vacancies are currently open. Please check back for new
              opportunities.
            </p>
          )}
        </>
      )}
    </section>
  );
}
