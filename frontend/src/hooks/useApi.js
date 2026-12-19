
// ==========================================
// IMPORTS
// ==========================================

import {
  useCallback,
  useEffect,
  useState
} from 'react';

import { api } from '../services/api';


// ==========================================
// CUSTOM API HOOK
// ==========================================

export default function useApi(path) {

  // ----------------------------------------
  // STATE MANAGEMENT
  // ----------------------------------------

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  // ----------------------------------------
  // FETCH DATA FROM API
  // ----------------------------------------

  const load = useCallback(() => {

    setLoading(true);
    setError('');

    api(path)
      .then(setData)
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });

  }, [path]);


  // ----------------------------------------
  // LOAD DATA WHEN COMPONENT MOUNTS
  // ----------------------------------------

  useEffect(() => {
    load();
  }, [load]);


  // ----------------------------------------
  // RETURN API DATA AND FUNCTIONS
  // ----------------------------------------

  return {
    data,
    loading,
    error,
    reload: load
  };

}
