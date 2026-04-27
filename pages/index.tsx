import Link from 'next/link';
import { fetchAllCAPNotes } from '../controllers/capNotes/fetchCAPNotes';
import Head from 'next/head';
import { longDate, shortDate, shortDateFromISO } from '../lib/helperFns';
import { useEffect, useState } from 'react';
import SigScheduleModal from '../components/SigScheduleModal';

export default function Home({ sigs, sigMeetings, weekStart, overrides }): JSX.Element {
  const [showSigSchedule, setShowSigSchedule] = useState(false);

  // store state for each SIG on whether to show latest or all CAP notes
  const [showAllNotes, setShowAllNotes] = useState(false);

  // state for the "create new CAP note" form
  const [showNewNoteForm, setShowNewNoteForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  // default date to today (YYYY-MM-DD format) for convenience
  const todayStr = new Date().toISOString().slice(0, 10);
  const [newNoteDate, setNewNoteDate] = useState(todayStr);
  const [creating, setCreating] = useState(false);

  // hardcoded project names from fixtures
  const projects = [
    'Experiential Travel',
    'Experiential Computing Platform',
    'World Learning',
    'PATH',
    'Dialectical Technologies',
    'LLMs for Personal Transformation',
    'LLMs for Transforming Researchers',
    'CAP Notes and Practice Agents'
  ];

  // use a state variable for sigs so dates can be updated to locale time
  const [sigsState, setSigsState] = useState(sigs);
  useEffect(() => {
    setSigsState(
      sigs.map((sig) => ({
        ...sig,
        capNotes: sig.capNotes
          .map((capNote) => ({
            ...capNote,
            dateDisplay: shortDateFromISO(capNote.date),
            lastUpdatedDisplay: longDate(new Date(capNote.lastUpdated))
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date)) // Sort newest first by ISO date
      }))
    );
  }, []);

  return (
    <>
      <Head>
        <title>Home</title>
      </Head>
      <div className="container m-auto mt-3 h-dvh w-11/12 overflow-auto">
        <div className="mb-5">
          <h1 className="text-4xl font-bold">
            Welcome to Interactive CAP Notes
          </h1>
        </div>

        {/* SIG Schedule modal */}
        <SigScheduleModal
          isOpen={showSigSchedule}
          onClose={() => setShowSigSchedule(false)}
          sigMeetings={sigMeetings}
          weekStart={weekStart}
          overrides={overrides}
        />

        <div className="mb-4 flex flex-wrap gap-2">
          {/* button to toggle all notes or just last note */}
          <button
            className="h-10 rounded-full bg-blue-500 px-4 py-1 text-xs font-bold text-white hover:bg-blue-700"
            onClick={() => setShowAllNotes(!showAllNotes)}
          >
            {showAllNotes ? 'Show Most Recent Notes' : 'Show All Notes'}
          </button>

          {/* SIG Schedule button */}
          <button
            className="h-10 rounded-full bg-purple-500 px-4 py-1 text-xs font-bold text-white hover:bg-purple-700"
            onClick={() => setShowSigSchedule(true)}
          >
            SIG Schedule
          </button>
        </div>

        {/* new button/form for creating a CAP note (SIG meeting) */}
        <div className="mb-4">
          <button
            className="mr-2 h-10 rounded-full bg-green-500 px-4 py-1 text-xs font-bold text-white hover:bg-green-700"
            onClick={() => setShowNewNoteForm(!showNewNoteForm)}
          >
            {showNewNoteForm ? 'Hide New Note Form' : 'Add New SIG Meeting'}
          </button>
        </div>

        {showNewNoteForm && (
          <div className="mb-6 rounded border p-4">
            <h3 className="mb-2 font-bold">Create CAP Note</h3>
            <div className="flex flex-col gap-2">
              <label className="text-sm">
                Project Name:
                <select
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="ml-2 rounded border px-2 py-1"
                >
                  <option value="">Select a Project</option>
                  {projects.map(project => (
                    <option key={project} value={project}>{project}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                SIG Date:
                <input
                  type="date"
                  value={newNoteDate}
                  onChange={(e) => setNewNoteDate(e.target.value)}
                  className="ml-2 rounded border px-2 py-1"
                />
              </label>
              <button
                disabled={creating || !newProjectName || !newNoteDate}
                className="mt-2 w-32 rounded-full bg-blue-500 px-4 py-1 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                onClick={async () => {
                  setCreating(true);
                  try {
                    const [year, month, day] = newNoteDate.split('-').map(Number);
                    const date = new Date(Date.UTC(year, month - 1, day));
                    const iso = date.toISOString();
                    const res = await fetch('/api/soap', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        projectName: newProjectName,
                        noteDate: iso
                      })
                    });
                    const data = await res.json();
                    if (data.success) {
                      // reload to show new note
                      window.location.reload();
                    } else {
                      console.error('Error creating note', data);
                      alert('Failed to create note');
                    }
                  } catch (e) {
                    console.error(e);
                    alert('Failed to create note');
                  } finally {
                    setCreating(false);
                    setNewProjectName('');
                    setNewNoteDate(todayStr);
                  }
                }}
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        )}

        {/* Section for each SIG */}
        {/* TODO: make into a filterable table */}

        <div className="col-span-2 w-full">
          {/* List of SIGs */}
          {sigsState.map((sig, i) => (
            <div className="mb-10 w-full" key={sig.abbreviation}>
              {/* Header Info for each SIG */}
              <div className="mb-3 grid w-full auto-rows-auto grid-cols-5 gap-y-5 border-b border-black text-xl font-bold">
                <h2 className="col-span-2">
                  {sig.name} ({sig.abbreviation})
                </h2>
                <h2 className="col-span-1">Student Reflections</h2>
                <h2 className="col-span-1">SIG Date</h2>
                <h2 className="col-span-1">Last Updated</h2>
              </div>
              {/* List of CAP Notes for a SIG */}
              {sig.capNotes
                .filter((capNote) => {
                  // if show all, don't filter out anything; otherwise, only include the latest notes
                  return showAllNotes ? true : capNote.isLatest;
                })
                .map((capNote) => (
                  <div
                    className="grid w-full auto-rows-auto grid-cols-5 gap-y-5 hover:bg-blue-200 hover:font-bold"
                    key={`${capNote.project}-${capNote.date}`}
                  >
                    {/* Project Title and Link to CAP Note */}
                    <div className="col-span-2">
                      <Link href={`/cap-notes/${capNote.id}`}>
                        <h3 className="text-md text-blue-600 underline visited:text-purple-600 hover:text-blue-800">
                          {capNote.project}
                        </h3>
                      </Link>
                    </div>

                    {/* Link to Reflection */}
                    <div className="col-span-1">
                      <Link href={`/reflections/${capNote.id}`}>
                        <h3 className="text-md text-blue-600 underline visited:text-purple-600 hover:text-blue-800">
                          Reflection Page
                        </h3>
                      </Link>
                    </div>

                    {/* Date of CAP Note */}
                    <div className="col-span-1">{capNote.dateDisplay}</div>

                    {/* Last Updated for CAP Note*/}
                    <div className="col-span-1">{capNote.lastUpdatedDisplay}</div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

const computeCurrentWeekStart = (): Date => {
  const now = new Date();
  const chicagoStr = now.toLocaleDateString('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const [month, day, year] = chicagoStr.split('/').map(Number);
  const todayUtc = new Date(Date.UTC(year, month - 1, day));
  const utcDay = todayUtc.getUTCDay();
  const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;
  todayUtc.setUTCDate(todayUtc.getUTCDate() - daysFromMonday);
  return todayUtc;
};

// use serverside rendering to generate this page
export const getServerSideProps = async () => {
  const { ensureWeeklyCAPNotesExist } = await import(
    '../lib/server/sigAutopopulate'
  );
  await ensureWeeklyCAPNotesExist();

  // fetch SIG meeting schedule from studio-api
  let sigMeetings = [];
  try {
    if (process.env.STUDIO_API) {
      const res = await fetch(`${process.env.STUDIO_API}/venues/sig`);
      if (res.ok) {
        const data = await res.json();
        sigMeetings = Array.isArray(data)
          ? data.map((m: any) => ({
              _id: m._id?.toString() ?? '',
              name: m.name ?? '',
              day_of_week: m.day_of_week ?? '',
              start_time: m.start_time ?? '',
              end_time: m.end_time ?? ''
            }))
          : [];
      }
    }
  } catch (_) {}

  // fetch this week's overrides
  const weekStart = computeCurrentWeekStart();
  let overrides = [];
  try {
    const dbConnect = (await import('../lib/dbConnect')).default;
    const SigWeeklyOverrideModel = (await import('../models/SigWeeklyOverrideModel')).default;
    await dbConnect();
    const rawOverrides = await SigWeeklyOverrideModel.find({ weekStart }).sort({ sigName: 1 });
    overrides = rawOverrides.map((ov: any) => ({
      _id: ov._id.toString(),
      sigMeetingId: ov.sigMeetingId,
      sigName: ov.sigName,
      weekStart: ov.weekStart.toISOString(),
      newDate: ov.newDate.toISOString(),
      newStartTime: ov.newStartTime,
      newEndTime: ov.newEndTime
    }));
  } catch (_) {}

  // fetch all CAP notes
  const capNotes = await fetchAllCAPNotes();

  // sort cap notes by date in descending order
  capNotes.sort(
    (a, b) =>
      a.sigName.localeCompare(b.sigName) || new Date(b.date) - new Date(a.date)
  );

  // get a list of SIGs from all CAP notes
  let haveNoteForProject = new Set();
  const sigs = capNotes.reduce((acc, capNote) => {
    // check if we have a note stored already for this project
    let isLatest = false;
    if (!haveNoteForProject.has(capNote.project)) {
      haveNoteForProject.add(capNote.project);
      isLatest = true;
    }

    // create the cap note object to add to list
    const capNoteObj = {
      id: capNote._id.toString(),
      project: capNote.project,
      date: capNote.date.toISOString(),
      lastUpdated: capNote.lastUpdated.toISOString(),
      isLatest
    };

    // check if the SIG is already in the list
    const sigIndex = acc.findIndex(
      (sig) => sig.abbreviation === capNote.sigAbbreviation
    );
    if (sigIndex === -1) {
      // add the SIG to the list
      acc.push({
        name: capNote.sigName,
        abbreviation: capNote.sigAbbreviation,
        capNotes: [capNoteObj]
      });
    } else {
      // add the CAP note to the SIG's list of CAP notes
      acc[sigIndex].capNotes.push(capNoteObj);
    }

    return acc;
  }, []);

  return {
    props: { sigs, sigMeetings, weekStart: weekStart.toISOString(), overrides }
  };
};
