"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  Navigation20Regular,
  WeatherMoon20Regular,
  WeatherSunny20Regular,
  DarkTheme20Regular,
} from "@fluentui/react-icons";
import { categories, featureChanges, tweaks } from "@/lib/content";
import { useAppState } from "./AppState";
import { AppMark, CategoryIcon } from "./Icons";
import { ProgressRing } from "./Controls";
import { SearchBox } from "./SearchBox";

function ThemeButton() {
  const { theme, setTheme } = useAppState();
  const next = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
  const label = theme === "system" ? "Theme: follow Windows" : theme === "light" ? "Theme: light" : "Theme: dark";
  const Icon = theme === "system" ? DarkTheme20Regular : theme === "light" ? WeatherSunny20Regular : WeatherMoon20Regular;
  return (
    <button
      type="button"
      className="btn btn--subtle btn--icon"
      onClick={() => setTheme(next)}
      aria-label={`${label}. Switch to ${next}.`}
      title={label}
    >
      <Icon />
    </button>
  );
}

function NavItem({ href, icon, label, count, collapsed }: { href: string; icon: Parameters<typeof CategoryIcon>[0]["icon"]; label: string; count?: string; collapsed?: boolean }) {
  const pathname = usePathname();
  const current = pathname === href;
  return (
    <Link href={href} className="nav-item" aria-current={current ? "page" : undefined} title={collapsed ? label : undefined}>
      <CategoryIcon icon={icon} filled={current} size={20} />
      <span className="nav-item__label">{label}</span>
      {count && <span className="nav-item__count">{count}</span>}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [paneOpen, setPaneOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const paneRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const { done, hydrated } = useAppState();

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("wo.sidebar") === "collapsed");
    } catch {
      /* storage unavailable */
    }
  }, []);

  // Narrow screens: the button opens the slide-over pane. Wider screens: it collapses the sidebar.
  const expanded = narrow ? paneOpen : !collapsed;

  const togglePane = () => {
    if (narrow) {
      setPaneOpen((o) => !o);
      return;
    }
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem("wo.sidebar", next ? "collapsed" : "expanded");
    } catch {
      /* storage unavailable */
    }
  };

  useEffect(() => setPaneOpen(false), [pathname]);

  // Slide-over pane: move focus in on open; Escape closes it and returns focus to the toggle.
  useEffect(() => {
    if (!paneOpen) return;
    paneRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPaneOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paneOpen]);

  const total = tweaks.length + featureChanges.length;
  const doneCount = [...tweaks, ...featureChanges].filter((t) => done.has(t.id)).length;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="titlebar">
        <div className="titlebar__brand">
          <button
            ref={toggleRef}
            type="button"
            className="btn btn--subtle btn--icon pane-toggle"
            aria-label={expanded ? "Hide navigation" : "Show navigation"}
            aria-expanded={expanded}
            title={expanded ? "Hide navigation" : "Show navigation"}
            onClick={togglePane}
          >
            <Navigation20Regular />
          </button>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <AppMark />
            <span className="titlebar__brand-name">Optimised Windows</span>
          </Link>
        </div>
        <div className="titlebar__search">
          <SearchBox />
        </div>
        <div className="titlebar__actions">
          <ThemeButton />
        </div>
      </header>

      <div className="shell" data-pane={paneOpen ? "open" : "closed"} data-collapsed={collapsed}>
        {/* Narrow widths: off-screen when closed, so out of the tab order; when open it covers the page */}
        <aside ref={paneRef} className="pane" aria-label="Categories" inert={narrow && !paneOpen}>
          <div className="pane__account">
            <span className="pane__ring" title={collapsed ? `${hydrated ? doneCount : 0} of ${total} tweaks done` : undefined}>
              <ProgressRing value={hydrated ? doneCount / total : 0} size={56} stroke={4} label={<span className="t-caption">{hydrated ? Math.round((doneCount / total) * 100) : 0}%</span>} />
            </span>
            <div className="pane__account-text" style={{ minWidth: 0 }}>
              <div className="t-body-strong">Your PC</div>
              <div className="t-caption muted tnum">
                {hydrated ? doneCount : 0} of {total} tweaks done
              </div>
            </div>
          </div>
          <nav className="pane__nav">
            <NavItem href="/" icon="home" label="Home" collapsed={collapsed} />
            {categories.map((c) => {
              const ts = tweaks.filter((t) => t.category === c.id);
              const d = ts.filter((t) => done.has(t.id)).length;
              return (
                <Fragment key={c.id}>
                  <NavItem href={`/${c.id}`} icon={c.icon} label={c.name} count={hydrated && d > 0 ? `${d}/${ts.length}` : undefined} collapsed={collapsed} />
                  {c.id === "performance" && <NavItem href="/protect" icon="protect" label="Protect yourself" collapsed={collapsed} />}
                </Fragment>
              );
            })}
            <div className="pane__sep" role="separator" />
            <NavItem href="/features" icon="features" label="Optional feature changes" collapsed={collapsed} />
            <NavItem href="/programs" icon="programs" label="Programs I recommend" collapsed={collapsed} />
            <NavItem href="/tools" icon="tools" label="Optional tools" collapsed={collapsed} />
            <NavItem href="/avoid" icon="avoid" label="Leave these alone" collapsed={collapsed} />
          </nav>
        </aside>
        <div className="pane-backdrop" onClick={() => setPaneOpen(false)} aria-hidden />
        <main className="content" id="main" tabIndex={-1} inert={narrow && paneOpen}>
          {children}
        </main>
      </div>
    </>
  );
}
