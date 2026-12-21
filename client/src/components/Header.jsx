export default function Header({ role, onRoleChange, view, onNavigate }) {
  const isAdmin = role === 'admin';

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="brand">
          <div className="brand__mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 16.5L5.2 9.5C5.45 8.7 6.2 8.15 7.05 8.15H16.95C17.8 8.15 18.55 8.7 18.8 9.5L21 16.5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 8.15V5.5C9 4.95 9.45 4.5 10 4.5H14C14.55 4.5 15 4.95 15 5.5V8.15"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M2.5 19.2C4.2 19.2 4.8 18 6.5 18C8.2 18 8.8 19.2 10.5 19.2C12.2 19.2 12.8 18 14.5 18C16.2 18 16.8 19.2 18.5 19.2C20.2 19.2 20.8 18 22 18"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="brand__text">
            <h1 className="app-title">Vessel Market Dashboard</h1>
            <span className="app-subtitle">
              {view === 'admin'
                ? 'Fleet aggregation & daily entry'
                : 'Daily hire vs. market performance'}
            </span>
          </div>
        </div>

        <div className="header-actions">
          <div className="role-toggle" role="group" aria-label="User role">
            <button
              type="button"
              className={`role-toggle__btn ${!isAdmin ? 'is-active' : ''}`}
              onClick={() => onRoleChange('user')}
              aria-pressed={!isAdmin}
            >
              Office User
            </button>
            <button
              type="button"
              className={`role-toggle__btn ${isAdmin ? 'is-active' : ''}`}
              onClick={() => onRoleChange('admin')}
              aria-pressed={isAdmin}
            >
              Office Admin
            </button>
          </div>

          {view === 'admin' ? (
            <button
              type="button"
              className="primary-btn"
              onClick={() => onNavigate('vessel')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15 18L9 12L15 6"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back
            </button>
          ) : (
            isAdmin && (
              <button
                type="button"
                className="primary-btn"
                onClick={() => onNavigate('admin')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 3L4 7V12C4 16.97 7.41 21.6 12 22.8C16.59 21.6 20 16.97 20 12V7L12 3Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                </svg>
                Admin
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
