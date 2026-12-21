import { useState } from "react";
import "./App.css";

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  building:
    '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M8 7h1M8 11h1M8 15h1M12 7h1M12 11h1M12 15h1M17 8h3v13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  bot: '<rect x="3" y="7" width="18" height="12" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M8 16h8"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4-4"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 14v4M10 16h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
  shield:
    '<path d="M12 3 5 6v5c0 4.8 3 8.1 7 10 4-1.9 7-5.2 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.12 2.12-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.04 1.56V20h-3v-.08A1.7 1.7 0 0 0 10.66 18.36a1.7 1.7 0 0 0-1.88.34l-.06.06-2.12-2.12.06-.06A1.7 1.7 0 0 0 7 14.7a1.7 1.7 0 0 0-1.56-1.04H5v-3h.08A1.7 1.7 0 0 0 6.64 9.62a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.12-2.12.06.06A1.7 1.7 0 0 0 10.3 6a1.7 1.7 0 0 0 1.04-1.56V4h3v.08A1.7 1.7 0 0 0 15.38 5.64a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.12 2.12-.06.06A1.7 1.7 0 0 0 19 9.3a1.7 1.7 0 0 0 1.56 1.04H21v3h-.08A1.7 1.7 0 0 0 19.4 15Z"/>',
  trend: '<path d="m4 16 5-5 4 4 7-8"/><path d="M15 7h5v5"/>',
  spark:
    '<path d="m12 3-1.6 5.4L5 10l5.4 1.6L12 17l1.6-5.4L19 10l-5.4-1.6L12 3ZM19 16l-.7 2.3L16 19l2.3.7L19 22l.7-2.3L22 19l-2.3-.7L19 16Z"/>',
};
function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
}
const navGroups = [
  {
    items: [
      ["Dashboard", "grid"],
      ["Company Profile", "building"],
      ["Post Job", "plus"],
    ],
  },
  {
    label: "Jobs",
    icon: "briefcase",
    items: [["Active Jobs"], ["Drafts"], ["Closed Jobs"]],
  },
  {
    label: "Applicants",
    icon: "users",
    items: [
      ["All Applicants"],
      ["Shortlisted"],
      ["Rejected"],
      ["AI-Recommended"],
    ],
  },
  {
    label: "AI Tools",
    icon: "bot",
    items: [["AI Search"], ["AI Screening"], ["Interview Generator"]],
  },
];
const stats = [
  ["Active Jobs", "5", "+2 this week", "briefcase"],
  ["New Applicants Today", "42", "+15%", "users"],
  ["Verified Candidates", "85%", "Target: 90%", "check"],
  ["Avg Time-to-Hire", "12 Days", "Improving", "clock"],
  ["AI Match Quality", "92%", "Excellent", "bot"],
  ["Credits", "1,500", "Expires in 12 days", "card"],
];
export default function App() {
  const [active, setActive] = useState("Dashboard"),
    [search, setSearch] = useState(""),
    [toast, setToast] = useState("");
  const notify = (m) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2600);
  };
  const doSearch = (e) => {
    e.preventDefault();
    notify(
      search
        ? `Searching for “${search}”`
        : "Type a candidate or job title to search",
    );
  };
  return (
    <div className='portal-shell'>
      <aside className='sidebar'>
        <div className='brand'>
          <div className='brand-mark'>◈</div>
          <span>Yuva Setu</span>
        </div>
        <div className='side-scroll'>
          <p className='panel-label'>Employer Panel</p>
          {navGroups.map((g, i) => (
            <div className='nav-group' key={i}>
              {g.label && (
                <button
                  className='group-title'
                  onClick={() => setActive(g.label)}
                >
                  <Icon name={g.icon} />
                  <span>{g.label}</span>
                </button>
              )}
              <div className={g.label ? "nested-links" : ""}>
                {g.items.map(([label, icon]) => (
                  <button
                    key={label}
                    className={`nav-link ${active === label ? "active" : ""}`}
                    onClick={() => setActive(label)}
                  >
                    {icon && <Icon name={icon} />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className='bottom-nav'>
            <button className='nav-link' onClick={() => setActive("Settings")}>
              <Icon name='settings' />
              <span>Settings</span>
            </button>
            <button
              className='nav-link'
              onClick={() => notify("Login is ready to connect")}
            >
              <Icon name='user' />
              <span>Login</span>
            </button>
          </div>
        </div>
      </aside>
      <main className='content'>
        <header className='topbar'>
          <div className='welcome'>
            <div className='avatar'>
              <Icon name='user' size={35} />
            </div>
            <div>
              <h1>Welcome, Employer!</h1>
              <p>Here's your real-time hiring control center.</p>
            </div>
          </div>
          <div className='header-actions'>
            <form className='search' onSubmit={doSearch}>
              <Icon name='search' />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search candidates, jobs...'
              />
            </form>
            <button
              className='text-action'
              onClick={() => notify("AI Search opened")}
            >
              <Icon name='bot' />
              AI Search
            </button>
            <button
              className='text-action'
              onClick={() => notify("Interview creator opened")}
            >
              <Icon name='calendar' />
              Create Interview
            </button>
          </div>
        </header>
        <section className='status-row'>
          <span className='badge country'>Country: India</span>
          <span className='badge verified'>
            Verification Status: Government Verified
          </span>
          <div className='profile-strength'>
            <span>Profile Strength:</span>
            <div className='progress'>
              <i />
            </div>
            <b>90%</b>
          </div>
          <div className='compliance'>
            <Icon name='shield' />
            Compliance Score: 98/100
          </div>
        </section>
        <section className='stats-grid'>
          {stats.map(([t, v, n, i]) => (
            <article className='stat-card' key={t}>
              <div className='stat-top'>
                <span>{t}</span>
                <Icon name={i} />
              </div>
              <strong>{v}</strong>
              <small>{n}</small>
            </article>
          ))}
        </section>
        <section className='dashboard-grid'>
          <article className='chart-card'>
            <div className='card-heading'>
              <h2>Application Trends</h2>
              <p>Your hiring funnel over the last few months.</p>
            </div>
            <div className='chart'>
              <div className='y-labels'>
                <span>600</span>
                <span>450</span>
                <span>300</span>
                <span>150</span>
                <span>0</span>
              </div>
              <div className='plot'>
                <i />
                <i />
                <i />
                <i />
                <i />
                <svg viewBox='0 0 700 330' preserveAspectRatio='none'>
                  <path
                    className='area'
                    d='M0 258 C88 207 125 180 233 184 S351 225 467 218 S596 155 700 111 L700 330 L0 330Z'
                  />
                  <path d='M0 258 C88 207 125 180 233 184 S351 225 467 218 S596 155 700 111' />
                  <g>
                    {[
                      [0, 258],
                      [233, 184],
                      [467, 218],
                      [700, 111],
                    ].map(([x, y]) => (
                      <circle key={x} cx={x} cy={y} r='5' />
                    ))}
                  </g>
                </svg>
                <div className='x-labels'>
                  <span>Jan</span>
                  <span>Feb</span>
                  <span>Mar</span>
                  <span>Apr</span>
                </div>
              </div>
            </div>
          </article>
          <article className='activity-card'>
            <div className='card-heading'>
              <h2>Activity Feed</h2>
              <p>Latest updates from your workspace</p>
            </div>
            <div className='activity-list'>
              {[
                ["Ananya Sharma applied for Software Engineer", "2m ago"],
                ["Your company verification has been approved!", "1h ago"],
                [
                  "AI flagged a candidate for “Data Analyst” with a low match score.",
                  "3h ago",
                ],
                [
                  "Interview scheduled with Rahul Verma for tomorrow.",
                  "5h ago",
                ],
              ].map(([t, time]) => (
                <div className='activity' key={t}>
                  <span className='activity-icon'>
                    <Icon name='trend' />
                  </span>
                  <div>
                    <b>{t}</b>
                    <small>{time}</small>
                  </div>
                </div>
              ))}
            </div>
            <button
              className='view-all'
              onClick={() => notify("All activity loaded")}
            >
              View all activity →
            </button>
          </article>
        </section>
        <button
          className='ai-fab'
          aria-label='Open AI assistant'
          onClick={() => notify("How can Yuva AI help you?")}
        >
          <Icon name='spark' size={28} />
        </button>
        {toast && <div className='toast'>{toast}</div>}
      </main>
    </div>
  );
}
