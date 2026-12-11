import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, ArrowUpRight, Check, Send } from "lucide-react";
import { EMAIL } from "../config/contact";
import "./FooterSection.css";

export default function FooterSection() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const successTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (successTimerRef.current !== null) window.clearTimeout(successTimerRef.current);
    if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = message.trim();
    if (!body || sending || sent) {
      if (!body) inputRef.current?.focus();
      return;
    }

    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: EMAIL,
      su: "Portfolio enquiry",
      body,
    });

    window.open(`https://mail.google.com/mail/?${params.toString()}`, "_blank", "noopener,noreferrer");

    setSending(true);
    successTimerRef.current = window.setTimeout(() => {
      setSending(false);
      setSent(true);
    }, 620);

    resetTimerRef.current = window.setTimeout(() => {
      setSent(false);
      setMessage("");
      successTimerRef.current = null;
      resetTimerRef.current = null;
    }, 2520);
  };

  const formClassName = [
    "footer-message",
    sending ? "is-sending" : "",
    sent ? "sent" : "",
  ].filter(Boolean).join(" ");

  return (
    <footer className="footer-section" id="footer">
      <div className="footer-section__inner section-shell">
        <a className="footer-section__brand" href="#home" aria-label="Rudraksh — home">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="20.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <circle cx="24" cy="3.6" r="3.7" fill="currentColor" />
            <text x="24" y="30.2" textAnchor="middle" fontSize="16.5" letterSpacing=".5">R</text>
          </svg>
          <span>Rudraksh</span>
        </a>

        <h2>Build your next project with me</h2>

        <form className={formClassName} onSubmit={handleSubmit}>
          <span className="footer-message__flight-plane" aria-hidden="true">
            <Send />
          </span>
          <input
            ref={inputRef}
            className="footer-message__input"
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write a message..."
            aria-label="Write a message"
            disabled={sending || sent}
          />
          <button className="footer-message__button" type="submit" aria-label="Send message">
            <Send className="footer-message__plane" aria-hidden="true" />
            <Check className="footer-message__check" aria-hidden="true" />
          </button>
        </form>

        <div className="footer-section__grid">
          <div className="footer-section__column">
            <p className="mono">Elsewhere</p>
            <div className="footer-section__links">
              <a href="https://github.com/Rudy2312" target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>
              <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight /></a>
              <a href={`mailto:${EMAIL}`}>{EMAIL} <ArrowUpRight /></a>
            </div>
          </div>
          <div className="footer-section__column">
            <p className="mono">Portfolio</p>
            <div className="footer-section__links">
              <a href="#about">About</a>
              <a href="#work">Work</a>
              <a href="#research">Journey</a>
            </div>
          </div>
        </div>

        <div className="footer-section__bottom">
          <p className="mono">© 2026 Rudraksh</p>
          <a className="mono" href="#home">Back to top <ArrowUp /></a>
        </div>
      </div>
    </footer>
  );
}
