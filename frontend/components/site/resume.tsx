"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, Eye, FileText, Loader2, Mail, X } from "lucide-react";
import type { SiteContent } from "@/lib/types";
import { setScrollLocked } from "./chrome";
import { EASE, Magnetic, Reveal, SectionHeading, TiltCard } from "./primitives";

type Props = {
  hero: SiteContent["hero"];
  experience: SiteContent["experience"];
  education: SiteContent["education"];
  skills: SiteContent["skills"];
  contact: SiteContent["contact"];
};

/** Resume section: a document-style preview, an in-page PDF viewer and a real download. */
export function Resume({ hero, experience, education, skills, contact }: Props) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const url = hero.resumeUrl?.trim();
  const name = `${hero.firstName ?? ""} ${hero.lastName ?? ""}`.trim();
  const fileName = `${name.replace(/\s+/g, "-") || "Resume"}-Resume.pdf`;

  function view() {
    if (!url) return;
    // Phones render embedded PDFs badly (often first page only), so hand them to the native viewer.
    if (window.matchMedia("(max-width: 767px), (pointer: coarse)").matches) {
      window.open(url, "_blank", "noopener");
      return;
    }
    setOpen(true);
  }

  async function download() {
    if (!url) return;
    setDownloading(true);
    try {
      // A blob keeps the friendly filename; the download attribute alone is ignored cross-origin.
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const href = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement("a"), { href, download: fileName });
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      window.open(url, "_blank", "noopener");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section id="resume" className="relative z-10 py-28 sm:py-36">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <SectionHeading
            kicker="Resume"
            heading="Everything on one page."
            subheading="Experience, education and skills in a single document, ready to read here or keep for later."
          />

          <Reveal delay={0.15}>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              {url ? (
                <>
                  <Magnetic>
                    <button
                      type="button"
                      onClick={view}
                      data-cursor
                      className="group relative flex items-center gap-3 overflow-hidden rounded-xl bg-[var(--accent)] px-7 py-4 text-sm font-semibold tracking-wide text-white accent-glow"
                    >
                      <Eye className="relative z-10 h-4 w-4" />
                      <span className="relative z-10">View resume</span>
                      <span className="absolute inset-0 -translate-x-full bg-white/25 transition-transform duration-500 group-hover:translate-x-full" />
                    </button>
                  </Magnetic>
                  <Magnetic>
                    <button
                      type="button"
                      onClick={download}
                      disabled={downloading}
                      data-cursor
                      className="flex items-center gap-3 rounded-xl border border-white/15 px-7 py-4 text-sm font-semibold tracking-wide text-white transition-colors duration-300 hover:border-white/40 hover:bg-white/[0.05] disabled:opacity-60"
                    >
                      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      Download PDF
                    </button>
                  </Magnetic>
                </>
              ) : (
                <Magnetic>
                  <a
                    href="#contact"
                    data-cursor
                    className="flex items-center gap-3 rounded-xl bg-[var(--accent)] px-7 py-4 text-sm font-semibold tracking-wide text-white accent-glow"
                  >
                    <Mail className="h-4 w-4" />
                    Request my resume
                  </a>
                </Magnetic>
              )}
            </div>
          </Reveal>

          <Reveal delay={0.22}>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.05]">
              {[
                ["Format", "PDF"],
                ["Roles", String(experience.items?.length ?? 0)],
                ["Skills", String(new Set(skills.groups?.flatMap((g) => g.items.map((i) => i.name)) ?? []).size)],
              ].map(([label, value]) => (
                <div key={label} className="bg-ink-soft/90 px-4 py-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.22em] text-mute">{label}</dt>
                  <dd className="mt-1 font-display text-xl text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="group mx-auto w-full max-w-[520px] [perspective:1400px]">
            <TiltCard max={5} className="rounded-[6px]">
              <Paper hero={hero} experience={experience} education={education} skills={skills} contact={contact} name={name} />
              {url ? (
                <button
                  type="button"
                  onClick={view}
                  aria-label="Open full resume"
                  data-cursor
                  className="absolute inset-0 z-30 grid place-items-center rounded-[6px] bg-black/0 transition-colors duration-500 hover:bg-black/35 focus-visible:bg-black/35 focus-visible:outline-none"
                >
                  <span className="flex translate-y-2 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 opacity-0 shadow-xl transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <Eye className="h-4 w-4" /> Open full resume
                  </span>
                </button>
              ) : null}
            </TiltCard>
          </div>
        </Reveal>
      </div>

      <ResumeViewer
        open={open}
        url={url}
        fileName={fileName}
        downloading={downloading}
        onDownload={download}
        onClose={close}
      />
    </section>
  );
}

/** A miniature, always-light sheet laid out like a printed resume. */
function Paper({ hero, experience, education, skills, contact, name }: Props & { name: string }) {
  const role = hero.roleRotation?.[0] || hero.kicker;
  const jobs = (experience.items ?? []).slice(0, 3);
  const school = education.items?.[0];
  const skillNames = Array.from(new Set(skills.groups?.flatMap((g) => g.items.map((i) => i.name)) ?? [])).slice(0, 12);
  const contactLine = [contact.email, contact.phone, contact.location || hero.location].filter(Boolean);

  return (
    <div
      className="relative aspect-[1/1.294] w-full overflow-hidden rounded-[6px] p-[7%] shadow-[0_40px_120px_-30px_rgba(0,0,0,.85),0_0_0_1px_rgba(255,255,255,.06)] transition-transform duration-500 group-hover:-translate-y-1"
      style={{ background: "#fbfaf7", color: "#1b1b1f" }}
    >
      <div className="absolute inset-x-0 top-0 h-[5px]" style={{ background: "var(--accent)" }} />

      <header className="border-b pb-[4%]" style={{ borderColor: "#e4e2dc" }}>
        <h3 className="font-display text-[clamp(1.4rem,4.2vw,2.15rem)] uppercase leading-none tracking-tight">{name}</h3>
        {role ? (
          <p className="mt-2 font-mono text-[clamp(.5rem,1.3vw,.68rem)] uppercase tracking-[0.22em]" style={{ color: "var(--accent)" }}>
            {role}
          </p>
        ) : null}
        {contactLine.length ? (
          <p className="mt-2 truncate text-[clamp(.45rem,1.15vw,.62rem)]" style={{ color: "#6b6a70" }}>
            {contactLine.join("  ·  ")}
          </p>
        ) : null}
      </header>

      <PaperHeading>Experience</PaperHeading>
      <div className="space-y-[3%]">
        {jobs.map((job) => (
          <div key={job.id ?? job.company}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[clamp(.55rem,1.4vw,.75rem)] font-semibold">
                {job.role} <span style={{ color: "#6b6a70" }}>· {job.company}</span>
              </p>
              <p className="shrink-0 font-mono text-[clamp(.42rem,1.05vw,.56rem)]" style={{ color: "#8a8990" }}>
                {job.period}
              </p>
            </div>
            {job.bullets?.slice(0, 2).map((bullet) => (
              <p key={bullet} className="mt-1 line-clamp-1 pl-3 text-[clamp(.45rem,1.1vw,.6rem)] leading-snug" style={{ color: "#4a4950" }}>
                <span className="-ml-3 mr-1.5" style={{ color: "var(--accent)" }}>▪</span>
                {bullet}
              </p>
            ))}
          </div>
        ))}
      </div>

      {school ? (
        <>
          <PaperHeading>Education</PaperHeading>
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-[clamp(.55rem,1.4vw,.75rem)] font-semibold">
              {school.degree} <span style={{ color: "#6b6a70" }}>· {school.school}</span>
            </p>
            <p className="shrink-0 font-mono text-[clamp(.42rem,1.05vw,.56rem)]" style={{ color: "#8a8990" }}>
              {school.period}
            </p>
          </div>
        </>
      ) : null}

      {skillNames.length ? (
        <>
          <PaperHeading>Skills</PaperHeading>
          <div className="flex flex-wrap gap-1.5">
            {skillNames.map((skill) => (
              <span
                key={skill}
                className="rounded-[3px] border px-1.5 py-0.5 text-[clamp(.42rem,1.05vw,.58rem)]"
                style={{ borderColor: "#e4e2dc", color: "#3a3940" }}
              >
                {skill}
              </span>
            ))}
          </div>
        </>
      ) : null}

      {/* Fades the sheet out at the bottom so it reads as a preview of a longer page. */}
      <div className="absolute inset-x-0 bottom-0 h-[22%]" style={{ background: "linear-gradient(transparent, #fbfaf7 75%)" }} />
      <div className="absolute bottom-[5%] left-[7%] flex items-center gap-1.5 font-mono text-[clamp(.42rem,1vw,.56rem)] uppercase tracking-[0.2em]" style={{ color: "#8a8990" }}>
        <FileText className="h-3 w-3" /> {name || "Resume"} · PDF
      </div>
    </div>
  );
}

function PaperHeading({ children }: { children: string }) {
  return (
    <p className="mb-[2.2%] mt-[5%] font-mono text-[clamp(.45rem,1.1vw,.6rem)] font-semibold uppercase tracking-[0.28em]" style={{ color: "#8a8990" }}>
      {children}
    </p>
  );
}

function ResumeViewer({
  open,
  url,
  fileName,
  downloading,
  onDownload,
  onClose,
}: {
  open: boolean;
  url?: string;
  fileName: string;
  downloading: boolean;
  onDownload: () => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setLoaded(false);
    setScrollLocked(true);
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      setScrollLocked(false);
      previous?.focus();
    };
  }, [open, onClose]);

  // Portal to body: the section's z-10 stacking context would otherwise trap the viewer under the fixed nav.
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && url ? (
        <motion.div
          key="resume-viewer"
          role="dialog"
          aria-modal="true"
          aria-label="Resume"
          className="fixed inset-0 z-[95] flex flex-col bg-black/80 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
          data-lenis-prevent
        >
          <motion.div
            className="mx-auto flex h-full w-full max-w-5xl flex-col px-4 py-4 sm:px-6 sm:py-6"
            initial={{ y: 30, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.5, ease: EASE }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 rounded-t-xl border border-b-0 border-white/10 bg-ink-soft px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="truncate font-mono text-xs tracking-wide text-white/80">{fileName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> <span className="hidden sm:inline">New tab</span>
                </a>
                <button
                  type="button"
                  onClick={onDownload}
                  disabled={downloading}
                  className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  Download
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close resume"
                  className="ml-1 grid h-9 w-9 place-items-center rounded-lg text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 overflow-hidden rounded-b-xl border border-white/10 bg-neutral-200">
              {!loaded ? (
                <div className="absolute inset-0 grid place-items-center text-neutral-500">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : null}
              <iframe
                src={`${url}#view=FitH&toolbar=0`}
                title="Resume PDF"
                onLoad={() => setLoaded(true)}
                className="relative h-full w-full transition-opacity duration-500"
                style={{ opacity: loaded ? 1 : 0 }}
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
