"use client";
import Image from "next/image";
import { useEffect, useRef, useState, useCallback } from "react";
import "./vendor.css";
const businessTypes = [
  "Sole proprietorship",
  "Partnership",
  "Limited company",
  "Other",
];
const payments = [
  "Cash on delivery",
  "Net 7 days",
  "Net 14 days",
  "Net 30 days",
  "Other",
];
const steps = [
  "Business Information",
  "Goods and Services",
  "Banking and Compliance",
  "Declaration and Signature",
];
const empty = {
  businessName: "",
  businessType: "",
  businessTypeOther: "",
  address: "",
  cac: "",
  tin: "",
  website: "",
  contactName: "",
  contactPosition: "",
  contactEmail: "",
  contactPhone: "",
  categories: [],
  categoryOther: "",
  description: "",
  coverage: "",
  paymentTerms: "",
  paymentOther: "",
  leadDays: "",
  warranty: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  bankFormat: "NIGERIAN",
  bankFormatDetails: "",
  conflict: "",
  conflictDetails: "",
  signatoryName: "",
  signatoryPosition: "",
  declarationDate: "",
  signatureMethod: "",
  signatureStyle: "",
  declarationAccepted: false,
  signatureConsent: false,
};
const brand = {
  HOLDINGS: {
    name: "ADESA Holdings",
    logo: "holdings.webp",
    accent: "#c49a45",
  },
  ENERGY: { name: "ADESA Energy", logo: "energy.png", accent: "#db8038" },
  MEDIA: { name: "ADESA Media", logo: "media.png", accent: "#2098b6" },
  SERVICES: { name: "ADESA Services", logo: null, accent: "#3c75bf" },
  DISTRIBUTION: {
    name: "ADESA Distribution",
    logo: "distribution.png",
    accent: "#567e79",
  },
};
const fields = {
  businessName: "Registered business name",
  businessType: "Business type",
  businessTypeOther: "Other business type",
  address: "Business address",
  cac: "CAC registration number",
  tin: "Tax Identification Number",
  website: "Website",
  contactName: "Primary contact full name",
  contactPosition: "Primary contact position",
  contactEmail: "Primary contact email address",
  contactPhone: "Primary contact phone number",
  categories: "Vendor categories",
  categoryOther: "Other vendor category",
  description: "Description of products or services",
  coverage: "Coverage area",
  paymentTerms: "Payment terms",
  paymentOther: "Other payment terms",
  leadDays: "Typical lead time in days",
  warranty: "Warranty or return policy",
  bankName: "Bank name",
  accountName: "Account name",
  accountNumber: "Account number",
  bankFormat: "Account format",
  bankFormatDetails: "Alternative account format details",
  conflict: "Conflict of interest declared",
  conflictDetails: "Conflict of interest details",
  signatoryName: "Authorised signatory",
  signatoryPosition: "Signatory position",
  declarationDate: "Declaration date",
  signatureMethod: "Signature method",
  signatureStyle: "Signature style",
};
function Field({ label, required, children, hint }) {
  return (
    <label className="vf-field">
      <span>
        {label}
        {required ? <b aria-label="required"> *</b> : <small> Optional</small>}
      </span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export default function VendorForm({ site }) {
  const identity = brand[site] || brand.HOLDINGS;
  const [context, setContext] = useState(null),
    [data, setData] = useState({ ...empty }),
    [step, setStep] = useState(0),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [receipt, setReceipt] = useState(null),
    [documents, setDocuments] = useState([]),
    [signature, setSignature] = useState(null),
    [signaturePreview, setSignaturePreview] = useState(""),
    [category, setCategory] = useState("CAC certificate");
  const form = useRef(null),
    urls = useRef([]),
    loadStarted = useRef(false);
  const api = useCallback(async (path, body) => {
    const response = await fetch(`/api/vendor/${site}/${path}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.message || "The request could not be completed.");
    return result;
  }, [site]);
  useEffect(() => {
    if (loadStarted.current) return;
    loadStarted.current = true;
    async function load() {
      try {
        const fragment = new URLSearchParams(window.location.hash.slice(1));
        const token = fragment.get("invite") || fragment.get("request");
        const result = token
          ? await api("open", { token, correction: fragment.has("request") })
          : await api("session");
        if (!token && result.invitationRequired === true) return;
        const c = result.context || result;
        setContext(c);
        if (c.prefill)
          setData({
            ...empty,
            ...c.prefill,
            declarationAccepted: false,
            signatureConsent: false,
            signatureMethod: "",
            signatureStyle: "",
          });
        setDocuments(
          (c.documents || []).filter((d) => d.category !== "SIGNATURE"),
        );
        const uploaded = (c.documents || []).find(
          (d) => d.category === "SIGNATURE",
        );
        if (uploaded) setSignature(uploaded);
        if (c.receipt) setReceipt(c.receipt);
        if (token)
          window.history.replaceState({}, "", window.location.pathname);
      } catch (e) {
        setError(
          e.message ||
            "Open a valid registration link from an ADESA administrator.",
        );
      } finally {
        setBusy(false);
      }
    }
    load();
  }, [api]);
  useEffect(() => {
    if (context) form.current?.querySelector("h2")?.focus();
  }, [step, review, context]);
  useEffect(() => {
    const tracked = urls.current;
    return () => tracked.forEach(url => URL.revokeObjectURL(url));
  }, []);
  const put = (key, value) =>
    setData((previous) => ({ ...previous, [key]: value }));
  function input(key, required = false, type = "text", hint) {
    return (
      <Field label={fields[key]} required={required} hint={hint}>
        <input
          name={key}
          type={type}
          required={required}
          {...(key === "leadDays" ? { min: 0, max: 9999, step: 1 } : {})}
          value={data[key]}
          maxLength={
            ["address", "description", "warranty", "conflictDetails"].includes(
              key,
            )
              ? 5000
              : 300
          }
          onChange={(e) => put(key, e.target.value)}
          {...(key === "accountNumber" && data.bankFormat === "NIGERIAN"
            ? { pattern: "[0-9]{10}", inputMode: "numeric", maxLength: 10 }
            : {})}
        />
      </Field>
    );
  }
  function area(key, required = false) {
    return (
      <Field label={fields[key]} required={required}>
        <textarea
          name={key}
          required={required}
          rows={4}
          value={data[key]}
          maxLength={5000}
          onChange={(e) => put(key, e.target.value)}
        />
      </Field>
    );
  }
  function select(key, options, required = false) {
    return (
      <Field label={fields[key]} required={required}>
        <select
          required={required}
          value={data[key]}
          onChange={(e) => put(key, e.target.value)}
        >
          <option value="">Select an option</option>
          {options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </Field>
    );
  }
  async function work(fn) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setStatus("");
    }
  }
  async function upload(file, kind) {
    const max = kind === "SIGNATURE" ? 2 : 10;
    if (file.size > max * 1024 * 1024)
      throw new Error(`Files must be ${max} MB or smaller.`);
    if (
      !["application/pdf", "image/png", "image/jpeg"].includes(file.type) ||
      (kind === "SIGNATURE" && !["image/png", "image/jpeg"].includes(file.type))
    )
      throw new Error(
        "Use a PDF, PNG or JPG document; signatures must be PNG or JPG.",
      );
    const start = await api("uploads", {
      category: kind,
      filename: file.name,
      mime: file.type,
      size: file.size,
    });
    let complete = false;
    try {
      for (
        let offset = 0, index = 0;
        offset < file.size;
        offset += 512 * 1024, index++
      ) {
        const bytes = new Uint8Array(
          await file.slice(offset, offset + 512 * 1024).arrayBuffer(),
        );
        let binary = "";
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        setStatus(
          `Uploading ${file.name} · ${Math.round((offset / file.size) * 100)}%`,
        );
        await api(`uploads/${start.id}/chunk`, { index, data: btoa(binary) });
      }
      await api(`uploads/${start.id}/finish`, {});
      complete = true;
      const preview = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : "";
      if (preview) urls.current.push(preview);
      return {
        id: start.id,
        filename: file.name,
        category: kind,
        ready: true,
        preview,
        size: file.size,
      };
    } finally {
      if (!complete)
        await api(`uploads/${start.id}/remove`, {}).catch(() => {});
    }
  }
  function addFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (documents.length + files.length > 10) {
      setError("Upload at most ten supporting files.");
      return;
    }
    work(async () => {
      for (const file of files) {
        const d = await upload(file, category);
        setDocuments((previous) => [...previous, d]);
      }
    });
  }
  function addSignature(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    work(async () => {
      if (signature) await api(`uploads/${signature.id}/remove`, {});
      setSignature(null);
      setSignaturePreview("");
      const d = await upload(file, "SIGNATURE");
      setSignature(d);
      setSignaturePreview(d.preview);
    });
  }
  function next() {
    setError("");
    const section = form.current.querySelector("[data-step]:not([hidden])");
    const invalid = Array.from(
      section.querySelectorAll("input,select,textarea"),
    ).find((el) => !el.checkValidity());
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    if (step === 1 && !data.categories.length) {
      setError("Select at least one vendor category.");
      return;
    }
    if (step === 2) {
      const bank = [data.bankName, data.accountName, data.accountNumber];
      if (bank.some(Boolean) && !bank.every(Boolean)) {
        setError("Provide all three bank fields or leave all three empty.");
        return;
      }
    }
    if (step === 3) {
      if (
        !data.declarationAccepted ||
        !data.signatureConsent ||
        !data.signatureMethod ||
        (data.signatureMethod === "TYPED" && !data.signatureStyle) ||
        (data.signatureMethod === "UPLOADED" && !signature)
      ) {
        setError(
          "Accept the declaration and signature consent, then select or upload your signature.",
        );
        return;
      }
      setReview(true);
    } else setStep(step + 1);
  }
  async function submit() {
    await work(async () => {
      const result = await api("submit", {
        ...data,
        formVersion: context.formVersion,
      });
      setReceipt(result);
      setReview(false);
    });
  }
  const bankProvided = Boolean(
    data.bankName || data.accountName || data.accountNumber,
  );
  return (
    <main className="vf-page" style={{ "--vf-accent": identity.accent }}>
      <header className="vf-header">
        <div className="vf-brand">
          {identity.logo ? (
            <Image unoptimized
              src={`/vendor-assets/${identity.logo}`}
              alt={identity.name}
              width="95"
              height="65"
            />
          ) : (
            <strong>
              ADESA <span>Services</span>
            </strong>
          )}
          <span>VENDOR ACQUISITION</span>
        </div>
        <span className="vf-security">
          Private registration · Secure submission
        </span>
      </header>
      <div className="vf-shell">
        <aside className="vf-intro">
          <span className="vf-kicker">BETTER PARTNERSHIPS BEGIN HERE</span>
          <h1>
            Bring your
            <br />
            business <em>closer.</em>
          </h1>
          <p>
            Introduce your business to{" "}
            {context?.subsidiaryName || identity.name}. One clear application. A
            lasting opportunity to work together.
          </p>
          <ol className="vf-steps" aria-label="Registration progress">
            {steps.map((name, i) => (
              <li
                key={name}
                className={
                  step === i && !review && !receipt
                    ? "is-current"
                    : step > i || review || receipt
                      ? "is-complete"
                      : ""
                }
                aria-current={step === i ? "step" : undefined}
              >
                <span>{i + 1}</span>
                <div>
                  <strong>{name}</strong>
                  <small>
                    {
                      [
                        "Tell us who you are",
                        "Show what you offer",
                        "Provide your credentials",
                        "Review and sign",
                      ][i]
                    }
                  </small>
                </div>
              </li>
            ))}
          </ol>
          <p className="vf-small">
            Your details are used for vendor onboarding and verification.
            Submission is not vendor approval.
          </p>
          {context?.demo && (
            <p className="vf-demo">
              LOCAL DEMONSTRATION · Fictional .test contacts, bank details and
              documents only. No live emails are sent.
            </p>
          )}
        </aside>
        <section className="vf-panel" ref={form} aria-busy={busy}>
          {error && (
            <p role="alert" className="vf-error">
              {error}
            </p>
          )}
          {status && (
            <p role="status" className="vf-upload-status">
              {status}
            </p>
          )}
          {!context ? (
            <>
              <h2 tabIndex={-1}>
                {busy
                  ? "Preparing your secure application…"
                  : "An invitation is required"}
              </h2>
              <p>
                Open the registration link shared by your ADESA administrator.
                Registration links can expire or be revoked.
              </p>
            </>
          ) : receipt ? (
            <div className="vf-confirmation">
              <div className="vf-confirm-icon" aria-hidden="true">
                ✓
              </div>
              <span className="vf-kicker">APPLICATION RECEIVED</span>
              <h2 tabIndex={-1}>
                Thank you for registering your business with ADESA.
              </h2>
              <p>
                Your vendor acquisition application has been successfully
                received and will be reviewed. You will be contacted if
                additional information is required.
              </p>
              <dl>
                <dt>Registered business</dt>
                <dd>{receipt.businessName}</dd>
                <dt>Subsidiary</dt>
                <dd>{receipt.subsidiary}</dd>
                <dt>Application reference</dt>
                <dd className="vf-reference">{receipt.reference}</dd>
                <dt>Submitted</dt>
                <dd>{new Date(receipt.submittedAt).toLocaleString()}</dd>
                <dt>Status</dt>
                <dd>{receipt.status.replaceAll("_", " ")}</dd>
              </dl>
              <p className="vf-callout">
                Submission does not constitute vendor approval. Keep your
                reference for future correspondence.
              </p>
              <p className="vf-small">
                {context.demo
                  ? "Confirmation is captured privately in the demonstration email outbox."
                  : "A confirmation email has been queued for your primary contact."}
              </p>
            </div>
          ) : (
            <>
              {context.request && (
                <div className="vf-callout">
                  <strong>Additional information requested</strong>
                  <p>{context.request}</p>
                  <small>
                    Changes create a new signed revision. The previous
                    application stays on record.
                  </small>
                </div>
              )}
              {review ? (
                <>
                  <span className="vf-kicker">ONE FINAL CHECK</span>
                  <h2 tabIndex={-1}>Review your application</h2>
                  <p>
                    Check your answers and signature carefully. Your signed
                    submission will be preserved.
                  </p>
                  <dl className="vf-review">
                    {Object.entries(fields).map(([key, label]) => (
                      <div key={key}>
                        <dt>{label}</dt>
                        <dd>
                          {Array.isArray(data[key])
                            ? data[key].join(", ")
                            : data[key] || "Not provided"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <h3>Supporting documents</h3>
                  {documents.length ? (
                    documents.map((d) => (
                      <p key={d.id}>
                        {d.category}: {d.filename}
                      </p>
                    ))
                  ) : (
                    <p>Not provided</p>
                  )}
                  <h3>Selected signature</h3>
                  {data.signatureMethod === "TYPED" ? (
                    <div
                      className={`vf-signature vf-sign-${data.signatureStyle.toLowerCase()}`}
                    >
                      {data.signatoryName}
                    </div>
                  ) : signaturePreview ? (
                    <Image unoptimized
                      className="vf-signature-image" width={600} height={200}
                      src={signaturePreview}
                      alt="Selected uploaded signature"
                    />
                  ) : (
                    <p>Uploaded signature: {signature?.filename}</p>
                  )}
                  <p className="vf-small">
                    Declaration and electronic signature consent: explicitly
                    accepted.
                  </p>
                  <div className="vf-actions">
                    <button
                      className="vf-secondary"
                      onClick={() => setReview(false)}
                      disabled={busy}
                    >
                      Back to edit
                    </button>
                    <button
                      className="vf-primary"
                      onClick={submit}
                      disabled={busy}
                    >
                      {busy ? "Submitting…" : "Submit signed application"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="vf-panel-title">
                    <span className="vf-kicker">SECTION {step + 1} OF 4</span>
                    <h2 tabIndex={-1}>{steps[step]}</h2>
                    <p>
                      Fields marked <b>*</b> are required.
                    </p>
                  </div>
                  <progress
                    max="4"
                    value={step + 1}
                    aria-label="Form progress"
                  />
                  <div data-step="0" hidden={step !== 0} className="vf-step">
                    <h3>Your business</h3>
                    {input("businessName", true)}
                    {select("businessType", businessTypes, true)}
                    {data.businessType === "Other" &&
                      input("businessTypeOther", true)}
                    {area("address", true)}
                    <div className="vf-grid">
                      {input("cac")}
                      {input("tin")}
                    </div>
                    {input("website", false, "url")}
                    <h3>Primary contact</h3>
                    {input("contactName", true)}
                    <div className="vf-grid">
                      {input(
                        "contactPhone",
                        true,
                        "tel",
                        "Include the country code, for example +234.",
                      )}
                      {input(
                        "contactEmail",
                        true,
                        "email",
                        context.demo
                          ? "Use a fictional address ending in .test."
                          : undefined,
                      )}
                    </div>
                    {input("contactPosition")}
                  </div>
                  <div data-step="1" hidden={step !== 1} className="vf-step">
                    <fieldset className="vf-category-group">
                      <legend>
                        Vendor categories <b>*</b>{" "}
                        <small>Select all that apply.</small>
                      </legend>
                      {context.categories.map((c) => (
                        <label key={c}>
                          <input
                            type="checkbox"
                            checked={data.categories.includes(c)}
                            onChange={(e) =>
                              put(
                                "categories",
                                e.target.checked
                                  ? [...data.categories, c]
                                  : data.categories.filter((v) => v !== c),
                              )
                            }
                          />
                          {c}
                        </label>
                      ))}
                    </fieldset>
                    {data.categories.includes("Other") &&
                      input("categoryOther", true)}
                    {area("description", true)}
                    {input("coverage")}
                    {select("paymentTerms", payments)}
                    {data.paymentTerms === "Other" &&
                      input("paymentOther", true)}
                    {input(
                      "leadDays",
                      false,
                      "number",
                      "Whole days, where applicable.",
                    )}
                    {area("warranty")}
                  </div>
                  <div data-step="2" hidden={step !== 2} className="vf-step">
                    <h3>
                      Banking information <small>Optional at this stage</small>
                    </h3>
                    <p className="vf-callout">
                      Bank details will be independently verified before the
                      first payment is made.
                    </p>
                    {input("bankName", bankProvided)}
                    {input("accountName", bankProvided)}
                    <Field label="Account format">
                      <select
                        value={data.bankFormat}
                        onChange={(e) => put("bankFormat", e.target.value)}
                      >
                        <option value="NIGERIAN">
                          Nigerian bank account (10 digits)
                        </option>
                        <option value="ALTERNATIVE">
                          Alternative / international account
                        </option>
                      </select>
                    </Field>
                    {input("accountNumber", bankProvided, "text")}
                    {data.bankFormat === "ALTERNATIVE" &&
                      bankProvided &&
                      input("bankFormatDetails", true)}
                    <h3>Supporting documents</h3>
                    <p>
                      Up to ten PDF, PNG or JPG files, 10 MB each. Initial
                      supporting documents are optional. The administrator may
                      request further verification documents later.
                    </p>
                    <div className="vf-upload-zone">
                      <Field label="Document category">
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                        >
                          {context.documentCategories.map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </Field>
                      <label className="vf-file-button">
                        Choose supporting files
                        <input
                          type="file"
                          accept="application/pdf,image/png,image/jpeg"
                          multiple
                          disabled={busy || documents.length >= 10}
                          onChange={addFiles}
                        />
                      </label>
                      <small>
                        Files are uploaded privately and checked before
                        submission.
                      </small>
                    </div>
                    <div className="vf-files">
                      {documents.map((d) => (
                        <div key={d.id}>
                          {d.preview && (
                            <Image unoptimized
                              src={d.preview} width={45} height={45}
                              alt={`Preview of ${d.filename}`}
                            />
                          )}
                          <div>
                            <strong>{d.filename}</strong>
                            <small>{d.category} · Uploaded privately</small>
                          </div>
                          <button
                            aria-label={`Remove ${d.filename}`}
                            disabled={busy}
                            onClick={() =>
                              work(async () => {
                                await api(`uploads/${d.id}/remove`, {});
                                setDocuments((previous) =>
                                  previous.filter((v) => v.id !== d.id),
                                );
                              })
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                    <h3>Conflict of interest</h3>
                    <fieldset className="vf-radio">
                      <legend>
                        {context.conflictQuestion} <b>*</b>
                      </legend>
                      {["No", "Yes"].map((v) => (
                        <label key={v}>
                          <input
                            type="radio"
                            name="conflict"
                            required
                            checked={data.conflict === v}
                            onChange={() => put("conflict", v)}
                          />
                          {v}
                        </label>
                      ))}
                    </fieldset>
                    {data.conflict === "Yes" && area("conflictDetails", true)}
                    <p className="vf-small">
                      A declared interest is referred for review. It does not
                      automatically disqualify your business.
                    </p>
                  </div>
                  <div data-step="3" hidden={step !== 3} className="vf-step">
                    <h3>Data protection notice</h3>
                    <p className="vf-legal">{context.privacy}</p>
                    <h3>Declaration</h3>
                    <p className="vf-legal">{context.declaration}</p>
                    <label className="vf-consent">
                      <input
                        type="checkbox"
                        required
                        checked={data.declarationAccepted}
                        onChange={(e) =>
                          put("declarationAccepted", e.target.checked)
                        }
                      />
                      I accept the declaration above. <b>*</b>
                    </label>
                    <div className="vf-grid">
                      {input("signatoryName", true)}
                      {input("signatoryPosition", true)}
                    </div>
                    {input("declarationDate", true, "date")}
                    <h3>Electronic signature consent</h3>
                    <label className="vf-consent">
                      <input
                        type="checkbox"
                        required
                        checked={data.signatureConsent}
                        onChange={(e) =>
                          put("signatureConsent", e.target.checked)
                        }
                      />
                      <span>
                        {context.consent} <b>*</b>
                      </span>
                    </label>
                    <fieldset className="vf-radio">
                      <legend>
                        Signature method <b>*</b>
                      </legend>
                      <label>
                        <input
                          type="radio"
                          name="signatureMethod"
                          checked={data.signatureMethod === "TYPED"}
                          onChange={() => put("signatureMethod", "TYPED")}
                        />
                        Type and generate
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="signatureMethod"
                          checked={data.signatureMethod === "UPLOADED"}
                          onChange={() => put("signatureMethod", "UPLOADED")}
                        />
                        Upload a signature
                      </label>
                    </fieldset>
                    {!data.signatureConsent ? (
                      <p className="vf-callout">
                        Provide your explicit signature consent above to enable
                        signature previews.
                      </p>
                    ) : data.signatureMethod === "TYPED" ? (
                      <>
                        <p>
                          Select your preferred signature style. The preview
                          updates as you edit your signatory name.
                        </p>
                        <div className="vf-signature-options">
                          {["CLASSIC", "FLOW", "BOLD"].map((style) => (
                            <button
                              type="button"
                              key={style}
                              aria-pressed={data.signatureStyle === style}
                              className={
                                data.signatureStyle === style ? "selected" : ""
                              }
                              onClick={() => put("signatureStyle", style)}
                            >
                              <span
                                className={`vf-signature vf-sign-${style.toLowerCase()}`}
                              >
                                {data.signatoryName || "Your name"}
                              </span>
                              <small>
                                {style === "CLASSIC"
                                  ? "Classic script"
                                  : style === "FLOW"
                                    ? "Flowing script"
                                    : "Bold flourish"}
                              </small>
                            </button>
                          ))}
                        </div>
                        <p className="vf-small">
                          This is a visual representation of your typed name,
                          not a verified handwritten signature.
                        </p>
                      </>
                    ) : data.signatureMethod === "UPLOADED" ? (
                      <div className="vf-upload-zone">
                        <label className="vf-file-button">
                          Choose PNG or JPG signature
                          <input
                            type="file"
                            accept="image/png,image/jpeg"
                            disabled={busy}
                            onChange={addSignature}
                          />
                        </label>
                        <small>
                          Maximum 2 MB. Your original proportions are preserved.
                        </small>
                        {signaturePreview && (
                          <Image unoptimized
                            src={signaturePreview}
                            alt="Uploaded signature preview"
                            className="vf-signature-image" width={600} height={200}
                          />
                        )}
                        {signature && (
                          <>
                            <p>{signature.filename}</p>
                            <button
                              disabled={busy}
                              onClick={() =>
                                work(async () => {
                                  await api(
                                    `uploads/${signature.id}/remove`,
                                    {},
                                  );
                                  setSignature(null);
                                  setSignaturePreview("");
                                })
                              }
                            >
                              Remove signature
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <div className="vf-actions">
                    {step > 0 && (
                      <button
                        className="vf-secondary"
                        disabled={busy}
                        onClick={() => setStep(step - 1)}
                      >
                        Back
                      </button>
                    )}
                    <button
                      className="vf-primary"
                      disabled={busy}
                      onClick={next}
                    >
                      {busy
                        ? "Please wait…"
                        : step === 3
                          ? "Review application"
                          : "Continue"}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
      <footer className="vf-footer">
        {identity.name} · Vendor Acquisition{" "}
        <span>Information submitted here is confidential.</span>
      </footer>
    </main>
  );
}
