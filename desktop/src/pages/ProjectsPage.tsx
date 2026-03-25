import { useEffect, useMemo } from 'react';
import { useAppStore } from '../store/app.ts';
import { useSettingsStore } from '../store/settings.ts';
import { useIssueStore } from '../store/issues.ts';

const ICON_FOLDER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
  </svg>
);

export function ProjectsPage() {
  const { setActivePage } = useAppStore();
  const { projects, setActiveProject } = useSettingsStore();
  const { allIssues, loadAllIssues } = useIssueStore();

  useEffect(() => {
    loadAllIssues();
  }, [loadAllIssues]);

  const projectCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      counts.set(p.id, allIssues.filter((i) => i.workingDir === p.path).length);
    }
    return counts;
  }, [projects, allIssues]);

  const totalIssues = useMemo(() => {
    let total = 0;
    for (const count of projectCounts.values()) {
      total += count;
    }
    return total;
  }, [projectCounts]);

  function handleProjectClick(projectId: string) {
    setActiveProject(projectId);
    setActivePage('tree');
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto p-6">
      <h1 className="text-xl font-semibold text-(--color-text-primary) mb-4">プロジェクト</h1>

      <div className="flex items-center gap-6 mb-6 px-4 py-3 rounded-lg bg-(--color-card) border border-(--color-border)">
        <div>
          <span className="text-2xl font-bold text-(--color-text-primary)">{projects.length}</span>
          <span className="ml-1.5 text-sm text-(--color-text-secondary)">件のプロジェクト</span>
        </div>
        <div className="w-px h-6 bg-(--color-border)" />
        <div>
          <span className="text-2xl font-bold text-(--color-text-primary)">{totalIssues}</span>
          <span className="ml-1.5 text-sm text-(--color-text-secondary)">件のイシュー</span>
        </div>
      </div>

      <div className="grid gap-3">
        {projects.map((project) => {
          const count = projectCounts.get(project.id) ?? 0;
          return (
            <button
              key={project.id}
              onClick={() => handleProjectClick(project.id)}
              className="flex items-start gap-4 px-4 py-4 rounded-lg bg-(--color-card) border border-(--color-border) text-left hover:border-(--color-accent) transition-colors"
            >
              <span className="mt-0.5 text-(--color-text-secondary) opacity-70 shrink-0">
                {ICON_FOLDER}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-(--color-text-primary) truncate">
                  {project.name}
                </div>
                <div className="text-xs text-(--color-text-tertiary) truncate mt-0.5">
                  {project.path}
                </div>
              </div>
              <div className="shrink-0 text-sm text-(--color-text-secondary) tabular-nums">
                {count}件のイシュー
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
