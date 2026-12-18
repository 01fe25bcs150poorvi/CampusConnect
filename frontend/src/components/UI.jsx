export const Status = ({ loading, error, empty, text = 'Nothing here yet.' }) =>
  loading ? <p className="muted">Loading…</p> : error ? <p className="err">{error}</p> : empty ? <p className="muted empty">{text}</p> : null;
export const Badge = ({ c = 'lav', children }) => <span className={'badge ' + c}>{children}</span>;
export const Stat = ({ n, label, c }) => <div className={'stat ' + c}><b>{n}</b><span>{label}</span></div>;
