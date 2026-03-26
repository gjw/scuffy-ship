import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueSummaryTable, ProjectSummaryCards } from '../work/WorkSections.js';
import { filterProjects, getProgram, getProjectIssues, getProgramProjects, programs } from '../work/workData.js';
import { mergeStyles, workStyles } from '../work/workStyles.js';

interface ProjectsPageProps {
  route: AppRoute;
}

export function ProjectsPage({ route }: ProjectsPageProps) {
  const scopedPrograms = useMemo(
    () => programs.filter((program) => program.visibility === route.visibility),
    [route.visibility],
  );
  const [selectedProgramId, setSelectedProgramId] = useState<string>('all');
  const projectList = useMemo(
    () =>
      filterProjects({
        cursor: null,
        limit: 50,
        programId: selectedProgramId === 'all' ? null : selectedProgramId,
        ownerPersonId: null,
        search: null,
      }),
    [selectedProgramId],
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projectList[0]?.id ?? '');
  const selectedProject = projectList.find((project) => project.id === selectedProjectId) ?? projectList[0] ?? null;
  const selectedProjectIssues = selectedProject === null ? [] : getProjectIssues(selectedProject.id);
  const selectedProgram = selectedProject === null ? null : getProgram(selectedProject.programId);

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>Project context</p>
          <h3 style={workStyles.heroTitle}>Browse projects inside their parent program</h3>
        </div>
        <p style={workStyles.heroText}>
          Projects inherit program context and become the key delivery slice for issue detail. This screen keeps
          ICE scoring, ownership, approval state, and issue flow visible while preserving the “project belongs to
          exactly one program” invariant.
        </p>
        <div style={workStyles.controls}>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Program filter</span>
            <select
              value={selectedProgramId}
              style={workStyles.input}
              onChange={(event) => {
                setSelectedProgramId(event.target.value);
                setSelectedProjectId('');
              }}
            >
              <option value="all">All visible programs</option>
              {scopedPrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </label>
          <Badge>{projectList.length} filtered projects</Badge>
        </div>
      </section>

      <section style={workStyles.split}>
        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            <h3 style={workStyles.panelTitle}>Project list</h3>
            <div style={workStyles.list}>
              {projectList.map((project) => {
                const isActive = selectedProject?.id === project.id;
                const program = getProgram(project.programId);
                const programProjectCount = getProgramProjects(project.programId).length;

                return (
                  <button
                    key={project.id}
                    type="button"
                    style={mergeStyles(
                      workStyles.listItemButton,
                      isActive ? workStyles.listItemButtonActive : {},
                    )}
                    onClick={() => {
                      setSelectedProjectId(project.id);
                    }}
                  >
                    <div style={workStyles.titleRow}>
                      <div>
                        <p style={workStyles.sectionLabel}>{program?.name ?? 'Unknown program'}</p>
                        <h4 style={workStyles.listTitle}>{project.name}</h4>
                      </div>
                      <Badge>{`ICE ${project.iceScore.impact}/${project.iceScore.confidence}/${project.iceScore.ease}`}</Badge>
                    </div>
                    <p style={workStyles.panelText}>{project.description}</p>
                    <p style={workStyles.muted}>{programProjectCount} projects in this program</p>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            {selectedProject === null ? (
              <p style={workStyles.panelText}>Select a project to inspect program context and delivery signals.</p>
            ) : (
              <>
                <div style={workStyles.titleRow}>
                  <div>
                    <p style={workStyles.sectionLabel}>Project detail</p>
                    <h3 style={workStyles.panelTitle}>{selectedProject.name}</h3>
                  </div>
                  <Badge>{selectedProgram?.name ?? 'Missing program'}</Badge>
                </div>
                <p style={workStyles.panelText}>{selectedProject.description}</p>
                <ProjectSummaryCards project={selectedProject} />
                <div style={workStyles.keyValueGrid}>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Plan approval</p>
                    <p style={workStyles.keyValueText}>{selectedProject.approvals.plan.state}</p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Retro approval</p>
                    <p style={workStyles.keyValueText}>{selectedProject.approvals.retro.state}</p>
                  </div>
                </div>
                <IssueSummaryTable
                  issues={selectedProjectIssues}
                  emptyMessage="No issues linked to this project yet."
                />
              </>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
