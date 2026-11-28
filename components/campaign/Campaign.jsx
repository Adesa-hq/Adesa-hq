"use client";
import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  RotateCw,
  Layers,
  Sparkles,
  Brain,
  Volume2,
  VolumeX,
  Flame,
  Radio,
  Wrench,
  Building2,
  Zap,
  Megaphone,
  Clock,
  Gift,
  ShieldCheck,
  Download,
} from "lucide-react";
import { wheelRotation, wrapLabel } from "@/lib/campaign/wheel.mjs";
import "./campaign.css";
const games = [
  [
    "SPIN",
    "Spin & Win",
    "Test your luck. Spin the wheel for an approved ADESA reward.",
    RotateCw,
  ],
  [
    "MATCH",
    "Match & Win",
    "Test your memory. Find six pairs in 60 seconds.",
    Layers,
  ],
  [
    "SCRATCH",
    "Scratch & Win",
    "Reveal your surprise beneath a silver scratch card.",
    Sparkles,
  ],
  [
    "TRIVIA",
    "ADESA Trivia",
    "Test your knowledge. Five questions, one minute.",
    Brain,
  ],
];
const faces = [Flame, Radio, Wrench, Building2, Zap, Megaphone];
const colours = ["#e5b94e", "#62c5e9", "#f18c53", "#9bc6b6", "#c6bcf3"];
const businessNames = {
  ENERGY: "ADESA Energy",
  MEDIA: "ADESA Media",
  SERVICES: "ADESA Solutions",
  GENERAL: "ADESA",
};
async function api(path, body) {
  const response = await fetch(`/api/campaign/${path}`, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || "Please try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}
function Confetti() {
  return (
    <div className="pc-confetti" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colours[i % 5],
            animationDelay: `${(i % 8) * 0.08}s`,
            "--drift": `${i % 2 ? 80 : -80}px`,
          }}
        />
      ))}
    </div>
  );
}
function Wheel({ attempt, voucher, onDone, sound }) {
  const [spinning, setSpinning] = useState(false);
  const timer = useRef();
  const ticks = useRef();
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearInterval(ticks.current);
    },
    [],
  );
  const prizes = attempt.wheel;
  const selected = prizes.findIndex((p) => p.id === voucher.prize_id);
  function spin() {
    if (spinning) return;
    setSpinning(true);
    if (sound) ticks.current = setInterval(() => sound(600, 0.025), 180);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    timer.current = setTimeout(
      () => {
        clearInterval(ticks.current);
        onDone();
      },
      reduced ? 100 : 6200,
    );
  }
  const angle = 360 / prizes.length;
  return (
    <div className="pc-wheel-stage">
      <div className="pc-pointer" aria-label="Prize pointer" />
      <svg
        className={`pc-wheel ${spinning ? "is-spinning" : ""}`}
        viewBox="0 0 600 600"
        role="img"
        aria-label="Prize wheel. The full reward list is below."
        style={{
          transform: `rotate(${spinning ? wheelRotation(selected, prizes.length) : 0}deg)`,
        }}
      >
        {prizes.map((p, i) => {
          const start = ((i * angle - 90) * Math.PI) / 180,
            end = (((i + 1) * angle - 90) * Math.PI) / 180;
          const lines = wrapLabel(p.name, 16);
          return (
            <g key={p.id}>
              {prizes.length === 1 ? (
                <circle
                  cx="300"
                  cy="300"
                  r="283"
                  fill={colours[0]}
                  stroke="#081827"
                  strokeWidth="4"
                />
              ) : (
                <path
                  d={`M300 300 L${300 + 283 * Math.cos(start)} ${300 + 283 * Math.sin(start)} A283 283 0 ${angle > 180 ? 1 : 0} 1 ${300 + 283 * Math.cos(end)} ${300 + 283 * Math.sin(end)} Z`}
                  fill={colours[i % 5]}
                  stroke="#081827"
                  strokeWidth="4"
                />
              )}
              <g transform={`rotate(${(i + 0.5) * angle} 300 300)`}>
                <text
                  x="300"
                  y={85 + (6 - lines.length) * 5}
                  textAnchor="middle"
                  fill="#071523"
                  fontSize="24"
                  fontWeight="700"
                >
                  {lines.map((line, n) => (
                    <tspan key={n} x="300" dy={n ? 25 : 0}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            </g>
          );
        })}
        <circle
          cx="300"
          cy="300"
          r="62"
          fill="#071523"
          stroke="#edcb75"
          strokeWidth="5"
        />
        <text
          x="300"
          y="306"
          textAnchor="middle"
          fill="#fff"
          fontSize="21"
          fontWeight="800"
        >
          ADESA
        </text>
      </svg>
      <button className="pc-primary" disabled={spinning} onClick={spin}>
        {spinning ? "Finding your moment…" : "Spin the wheel"}{" "}
        <RotateCw size={18} />
      </button>
      <p className="pc-fine">
        Your reward is securely assigned before the wheel spins. Each segment
        shows an available reward; category weights determine the draw.
      </p>
      <details>
        <summary>Read all wheel rewards</summary>
        <ul>
          {prizes.map((p) => (
            <li key={p.id}>{p.name}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
function Scratch({ voucher, onDone }) {
  const canvas = useRef(null),
    drawing = useRef(false),
    strokes = useRef(0);
  useEffect(() => {
    const c = canvas.current,
      ctx = c.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 600, 250);
    gradient.addColorStop(0, "#a8b4be");
    gradient.addColorStop(0.3, "#f1f5f7");
    gradient.addColorStop(0.55, "#8a99a6");
    gradient.addColorStop(0.8, "#e0e7eb");
    gradient.addColorStop(1, "#a3afba");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 600, 280);
    ctx.fillStyle = "#263b4d";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ADESA · SCRATCH & WIN", 300, 125);
    ctx.font = "16px sans-serif";
    ctx.fillText("Scratch to reveal your reward", 300, 163);
  }, []);
  function scratch(e) {
    if (!drawing.current) return;
    const c = canvas.current,
      rect = c.getBoundingClientRect(),
      ctx = c.getContext("2d");
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(
      ((e.clientX - rect.left) * 600) / rect.width,
      ((e.clientY - rect.top) * 280) / rect.height,
      27,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    if (++strokes.current % 8 === 0) {
      const pixels = ctx.getImageData(0, 0, 600, 280).data;
      let clear = 0;
      for (let i = 3; i < pixels.length; i += 64) if (pixels[i] === 0) clear++;
      if (clear / (pixels.length / 64) > 0.45) onDone();
    }
  }
  return (
    <>
      <div className="pc-scratch">
        <div>
          <Gift size={28} />
          <h3>{voucher.reward.name}</h3>
          <p>Something good starts here.</p>
        </div>
        <canvas
          ref={canvas}
          width="600"
          height="280"
          aria-label="Scratchable silver coating. Use the reveal button for a keyboard alternative."
          onPointerDown={(e) => {
            drawing.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratch(e);
          }}
          onPointerMove={scratch}
          onPointerUp={() => {
            drawing.current = false;
          }}
          onPointerCancel={() => {
            drawing.current = false;
          }}
        />
      </div>
      <button className="pc-primary" onClick={onDone}>
        Reveal my reward <Sparkles size={18} />
      </button>
    </>
  );
}
function Voucher({ voucher, demo, celebrating }) {
  const reward = voucher.reward;
  return (
    <section className="pc-voucher" aria-label="Your reward">
      {celebrating && <Confetti />}
      <span className="pc-eyebrow">
        {demo ? "DEMONSTRATION REWARD" : "YOUR ADESA REWARD"}
      </span>
      <h2 tabIndex={-1}>Congratulations!</h2>
      <div className="pc-ticket">
        <div className="pc-ticket-head">
          <strong>ADESA</strong>
          <span>
            {reward.business === "GENERAL"
              ? "EVENT COLLECTION"
              : businessNames[reward.business]}
          </span>
        </div>
        <h3>{reward.name}</h3>
        {reward.value_ngn && (
          <p className="pc-value">
            NGN {Number(reward.value_ngn).toLocaleString()}
          </p>
        )}
        <p>
          Issued to <strong>{reward.participantName}</strong>
        </p>
        <div className="pc-code">{voucher.code}</div>
        <div className="pc-dates">
          <span>Issued {new Date(voucher.issued_at).toLocaleDateString()}</span>
          <span>
            Expires {new Date(voucher.expires_at).toLocaleDateString()}
          </span>
        </div>
        <p>{reward.instructions}</p>
        <small>{reward.terms}</small>
        {voucher.redeemed_at && (
          <p>Redeemed {new Date(voucher.redeemed_at).toLocaleDateString()}</p>
        )}
      </div>
      <p>
        {demo
          ? "Your email is captured in the local HQ–Home message preview. Nothing is sent."
          : "Your confirmation is queued for email delivery. Keep this code and your registered details for redemption."}
      </p>
      <button className="pc-secondary" onClick={() => window.print()}>
        <Download size={17} /> Save or print reward
      </button>
    </section>
  );
}
export default function Campaign({ slug }) {
  const [event, setEvent] = useState(null),
    [state, setState] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [recovery, setRecovery] = useState(false),
    [notice, setNotice] = useState(""),
    [soundEnabled, setSoundEnabled] = useState(false),
    [reveal, setReveal] = useState(null),
    [clock, setClock] = useState(() => Date.now()),
    [offset, setOffset] = useState(0),
    [celebrate, setCelebrate] = useState(false);
  const audio = useRef(null),
    actionLock = useRef(false),
    panel = useRef(null);
  const update = useCallback(
    (data) => {
      if (data.event && data.event.slug !== slug) {
        setState(null);
        return;
      }
      setState(data);
      if (data.serverTime) setOffset(Date.parse(data.serverTime) - Date.now());
    },
    [slug],
  );
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const ev = await api(`event/${slug}`);
        if (!active) return;
        setEvent(ev);
        const token = new URLSearchParams(window.location.search).get(
          "recover",
        );
        if (token) {
          await api("recover", { token });
          const url = new URL(window.location.href);
          url.searchParams.delete("recover");
          window.history.replaceState({}, "", url.pathname + url.search);
        }
        try {
          const data = await api("state");
          if (
            !token &&
            data.event?.slug === slug &&
            data.attempt?.status === "AWARDED"
          ) {
            // A shared stand device returns to registration after a completed game.
            // Only the browser cookie is cleared; registrations, attempts and rewards remain in the database.
            await api("session/clear", {});
            if (active) {
              setState(null);
              setNotice(
                "Ready for the next participant. Each email address and phone number can register only once per event.",
              );
            }
          } else if (active) update(data);
        } catch (e) {
          if (e.status !== 401) throw e;
        }
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setBusy(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, update]);
  const attempt = state?.attempt;
  const participantId = state?.participant?.id;
  useEffect(() => {
    if (participantId) panel.current?.querySelector("h2")?.focus();
  }, [participantId, attempt?.id, attempt?.status, reveal]);
  useEffect(() => {
    if (attempt?.status !== "PLAYING") return;
    const timer = setInterval(() => setClock(Date.now()), 250);
    const sync = setInterval(() => {
      if (!actionLock.current)
        api("state")
          .then(update)
          .catch(() => {});
    }, 2500);
    return () => {
      clearInterval(timer);
      clearInterval(sync);
    };
  }, [attempt?.status, update]);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  function sound(freq = 850, duration = 0.12) {
    if (!soundEnabled) return;
    try {
      audio.current ??= new (
        window.AudioContext || window.webkitAudioContext
      )();
      audio.current.resume();
      const osc = audio.current.createOscillator(),
        gain = audio.current.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.035, audio.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.current.currentTime + duration,
      );
      osc.connect(gain);
      gain.connect(audio.current.destination);
      osc.start();
      osc.stop(audio.current.currentTime + duration);
    } catch {
      /* Sound remains optional. */
    }
  }
  async function run(work) {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e.message);
      try {
        update(await api("state"));
      } catch {}
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }
  async function register(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await run(async () => {
      await api(`event/${slug}/register`, {
        ...Object.fromEntries(form),
        termsVersion: event.termsVersion,
        termsAccepted: form.has("termsAccepted"),
        marketingConsent: form.has("marketingConsent"),
      });
      update(await api("state"));
    });
  }
  async function start(game) {
    await run(async () => {
      const data = await api("begin", { game });
      setReveal(
        ["SPIN", "SCRATCH"].includes(data.attempt.game)
          ? data.attempt.id
          : null,
      );
      update(data);
    });
  }
  async function action(body) {
    await run(async () => {
      const data = await api("action", { ...body, sequence: attempt.sequence });
      if (attempt.game === "MATCH" && data.attempt.pairs > attempt.pairs)
        sound(950);
      else if (attempt.game === "MATCH" && data.attempt.moves > attempt.moves)
        sound(230);
      if (data.attempt.status === "CHOOSING") {
        setCelebrate(true);
        sound(1100, 0.3);
      }
      update(data);
    });
  }
  function done() {
    setReveal(null);
    setCelebrate(true);
    sound(1100, 0.3);
  }
  const seconds = attempt
    ? Math.max(
        0,
        Math.ceil((Date.parse(attempt.deadline) - clock - offset) / 1000),
      )
    : 60;
  const isOpen =
    event?.active &&
    event?.approved &&
    clock >= Date.parse(event.starts_at) &&
    clock < Date.parse(event.ends_at);
  return (
    <main className="pc-root">
      <header className="pc-header">
        <Link href="/" aria-label="ADESA home">
          <Image
            src="/assets/adesa/logos/adesa_hq_emblem.webp"
            alt="ADESA HQ"
            width="106"
            height="68"
          />
        </Link>
        <span>PLAY · CONNECT · WIN</span>
        <button
          className="pc-icon-button"
          aria-label={
            soundEnabled ? "Mute sound effects" : "Enable sound effects"
          }
          aria-pressed={soundEnabled}
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? <Volume2 size={21} /> : <VolumeX size={21} />}
        </button>
      </header>
      <div className="pc-orb pc-orb-one" />
      <div className="pc-orb pc-orb-two" />
      <div className="pc-shell">
        <aside className="pc-intro">
          <span className="pc-eyebrow">
            A LITTLE PLAY. A WORLD OF POSSIBILITY.
          </span>
          <h1>
            Play, Connect
            <br />& <em>Win!</em>
          </h1>
          <p>
            Fill in the form below to participate in our exciting games and
            stand a chance to win amazing prizes from ADESA.
          </p>
          <div className="pc-businesses">
            <span>
              <Flame size={17} /> ENERGY
            </span>
            <span>
              <Radio size={17} /> MEDIA
            </span>
            <span>
              <Wrench size={17} /> SOLUTIONS
            </span>
          </div>
          <div className="pc-promise">
            <ShieldCheck size={23} />
            <p>
              One official attempt. Real connections.
              <br />
              <strong>Your next opportunity starts here.</strong>
            </p>
          </div>
          {event?.demo && (
            <div className="pc-demo">
              LOCAL DEMO · Synthetic .test emails only. Sample rewards have no
              real value. Emails are previewed, never sent.
            </div>
          )}
        </aside>
        <section className="pc-panel" aria-busy={busy} ref={panel}>
          <div aria-live="polite">
            {error && (
              <p role="alert" className="pc-error">
                {error}
              </p>
            )}
            {notice && <p className="pc-notice">{notice}</p>}
          </div>
          {!event ? (
            <p>
              {busy
                ? "Preparing your ADESA experience…"
                : "The campaign could not be loaded."}
            </p>
          ) : !state ? (
            <>
              <div className="pc-panel-heading">
                <span className="pc-step">01 / JOIN THE EXPERIENCE</span>
                <h2 tabIndex={-1}>
                  {recovery
                    ? "Welcome back."
                    : "Your winning moment starts here."}
                </h2>
                <p>
                  {recovery
                    ? "Restore your existing registration securely."
                    : event.name}
                </p>
              </div>
              {!isOpen && !recovery ? (
                <p className="pc-notice">
                  Registration is currently closed. Please check with the ADESA
                  team.
                </p>
              ) : recovery ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    run(async () => {
                      const result = await api(`event/${slug}/recovery`, data);
                      setNotice(result.message);
                    });
                  }}
                  className="pc-form"
                >
                  <label>
                    Email address
                    <input
                      required
                      name="email"
                      type="email"
                      autoComplete="email"
                    />
                  </label>
                  <label>
                    Registered phone number
                    <input
                      required
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+234…"
                    />
                  </label>
                  <button className="pc-primary" disabled={busy}>
                    Email my recovery link <ArrowRight size={18} />
                  </button>
                </form>
              ) : (
                <form onSubmit={register} className="pc-form">
                  <label>
                    Full name
                    <input
                      required
                      name="fullName"
                      autoComplete="name"
                      maxLength="120"
                      placeholder="Your full name"
                    />
                  </label>
                  <div className="pc-fields">
                    <label>
                      Email address
                      <input
                        required
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength="254"
                        placeholder={
                          event.demo ? "you@example.test" : "you@company.com"
                        }
                      />
                    </label>
                    <label>
                      Phone number
                      <input
                        required
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength="40"
                        placeholder="+234…"
                      />
                    </label>
                  </div>
                  <div className="pc-fields">
                    <label>
                      Company <small>optional</small>
                      <input
                        name="company"
                        autoComplete="organization"
                        maxLength="160"
                      />
                    </label>
                    <label>
                      Industry <small>optional</small>
                      <input name="industry" maxLength="120" />
                    </label>
                  </div>
                  <label>
                    Business of interest
                    <select name="interest" defaultValue="ALL">
                      <option value="ALL">All participating businesses</option>
                      <option value="ENERGY">ADESA Energy</option>
                      <option value="MEDIA">ADESA Media</option>
                      <option value="SERVICES">{businessNames.SERVICES}</option>
                    </select>
                  </label>
                  <details className="pc-terms">
                    <summary>Participation terms & privacy notice</summary>
                    <p>{event.terms}</p>
                    <p>{event.inventoryPolicy}</p>
                  </details>
                  <label className="pc-checkbox">
                    <input type="checkbox" name="termsAccepted" required />I
                    accept the participation terms and privacy notice.
                  </label>
                  <label className="pc-checkbox">
                    <input type="checkbox" name="marketingConsent" />I would
                    like to receive future ADESA offers and updates.{" "}
                    <small>Optional.</small>
                  </label>
                  <button className="pc-primary" disabled={busy}>
                    {busy ? "Registering…" : "Register & Play"}{" "}
                    <ArrowRight size={18} />
                  </button>
                </form>
              )}
              <button
                className="pc-text-button"
                onClick={() => {
                  setRecovery(!recovery);
                  setNotice("");
                  setError("");
                }}
              >
                {recovery
                  ? "Back to registration"
                  : "Already registered? Resume your attempt"}
              </button>
            </>
          ) : !attempt ? (
            <>
              <span className="pc-step">02 / CHOOSE YOUR GAME</span>
              <h2 tabIndex={-1}>
                Make your move, {state.participant.full_name.split(" ")[0]}.
              </h2>
              <p>
                You have one official attempt across all games. Choose your
                favourite.
              </p>
              <div className="pc-game-grid">
                {games
                  .filter((g) => event.games.includes(g[0]))
                  .map(([id, name, desc, Icon], i) => (
                    <button
                      className={`pc-game-card pc-game-${i}`}
                      key={id}
                      disabled={busy || !isOpen}
                      onClick={() => start(id)}
                    >
                      <span className="pc-game-art">
                        <Icon size={46} strokeWidth="1.4" />
                      </span>
                      <strong>{name}</strong>
                      <p>{desc}</p>
                      <span className="pc-game-play">
                        Play <ArrowRight size={17} />
                      </span>
                    </button>
                  ))}
              </div>
              {!isOpen && <p>Game entry is closed for this event.</p>}
            </>
          ) : state.voucher && reveal !== attempt.id ? (
            <Voucher
              voucher={state.voucher}
              demo={event.demo}
              celebrating={celebrate}
            />
          ) : reveal === attempt.id && attempt.game === "SPIN" ? (
            <>
              <span className="pc-step">03 / SPIN & WIN</span>
              <h2 tabIndex={-1}>Give possibility a spin.</h2>
              <Wheel
                attempt={attempt}
                voucher={state.voucher}
                onDone={done}
                sound={soundEnabled ? sound : null}
              />
            </>
          ) : reveal === attempt.id && attempt.game === "SCRATCH" ? (
            <>
              <span className="pc-step">03 / SCRATCH & WIN</span>
              <h2 tabIndex={-1}>A little scratch. A lovely surprise.</h2>
              <Scratch voucher={state.voucher} onDone={done} />
            </>
          ) : attempt.status === "CHOOSING" ? (
            <>
              {celebrate && <Confetti />}
              <span className="pc-step">04 / YOUR REWARD</span>
              <h2 tabIndex={-1}>
                {attempt.game === "TRIVIA"
                  ? `${attempt.score} out of 5. Well played!`
                  : `${attempt.pairs} pairs in ${attempt.moves} moves.`}
              </h2>
              <p>
                Earned category: <strong>{attempt.tier}</strong>. Select an
                available reward.
              </p>
              <p className="pc-fine">{state.availabilityNotice}</p>
              <div className="pc-reward-list">
                {state.choices.map((p) => (
                  <button
                    key={p.id}
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        update(await api("choose", { prizeId: p.id }));
                        setCelebrate(true);
                      })
                    }
                  >
                    <span>
                      {businessNames[p.business]} · {p.category}
                    </span>
                    <strong>{p.name}</strong>
                    <ArrowRight size={18} />
                  </button>
                ))}
              </div>
              {!state.choices.length && (
                <p role="status">
                  Approved rewards are currently exhausted. Your result is
                  saved. Ask the ADESA team to review availability, then refresh
                  this page.
                </p>
              )}
            </>
          ) : (
            <>
              <div className="pc-game-heading">
                <span className="pc-step">
                  03 /{" "}
                  {attempt.game === "MATCH" ? "MATCH & WIN" : "ADESA TRIVIA"}
                </span>
                <span className={`pc-timer ${seconds < 15 ? "is-urgent" : ""}`}>
                  <Clock size={17} />
                  {seconds}s
                </span>
              </div>
              {attempt.game === "MATCH" ? (
                <>
                  <h2 tabIndex={-1}>Find your connections.</h2>
                  <div className="pc-score">
                    <span>{attempt.pairs} / 6 pairs</span>
                    <span>{attempt.moves} moves</span>
                  </div>
                  <div className="pc-memory">
                    {attempt.faces.map((face, i) => {
                      const wrongClosed =
                        attempt.lockUntil > 0 &&
                        clock + offset >= attempt.lockUntil &&
                        !attempt.matched.includes(i) &&
                        attempt.faces.filter(
                          (f, j) => f !== null && !attempt.matched.includes(j),
                        ).length === 2;
                      const Icon =
                        face === null || wrongClosed ? null : faces[face];
                      return (
                        <button
                          key={i}
                          className={`pc-tile ${Icon ? "is-open" : ""} ${attempt.matched.includes(i) ? "is-matched" : ""}`}
                          disabled={
                            busy ||
                            seconds === 0 ||
                            attempt.matched.includes(i) ||
                            (face !== null && !wrongClosed) ||
                            clock + offset < attempt.lockUntil
                          }
                          aria-label={`Tile ${i + 1}${Icon ? `, ${["Energy gas", "Media broadcasting", "Solutions tools", "Built environment", "Energy power", "Media campaigns"][face]}` : ", closed"}`}
                          onClick={() => action({ type: "flip", index: i })}
                        >
                          <span className="pc-tile-back">
                            ADESA
                            <Layers size={22} />
                          </span>
                          <span className="pc-tile-front">
                            {Icon && <Icon size={35} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="pc-score">
                    <span>
                      Question {Math.min(attempt.answered + 1, 5)} of 5
                    </span>
                    <span>Make your knowledge count.</span>
                  </div>
                  <progress
                    value={attempt.answered}
                    max="5"
                    aria-label="Trivia progress"
                  />
                  <h2 tabIndex={-1} className="pc-question">
                    {attempt.question?.text}
                  </h2>
                  <div className="pc-answers">
                    {attempt.question?.options.map((option, i) => (
                      <button
                        key={`${attempt.answered}-${i}`}
                        disabled={busy || seconds === 0}
                        onClick={() => action({ type: "answer", option: i })}
                      >
                        <span>{String.fromCharCode(65 + i)}</span>
                        {option}
                        <ArrowRight size={16} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {seconds === 0 && (
                <p role="status">Time’s up. Saving your result…</p>
              )}
              <p className="pc-fine">
                Your progress is saved on the server. The timer continues if you
                close or refresh this page.
              </p>
            </>
          )}
        </section>
      </div>
      <footer className="pc-footer">
        <span>ADESA · Building lasting connections.</span>
        <Link href={`/play/${slug}/qr`}>Event QR code</Link>
        <Link href="/">
          Explore our group <ArrowRight size={15} />
        </Link>
      </footer>
    </main>
  );
}
