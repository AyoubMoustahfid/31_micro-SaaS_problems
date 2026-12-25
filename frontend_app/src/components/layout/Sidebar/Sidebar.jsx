import { NavLink } from 'react-router-dom';

const navItems = [
  {
    group: 'Overview',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: (
          <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        ),
      },
    ],
  },
  {
    group: 'Challenges',
    items: [
      {
        label: 'Contract Splitting Detection',
        path: '/challenge-01',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z" />
          </svg>
        ),
      },
      {
        label: 'Procurement Compliance Scanner',
        path: '/challenge-02',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m6.023 2.598A11.956 11.956 0 0 1 12 21.75c-2.27 0-4.383-.63-6.188-1.727A11.96 11.96 0 0 1 2.977 12.35 11.957 11.957 0 0 1 12 2.25c4.243 0 7.967 2.21 10.1 5.547a11.97 11.97 0 0 1-1.077 4.551Z" />
          </svg>
        ),
      },
      {
        label: 'Budget Risk Scanner',
        path: '/challenge-03',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
          </svg>
        ),
      },
    ],
  },
];

const Sidebar = ({ collapsed, onToggle }) => {
  return (
    <aside className={`
      relative flex flex-col brand-gradient
      transition-all duration-300 ease-in-out h-screen sticky top-0 shrink-0
      ${collapsed ? 'w-[68px]' : 'w-[260px]'}
    `}>

      {/* ── Brand / Logo ── */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        {/* Logo mark */}
        <div className="flex-shrink-0 w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center border border-white/20">
          <span className="text-white font-black text-base leading-none">A</span>
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="text-white font-black text-[13px] tracking-tight leading-tight truncate">
              31-day challenges
            </p>
            <p className="text-white/50 font-semibold text-[9px] uppercase tracking-widest leading-tight mt-0.5 truncate">
              31 micro-SaaS opportunities
            </p>
          </div>
        )}

        {/* Collapse toggle */}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="ml-auto flex-shrink-0 w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            title="Collapse sidebar"
          >
            <svg className="w-3.5 h-3.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={onToggle}
          className="mx-auto mt-2 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          title="Expand sidebar"
        >
          <svg className="w-3.5 h-3.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-6 px-3">
        {navItems.map(group => (
          <div key={group.group}>
            {!collapsed && (
              <p className="text-white/35 text-[9px] font-bold uppercase tracking-[0.15em] px-3 mb-2">
                {group.group}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold
                     transition-all duration-150 group
                     ${isActive
                      ? 'bg-white/15 text-white shadow-sm border border-white/10'
                      : 'text-white/65 hover:text-white hover:bg-white/10'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex-shrink-0 transition-colors
                        ${isActive ? 'text-white' : 'text-white/50 group-hover:text-white'}`}>
                        {item.icon}
                      </span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && isActive && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/70 flex-shrink-0" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ── System Status ── */}
      {!collapsed && (
        <div className="mx-3 mb-3 p-3 bg-white/8 rounded-xl border border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <div>
              <p className="text-white/80 text-[11px] font-semibold leading-none">System Online</p>
              <p className="text-white/40 text-[9px] mt-0.5">All services operational</p>
            </div>
          </div>
        </div>
      )}

    </aside>
  );
};

export default Sidebar;
