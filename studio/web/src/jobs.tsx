import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type Job } from './api';

type Ctx = { jobs: Job[]; byId: (id?: string | null) => Job | undefined; forSlug: (slug: string) => Job | undefined; onDone: (fn: (j: Job) => void) => () => void };
const JobsCtx = createContext<Ctx>(null as any);
export const useJobs = () => useContext(JobsCtx);

// Live job state via Server-Sent Events (/api/events), with a REST bootstrap.
export function JobsProvider({ children }: { children: ReactNode }) {
  const [map, setMap] = useState<Record<string, Job>>({});
  const doneFns = useRef(new Set<(j: Job) => void>());
  useEffect(() => {
    api<Job[]>('/api/jobs').then((list) => setMap(Object.fromEntries(list.map((j) => [j.id, j])))).catch(() => {});
    const es = new EventSource('/api/events');
    es.onmessage = (e) => {
      const j: Job = JSON.parse(e.data);
      setMap((m) => {
        const prev = m[j.id];
        if (prev && prev.status !== j.status && (j.status === 'done' || j.status === 'error')) doneFns.current.forEach((fn) => fn(j));
        if (!prev && (j.status === 'done' || j.status === 'error')) doneFns.current.forEach((fn) => fn(j));
        return { ...m, [j.id]: j };
      });
    };
    return () => es.close();
  }, []);
  const jobs = Object.values(map).sort((a, b) => b.createdAt - a.createdAt);
  const value: Ctx = {
    jobs,
    byId: (id) => (id ? map[id] : undefined),
    forSlug: (slug) => jobs.find((j) => j.slug === slug && (j.status === 'running' || j.status === 'queued')),
    onDone: (fn) => { doneFns.current.add(fn); return () => doneFns.current.delete(fn); },
  };
  return <JobsCtx.Provider value={value}>{children}</JobsCtx.Provider>;
}
