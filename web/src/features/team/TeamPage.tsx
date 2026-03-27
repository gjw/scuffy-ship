import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { Badge, IssueSummaryTable, TeamMemberSummaryCard } from '../work/WorkSections.js';
import { getPersonIssues, getTeamDirectoryResponse } from '../work/workData.js';
import { workStyles } from '../work/workStyles.js';

interface TeamPageProps {
  route: AppRoute;
}

export function TeamPage({ route }: TeamPageProps) {
  const [search, setSearch] = useState<string>('');
  const directory = useMemo(() => getTeamDirectoryResponse(search), [search]);
  const [selectedPersonId, setSelectedPersonId] = useState<string>(directory.items[0]?.person.id ?? '');
  const selectedEntry = directory.items.find((entry) => entry.person.id === selectedPersonId) ?? directory.items[0] ?? null;
  const selectedPerson = selectedEntry?.person ?? null;
  const selectedPersonIssues = selectedPerson === null ? [] : getPersonIssues(selectedPerson.id);

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>Team directory</p>
          <h3 style={workStyles.heroTitle}>Connect people, capacity, and assigned work</h3>
        </div>
        <p style={workStyles.heroText}>
          Team view extends the work hierarchy into the people lens. Directory search, reporting lines, capacity,
          and assigned issues stay in one place so leads can move from person context into the exact work items
          they own.
        </p>
        <div style={workStyles.controls}>
          <label style={workStyles.field}>
            <span style={workStyles.label}>Search team</span>
            <input
              value={search}
              style={workStyles.input}
              placeholder="Search by name or role"
              onChange={(event) => {
                setSearch(event.target.value);
                setSelectedPersonId('');
              }}
            />
          </label>
          <Badge>{directory.items.length} people visible on {route.label.toLowerCase()}</Badge>
        </div>
      </section>

      <section style={workStyles.split}>
        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            <h3 style={workStyles.panelTitle}>Directory</h3>
            <div style={workStyles.list}>
              {directory.items.map((entry) => {
                const person = entry.person;

                return (
                  <button
                    key={person.id}
                    type="button"
                    style={{
                      ...workStyles.listItemButton,
                      ...(selectedPerson?.id === person.id ? workStyles.listItemButtonActive : {}),
                    }}
                    onClick={() => {
                      setSelectedPersonId(person.id);
                    }}
                  >
                    <div style={workStyles.titleRow}>
                      <div>
                        <p style={workStyles.sectionLabel}>{person.roleLabel ?? 'Team member'}</p>
                        <h4 style={workStyles.listTitle}>{person.fullName}</h4>
                      </div>
                      <Badge>{person.capacityHoursPerWeek}h</Badge>
                    </div>
                    <p style={workStyles.panelText}>{person.title ?? 'No title recorded'}</p>
                    <p style={workStyles.muted}>{person.email}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        <article style={workStyles.panel}>
          <div style={workStyles.panelBody}>
            {selectedPerson === null ? (
              <p style={workStyles.panelText}>No people match the current search.</p>
            ) : (
              <>
                <TeamMemberSummaryCard person={selectedPerson} />
                <div style={workStyles.panelBody}>
                  <h3 style={workStyles.panelTitle}>Assigned issues</h3>
                  <IssueSummaryTable
                    issues={selectedPersonIssues}
                    emptyMessage="This person has no current issue assignments."
                  />
                </div>
              </>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
