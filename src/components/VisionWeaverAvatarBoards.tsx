import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

interface Entity { id: string; name?: string; title?: string }
interface ViewAsset { slot_key: string; asset_ref: string; asset_version: string | null; qc_state: string }
interface ViewDraft { reference: string; version: string }
interface BoardDraft {
  record_type: 'visionweaver.avatar-state.v1';
  project_id: string;
  character_id: string;
  cast: string;
  detail: string;
  views: Record<string, ViewDraft>;
}
interface Workspace { id: string; name: string }
interface Snapshot {
  binding: string | null;
  detail: { visual_anchor: string; version: number; lifecycle_state: string } | null;
  voice: { version: number; voice_status: string } | null;
  coverage: { profile: string; required_slots: number; lifecycle_state: string } | null;
  cast: { scene_key: string; version: number; lifecycle_state: string }[];
  views: ViewAsset[];
  continuity: { generation_id: string; media_access_state: string; dissection_state: string; qc_state: string } | null;
  capsule: { approval_state: string } | null;
}
const recordType = 'visionweaver.avatar-state.v1';
const directions = ['Front', 'Front-right', 'Right', 'Back-right', 'Back', 'Back-left', 'Left', 'Front-left'];
const heights = ['Eye level', 'High oblique', 'Low oblique', 'Extreme oblique'];
const slots = heights.flatMap((height, row) => directions.map((direction, angle) => ({
  key: `H0${row + 1}-A${angle}`, label: `${height} · ${direction}`,
})));

function emptyDraft(project: string, character: string): BoardDraft {
  return { record_type: recordType, project_id: project, character_id: character, cast: '', detail: '', views: {} };
}

function verify<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw Error(error.message);
  return data;
}

async function loadSnapshot(db: SupabaseClient, user: string, project: string, character: string): Promise<Snapshot> {
  const [binding, cast, scene] = await Promise.all([
    db.from('vw_avatar_runtime_bindings').select('binding_state,active_detail_version_id,active_voice_version_id,active_coverage_set_id').eq('owner_id', user).eq('character_id', character).maybeSingle().then(verify),
    db.from('vw_cast_versions').select('scene_key,version,lifecycle_state').eq('owner_id', user).eq('project_id', project).order('version', { ascending: false }).limit(50).then(verify),
    db.from('vw_avatar_scene_states').select('source_generation_id').eq('owner_id', user).eq('project_id', project).eq('character_id', character).not('source_generation_id', 'is', null).order('updated_at', { ascending: false }).limit(1).maybeSingle().then(verify),
  ]);
  const [detail, voice, coverage, views, continuity, capsule] = await Promise.all([
    binding?.active_detail_version_id ? db.from('vw_character_detail_versions').select('visual_anchor,version,lifecycle_state').eq('owner_id', user).eq('id', binding.active_detail_version_id).maybeSingle().then(verify) : null,
    binding?.active_voice_version_id ? db.from('vw_voice_versions').select('version,voice_status').eq('owner_id', user).eq('id', binding.active_voice_version_id).maybeSingle().then(verify) : null,
    binding?.active_coverage_set_id ? db.from('vw_coverage_sets').select('profile,required_slots,lifecycle_state').eq('owner_id', user).eq('id', binding.active_coverage_set_id).maybeSingle().then(verify) : null,
    binding?.active_coverage_set_id ? db.from('vw_view_assets').select('slot_key,asset_ref,asset_version,qc_state').eq('owner_id', user).eq('coverage_set_id', binding.active_coverage_set_id).order('slot_key').then(verify) : [],
    scene?.source_generation_id ? db.from('vw_continuity_dissection_jobs').select('generation_id,media_access_state,dissection_state,qc_state').eq('owner_id', user).eq('project_id', project).eq('generation_id', scene.source_generation_id).maybeSingle().then(verify) : null,
    scene?.source_generation_id ? db.from('vw_continuity_capsules').select('approval_state').eq('owner_id', user).eq('project_id', project).eq('source_generation_id', scene.source_generation_id).order('capsule_version', { ascending: false }).limit(1).maybeSingle().then(verify) : null,
  ]);
  return { binding: binding?.binding_state ?? null, detail, voice, coverage, cast: cast ?? [], views: views ?? [], continuity, capsule };
}

function BoardEditor({ db, user, project, character }: { db: SupabaseClient; user: string; project: Entity; character: Entity }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspace, setWorkspace] = useState('');
  const [draft, setDraft] = useState(() => emptyDraft(project.id, character.id));
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [version, setVersion] = useState<{ id: string; created_at: string } | null>(null);
  const [slot, setSlot] = useState(slots[0].key);
  const [busy, setBusy] = useState(false);
  const [loadedWorkspace, setLoadedWorkspace] = useState('');
  const [workspacesLoaded, setWorkspacesLoaded] = useState(false);
  const [snapshotError, setSnapshotError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let current = true;
    void loadSnapshot(db, user, project.id, character.id).then(value => {
      if (current) setSnapshot(value);
    }).catch(e => { if (current) setSnapshotError(e.message); });
    void db.from('ds_workspaces').select('id,name').eq('owner_id', user)
      .order('created_at', { ascending: false }).order('id').limit(100).then(result => {
        if (!current) return;
        if (result.error) { setError(result.error.message); return; }
        setWorkspaces(result.data);
        setWorkspacesLoaded(true);
        setWorkspace(result.data[0]?.id ?? '');
      });
    return () => { current = false; };
  }, [db, user, project.id, character.id]);

  useEffect(() => {
    if (!workspace) return;
    let current = true;
    setLoadedWorkspace('');
    setDraft(emptyDraft(project.id, character.id));
    setVersion(null);
    void db.from('ds_draft_versions').select('id,created_at,document')
      .eq('workspace_id', workspace).eq('author_id', user).eq('kind', 'project')
      .eq('document->>record_type', recordType).eq('document->>project_id', project.id)
      .eq('document->>character_id', character.id)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle()
      .then(result => {
        if (!current) return;
        if (result.error) { setError(result.error.message); return; }
        if (result.data) {
          const saved = result.data.document as BoardDraft;
          setDraft({ ...emptyDraft(project.id, character.id), ...saved, views: saved.views ?? {} });
          setVersion(result.data);
        }
        setLoadedWorkspace(workspace);
      });
    return () => { current = false; };
  }, [db, user, workspace, project.id, character.id]);

  async function createWorkspace() {
    setBusy(true);
    setError('');
    try {
      const row = verify(await db.from('ds_workspaces').insert({ owner_id: user, name: 'VisionWeaver Avatar State' }).select('id,name').single());
      if (!row) throw Error('No workspace receipt was returned.');
      setWorkspaces(previous => [row, ...previous]);
      setWorkspace(row.id);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  async function save() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (new TextEncoder().encode(JSON.stringify(draft)).length > 60000) throw Error('Draft is too large. Shorten the notes or reference identifiers.');
      const row = verify(await db.from('ds_draft_versions').insert({
        workspace_id: workspace, author_id: user, kind: 'project', name: 'VisionWeaver Avatar State', document: draft,
      }).select('id,created_at').single());
      if (!row) throw Error('No draft receipt was returned.');
      setVersion(row);
      setMessage('All three boards saved as one draft version.');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  function editSlot(field: keyof ViewDraft, value: string) {
    setDraft(previous => {
      const views = { ...previous.views };
      const previousSlot = views[slot] ?? { reference: '', version: '' };
      const next = { ...previousSlot, [field]: value };
      if (next.reference || next.version) views[slot] = next;
      else delete views[slot];
      return { ...previous, views };
    });
  }

  const canEdit = Boolean(workspace && loadedWorkspace === workspace && !busy);
  const reportedSlots = snapshot?.views ?? [];
  const master = snapshot?.coverage?.profile === '32_VIEW_MASTER';
  const directSlots = new Map(master ? reportedSlots.map(view => [view.slot_key, view]) : []);
  const continuity = snapshot?.continuity;
  const capsule = snapshot?.capsule;
  const continuationBlocked = continuity?.dissection_state !== 'PASSED' || continuity?.qc_state !== 'PASS' || capsule?.approval_state !== 'LOCKED';
  const capsuleLocked = capsule?.approval_state === 'LOCKED';
  const matchingSlots = slots.filter(entry => directSlots.has(entry.key)).length;

  return <section className="vw3-panel vw3-avatar-boards">
    <h2>Avatar State Studio</h2>
    <p>Draft revisions keep cast, character details, and view references together. Production locks and QC are managed separately.</p>
    <div className="vw3-board-fields">
      <label>Design Studio workspace
        <select value={workspace} disabled={busy || workspaces.length === 0} onChange={event => {
          setError(''); setMessage(''); setWorkspace(event.target.value);
        }}>
          {!workspace && <option value="">Select a workspace</option>}
          {workspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {workspacesLoaded && !workspaces.length && <button type="button" disabled={busy} onClick={() => void createWorkspace()}>Create private workspace</button>}
    </div>
    <h3>Continuity &amp; Automation</h3>
    <p><strong>{continuationBlocked ? 'SHOT 02 BLOCKED' : 'SHOT 02 READY'}</strong>{' · '}
      {capsuleLocked && !continuationBlocked ? 'Locked capsule available' : 'Shot 02 is blocked until the prior shot is dissected, QC passes, and its continuity capsule is locked.'}</p>
    {continuity && <p>Media {continuity.media_access_state} · Dissection {continuity.dissection_state} · QC {continuity.qc_state} · Capsule {capsule?.approval_state ?? 'No record'}</p>}
    {snapshotError && <p role="alert">Production records unavailable. {snapshotError}</p>}
    {snapshot && <p>Production binding {snapshot.binding ?? 'unassigned'}. {snapshot.coverage
      ? `${reportedSlots.length}/${snapshot.coverage.required_slots} view records · ${snapshot.coverage.lifecycle_state}`
      : 'No coverage set is bound.'}</p>}
    {error && <p role="alert">{error}</p>}
    <fieldset disabled={!canEdit}>
      <legend>Cast Board</legend>
      {snapshot?.cast.length ? <ul>{snapshot.cast.map((row, index) => <li key={`${row.scene_key}-${row.version}-${index}`}>{row.scene_key} · v{row.version} · {row.lifecycle_state}</li>)}</ul> : <p>No saved production cast versions for this project.</p>}
      <label>Cast role, references and pending decisions
        <textarea maxLength={1500} value={draft.cast} onChange={event => setDraft({ ...draft, cast: event.target.value })}/>
      </label>
    </fieldset>
    <fieldset disabled={!canEdit}>
      <legend>Character Detail Specifications Board</legend>
      {snapshot?.detail && <p>Production identity v{snapshot.detail.version} · {snapshot.detail.lifecycle_state} · {snapshot.detail.visual_anchor}</p>}
      {snapshot?.voice && <p>Production voice v{snapshot.voice.version} · {snapshot.voice.voice_status}</p>}
      <label>Appearance, wardrobe, voice and delivery notes
        <textarea maxLength={3500} value={draft.detail} onChange={event => setDraft({ ...draft, detail: event.target.value })}/>
      </label>
    </fieldset>
    <fieldset disabled={!canEdit}>
      <legend>360 Board</legend>
      <p>32-view master · 8 angles × 4 camera heights</p>
      {reportedSlots.length > matchingSlots && <details><summary>Existing view records outside this grid</summary>
        <ul>{reportedSlots.filter(view => !master || !slots.some(entry => entry.key === view.slot_key)).map(view =>
          <li key={view.slot_key}>{view.slot_key} · {view.asset_ref} · {view.asset_version || 'Version unrecorded'} · {view.qc_state}</li>)}</ul>
      </details>}
      <div className="vw3-coverage-grid">{slots.map(entry => {
        const view = directSlots.get(entry.key);
        const state = view?.qc_state === 'FAIL' ? 'Rejected' : view?.qc_state ?? 'Missing';
        return <button type="button" key={entry.key} aria-pressed={entry.key === slot} onClick={() => setSlot(entry.key)}>
          <b>{entry.label}</b><span>{state}{draft.views[entry.key]?.reference ? ' · Draft' : ''}</span>
        </button>;
      })}</div>
      {directSlots.has(slot) && <p>Production reference {directSlots.get(slot)?.asset_ref} · {directSlots.get(slot)?.asset_version ?? 'Version unrecorded'}</p>}
      <div className="vw3-board-fields">
        <label>View reference for {slot}<input maxLength={180} value={draft.views[slot]?.reference ?? ''} onChange={event => editSlot('reference', event.target.value)}/></label>
        <label>Reference version<input maxLength={30} value={draft.views[slot]?.version ?? ''} onChange={event => editSlot('version', event.target.value)}/></label>
      </div>
    </fieldset>
    <button type="button" disabled={!canEdit} onClick={() => void save()}>Save Avatar State version</button>
    {version && <p>Version receipt <code>{version.id}</code> · {new Date(version.created_at).toLocaleString()}</p>}
    {message && <p role="status">{message}</p>}
  </section>;
}

export default function VisionWeaverAvatarBoards({ db, user, projects, characters }: {
  db: SupabaseClient | null; user?: string; projects: Entity[]; characters: Entity[];
}) {
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedCharacter, setSelectedCharacter] = useState('');
  if (!db || !user) return <section className="vw3-panel"><h2>Avatar State Studio</h2><p>Sign in to open private boards.</p></section>;
  const project = projects.find(item => item.id === selectedProject) ?? projects[0];
  const character = characters.find(item => item.id === selectedCharacter) ?? characters[0];
  return <>
    <section className="vw3-panel vw3-avatar-boards"><div className="vw3-board-fields">
      <label>Production project<select value={project?.id ?? ''} onChange={event => setSelectedProject(event.target.value)}>
        {!project && <option value="">No production projects</option>}{projects.map(item => <option key={item.id} value={item.id}>{item.title || item.name || item.id}</option>)}
      </select></label>
      <label>Character<select value={character?.id ?? ''} onChange={event => setSelectedCharacter(event.target.value)}>
        {!character && <option value="">No saved characters</option>}{characters.map(item => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}
      </select></label>
    </div></section>
    {project && character && <BoardEditor key={`${user}:${project.id}:${character.id}`} db={db} user={user} project={project} character={character}/>}
  </>;
}
