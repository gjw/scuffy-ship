import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueSummaryTable, ProgramSummaryCard } from '../work/WorkSections.js';
import {
  createProgramListQuery,
  filterPrograms,
  getBacklogIssues,
  getProgramIssues,
  getProgramProjects,
} from '../work/workData.js';
import { mergeStyles, workStyles } from '../work/workStyles.js';

interface ProgramsPageProps {
  route: AppRoute;
}

export function ProgramsPage({ route }: ProgramsPageProps) {
  const programList = useMemo(
    () =>
      filterPrograms(
        createProgramListQuery({
          visibility: route.visibility,
        }),
      ),
    [route.visibility],
  );
  const [selectedProgramId, setSelectedProgramId] = useState<string>(programList[0]?.id ?? '');

  const selectedProgram =
    programList.find((program) => program.id === selectedProgramId) ?? programList[0] ?? null;

  const programProjects = selectedProgram === null ? [] : getProgramProjects(selectedProgram.id);
  const programIssues = selectedProgram === null ? [] : getProgramIssues(selectedProgram.id);
  const backlogIssues = selectedProgram === null ? [] : getBacklogIssues(selectedProgram.id);

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>Program hierarchy</p>
          <h3 style={workStyles.heroTitle}>Navigate the work root before drilling into projects or issues</h3>
        </div>
        <p style={workStyles.heroText}>
          Programs are the required top-level planning container. This view keeps program context, ownership,
          project counts, and backlog slices visible so users understand where work belongs before they schedule
          or assign it.
        </p>
        <div style={workStyles.badgeRow}>
          <Badge>Programs: {programList.length}</Badge>
          <Badge>Backlog derives from unscheduled non-terminal issues</Badge>
          <Badge>Filters mirror shared ProgramListQuery and IssueListQuery semantics</Badge>
        </div>
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <h3 style={workStyles.panelTitle}>Program list</h3>
              <div style={workStyles.list}>
                {programList.map((program) => {
                  const isActive = selectedProgram?.id === program.id;
                  const activeProgramIssues = getProgramIssues(program.id).filter(
                    (issue) => issue.status !== 'done' && issue.status !== 'cancelled',
                  );

                  return (
                    <button
                      key={program.id}
                      style={mergeStyles(
                        workStyles.listItemButton,
                        isActive ? workStyles.listItemButtonActive : {},
                      )}
                      type="button"
                      onClick={() => {
                        setSelectedProgramId(program.id);
                      }}
                    >
                      <div style={workStyles.titleRow}>
                        <div>
                          <p style={workStyles.sectionLabel}>{program.emoji ?? '📁'} Program</p>
                          <h4 style={workStyles.listTitle}>{program.name}</h4>
                        </div>
                        <Badge accentColor={program.color ?? undefined}>{program.color ?? 'workspace'}</Badge>
                      </div>
                      <p style={workStyles.panelText}>{program.description}</p>
                      <p style={workStyles.muted}>{activeProgramIssues.length} open issues across linked projects</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        </div>

        <div style={workStyles.column}>
          {selectedProgram === null ? null : (
            <article style={workStyles.panel}>
              <div style={workStyles.panelBody}>
                <div style={workStyles.titleRow}>
                  <div>
                    <p style={workStyles.sectionLabel}>Program detail</p>
                    <h3 style={workStyles.panelTitle}>{selectedProgram.name}</h3>
                  </div>
                  <Badge accentColor={selectedProgram.color ?? undefined}>
                    {selectedProgram.emoji ?? '📁'} {selectedProgram.visibility}
                  </Badge>
                </div>
                <p style={workStyles.panelText}>{selectedProgram.description}</p>
                <ProgramSummaryCard program={selectedProgram} />
                <div style={workStyles.keyValueGrid}>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Projects in program</p>
                    <p style={workStyles.keyValueText}>{programProjects.length}</p>
                  </div>
                  <div style={workStyles.keyValue}>
                    <p style={workStyles.keyLabel}>Backlog issues</p>
                    <p style={workStyles.keyValueText}>{backlogIssues.length}</p>
                  </div>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {selectedProgram === null ? null : (
        <section style={workStyles.split}>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <h3 style={workStyles.panelTitle}>Projects in {selectedProgram.name}</h3>
              <IssueSummaryTable
                issues={programIssues.slice(0, 4)}
                emptyMessage="No issue activity yet for this program."
              />
            </div>
          </article>
          <article style={workStyles.panel}>
            <div style={workStyles.panelBody}>
              <h3 style={workStyles.panelTitle}>Backlog lens</h3>
              <p style={workStyles.panelText}>
                Backlog is not its own entity. It is the subset of this program&apos;s issues with no sprint and a
                non-terminal status, which keeps the UI faithful to the shared invariant.
              </p>
              <IssueSummaryTable
                issues={backlogIssues}
                emptyMessage="No backlog issues for this program right now."
              />
            </div>
          </article>
        </section>
      )}
    </div>
  );
}
