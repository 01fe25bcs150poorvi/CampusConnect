
// ==========================================
// 1. STATUS COMPONENT
// ==========================================

export const Status = ({
  loading,
  error,
  empty,
  text = 'Nothing here yet.'
}) => {
  if (loading) {
    return <p className="muted">Loading…</p>;
  }

  if (error) {
    return <p className="err">{error}</p>;
  }

  if (empty) {
    return <p className="muted empty">{text}</p>;
  }

  return null;
};


// ==========================================
// 2. BADGE COMPONENT
// ==========================================

export const Badge = ({
  c = 'lav',
  children
}) => {
  return (
    <span className={'badge ' + c}>
      {children}
    </span>
  );
};


// ==========================================
// 3. STATISTICS COMPONENT
// ==========================================

export const Stat = ({
  n,
  label,
  c
}) => {
  return (
    <div className={'stat ' + c}>
      <b>{n}</b>
      <span>{label}</span>
    </div>
  );
};
