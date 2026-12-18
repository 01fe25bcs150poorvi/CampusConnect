import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
export default function useApi(path) {
  const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const load = useCallback(() => { setLoading(true); setError(''); api(path).then(setData).catch(e => setError(e.message)).finally(() => setLoading(false)); }, [path]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load };
}
