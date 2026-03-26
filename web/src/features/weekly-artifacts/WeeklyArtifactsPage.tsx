import { useMemo, useState } from 'react';

import type { AppRoute } from '../../app/routes.js';
import { ManagerArtifactDetail, ManagerQueue } from '../work/weeklyArtifactSections.js';
import { getWeeklyArtifactRecord, getWeeklyArtifactRecords, type WeeklyArtifactKind } from '../work/weeklyArtifactsData.js';
import { workStyles } from '../work/workStyles.js';

interface WeeklyArtifactsPageProps {
  route: AppRoute;
}

export function WeeklyArtifactsPage({ route }: WeeklyArtifactsPageProps) {
  const records = useMemo(() => getWeeklyArtifactRecords(), []);
  const [selectedKind, setSelectedKind] = useState<WeeklyArtifactKind>('plan');
  const [selectedPersonId, setSelectedPersonId] = useState<string>(records[0]?.person.id ?? '');
  const selectedRecord = selectedPersonId === '' ? null : getWeeklyArtifactRecord(selectedPersonId);

  return (
    <div style={workStyles.page}>
      <section style={workStyles.hero}>
        <div>
          <p style={workStyles.sectionLabel}>{route.label}</p>
          <h3 style={workStyles.heroTitle}>Review and approve weekly artifacts across the team</h3>
        </div>
        <p style={workStyles.heroText}>
          Managers use this route to triage weekly plans, retros, and reviews. The queue keeps approval state visible,
          highlights changes requested or changed-since-approved records, and gives a direct place to make approval
          decisions without losing delivery context.
        </p>
      </section>

      <section style={workStyles.split}>
        <div style={workStyles.column}>
          <ManagerQueue
            records={records}
            selectedPersonId={selectedPersonId}
            selectedKind={selectedKind}
            onSelectPerson={setSelectedPersonId}
            onSelectKind={setSelectedKind}
          />
        </div>
        <div style={workStyles.column}>
          <ManagerArtifactDetail record={selectedRecord} kind={selectedKind} />
        </div>
      </section>
    </div>
  );
}
