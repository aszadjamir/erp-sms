import React, { useEffect, useMemo, useState } from 'react';
import type {
  Section,
  Teacher,
  TimetableEntry
} from '../types';

type Day =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

interface TeacherTimetableViewProps {
  currentUser: {
    uid: string;
    email: string;
    schoolId: string;
    teacherId?: string;
  };

  teachers: Teacher[];

 sessionOptions: {
  id: string;
  name?: string;
  numberOfPeriods: number;
  workingDays?: (
    | 'Monday'
    | 'Tuesday'
    | 'Wednesday'
    | 'Thursday'
    | 'Friday'
    | 'Saturday'
  )[];
}[];

  sectionOptions?: Section[];

  onSaveTimetable: (
    teacher: Teacher,
    timetable: TimetableEntry[]
  ) => Promise<void>;
}

const DAYS: Day[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];
const DEFAULT_PERIODS = 8;

const FACILITY_TYPES: NonNullable<
  TimetableEntry['facilityType']
>[] = [
  'Standard',
  'Science Lab',
  'Computer Lab',
  'Language Lab',
  'Library',
  'Smart Classroom',
  'Music Room',
  'Art Room',
  'Auditorium',
  'Sports Facility'
];

export default function TeacherTimetableView({
  currentUser,
  teachers,
  sessionOptions,
  sectionOptions = [],
  onSaveTimetable
}: TeacherTimetableViewProps) {
      const [selectedSessionId, setSelectedSessionId] = useState(
    sessionOptions[0]?.id || ''
  );

    const selectedSession =
    sessionOptions.find(
      session => session.id === selectedSessionId
    ) || sessionOptions[0];

      const numberOfPeriods =
    selectedSession?.numberOfPeriods || DEFAULT_PERIODS;

      const workingDays: Day[] =
    selectedSession?.workingDays?.length
      ? selectedSession.workingDays
      : DAYS;

      const periodNumbers = Array.from(
  { length: numberOfPeriods },
  (_, index) => index + 1
);


  const teacher = useMemo(() => {
    if (currentUser.teacherId) {
      const matchedById = teachers.find(
        item => item.id === currentUser.teacherId
      );

      if (matchedById) return matchedById;
    }

    return teachers.find(
      item =>
        item.email.toLowerCase() ===
        currentUser.email.toLowerCase()
    );
  }, [
    currentUser.teacherId,
    currentUser.email,
    teachers
  ]);

  const [draftTimetable, setDraftTimetable] = useState<
    TimetableEntry[]
  >([]);

  const [isSaving, setIsSaving] = useState(false);
  const visibleEntries = draftTimetable
  .map((entry, index) => ({
    entry,
    originalIndex: index
  }))
  .filter(
    item => item.entry.sessionId === selectedSessionId
  );

  useEffect(() => {
  if (
    !selectedSessionId &&
    sessionOptions.length > 0
  ) {
    setSelectedSessionId(sessionOptions[0].id);
  }
}, [sessionOptions, selectedSessionId]);

  useEffect(() => {
  const normalizedTimetable = (teacher?.timetable || []).map(
    entry => ({
      ...entry,
      entryType: entry.entryType || 'Class'
    })
  );

  setDraftTimetable(normalizedTimetable);
}, [teacher]);

  if (!teacher) {
    return (
      <div className="rounded-xl border bg-white p-6">
        <h2 className="text-xl font-semibold">
          Teacher profile not found
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Your login account is not linked with a teacher
          profile.
        </p>
      </div>
    );
  }

  const updateEntry = (
    index: number,
    field: keyof TimetableEntry,
    value: TimetableEntry[keyof TimetableEntry]
  ) => {
    setDraftTimetable(previous =>
      previous.map((entry, entryIndex) =>
        entryIndex === index
          ? {
              ...entry,
              [field]: value
            }
          : entry
      )
    );
  };

 const addEntry = () => {
  const defaultSessionId =
    selectedSessionId ||
    sessionOptions[0]?.id ||
    '';

    const newEntry: TimetableEntry = {
        entryType: 'Class',
      day: workingDays[0] || 'Monday',
      period: 1,
      className: '',
      subject: teacher.primarySubject || '',
      time: '',
      sessionId: defaultSessionId,
      school: currentUser.schoolId,
      academicYear: teacher.academicSession,
      section: teacher.section,
      roomNumber: '',
      facilityType: 'Standard'
    };

    setDraftTimetable(previous => [
      ...previous,
      newEntry
    ]);
  };

  const removeEntry = (index: number) => {
    setDraftTimetable(previous =>
      previous.filter(
        (_, entryIndex) => entryIndex !== index
      )
    );
  };

  const resetChanges = () => {
    const normalizedTimetable = (teacher.timetable || []).map(
      entry => ({
        ...entry,
        entryType: entry.entryType || 'Class'
      })
    );
    setDraftTimetable(normalizedTimetable);
  };

 const validateTimetable = () => {
  for (const entry of draftTimetable) {
    const entryType = entry.entryType || 'Class';

    if (entryType === 'Class') {
      if (!entry.className.trim()) {
        return 'Every class entry must have a class name.';
      }

      if (!entry.subject.trim()) {
        return 'Every class entry must have a subject.';
      }

      if (!entry.time.trim()) {
        return 'Every class entry must have a time.';
      }
    }

    if (entryType === 'Administrative Work') {
      if (!entry.administrativeActivity?.trim()) {
        return 'Every administrative work entry must have an activity.';
      }

      if (!entry.administrativeLocation?.trim()) {
        return 'Every administrative work entry must have a location.';
      }
    }

    if (!entry.sessionId) {
      return 'Every timetable entry must have a session.';
    }

    if (entry.period < 1) {
      return 'Period number must be at least 1.';
    }

    const entrySession = sessionOptions.find(
      session => session.id === entry.sessionId
    );

    const maximumPeriods =
      entrySession?.numberOfPeriods || DEFAULT_PERIODS;

    if (entry.period > maximumPeriods) {
      return `Period number cannot exceed ${maximumPeriods} for the selected session.`;
    }
  }

  const entryKeys = new Set<string>();

  for (const entry of draftTimetable) {
    const key = `${entry.day}-${entry.period}-${entry.sessionId}`;

    if (entryKeys.has(key)) {
      return `Duplicate timetable entry found for ${entry.day}, period ${entry.period}.`;
    }

    entryKeys.add(key);
  }

  return null;
};

  const saveTimetable = async () => {
    const validationError = validateTimetable();

    if (validationError) {
      alert(validationError);
      return;
    }

    const confirmed = window.confirm(
      'Replace your current timetable with this updated timetable?'
    );

    if (!confirmed) return;

    try {
      setIsSaving(true);

      await onSaveTimetable(
        teacher,
        draftTimetable
      );

      alert('Timetable updated successfully.');
    } catch (error) {
      if (import.meta.env.DEV) console.error(
        'Failed to update timetable:',
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to update timetable.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-white p-6">
        <h1 className="text-2xl font-bold">
          My Timetable
        </h1>

        <p className="mt-1 text-sm text-gray-600">
          Update your timetable when the school gives you a
          revised schedule.
        </p>
      </div>

          <div className="rounded-xl border bg-white p-6">
      <label className="mb-2 block text-sm font-medium text-gray-700">
        Select Session
      </label>

      <select
        value={selectedSessionId}
        onChange={(event) =>
          setSelectedSessionId(event.target.value)
        }
        className="w-full max-w-sm rounded-lg border border-gray-300 px-3 py-2"
      >
        {sessionOptions.map((session) => (
          <option key={session.id} value={session.id}>
            {session.name || session.id}
          </option>
        ))}
      </select>
    </div>

      <div className="rounded-xl border bg-white p-6">
        <div className="mb-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addEntry}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white"
          >
            Add Period
          </button>

          <button
            type="button"
            onClick={resetChanges}
            className="rounded-lg border px-4 py-2"
          >
            Reset Changes
          </button>

          <button
            type="button"
            onClick={saveTimetable}
            disabled={isSaving}
            className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving
              ? 'Saving...'
              : 'Save Timetable'}
          </button>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-gray-600">
            No timetable entries found. Click “Add Period” to
            create your timetable.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleEntries.map(({ entry, originalIndex }) => (
              <div
                key={`${entry.day}-${entry.period}-${entry.sessionId}-${originalIndex}`}
                className="grid gap-3 rounded-xl border p-4 md:grid-cols-2 xl:grid-cols-5"
              >
                <label className="space-y-1 text-sm">
  <span className="font-medium">
    Type
  </span>

  <select
    value={entry.entryType || 'Class'}
    onChange={event =>
      updateEntry(
        originalIndex,
        'entryType',
        event.target.value as TimetableEntry['entryType']
      )
    }
    className="w-full rounded-lg border p-2"
  >
    <option value="Class">
      Class
    </option>

    <option value="Administrative Work">
      Administrative Work
    </option>

    <option value="Free Period">
      Free Period
    </option>
  </select>
</label>


                <label className="space-y-1 text-sm">
                  <span className="font-medium">Day</span>

                  <select
                    value={entry.day}
                    onChange={event =>
                      updateEntry(
                        originalIndex,
                        'day',
                        event.target.value as Day
                      )
                    }
                    className="w-full rounded-lg border p-2"
                  >
                    {workingDays.map(day => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-sm">
  <span className="font-medium">
    Period
  </span>

  <select
    value={entry.period}
    onChange={event =>
      updateEntry(
        originalIndex,
        'period',
        Number(event.target.value)
      )
    }
    className="w-full rounded-lg border p-2"
  >
    {periodNumbers.map(period => (
      <option key={period} value={period}>
        Period {period}
      </option>
    ))}
  </select>
</label>
{entry.entryType === 'Class' && (
  <label className="space-y-1 text-sm">
    <span className="font-medium">
      Class
    </span>

    <input
      value={entry.className}
      onChange={event =>
        updateEntry(
          originalIndex,
          'className',
          event.target.value
        )
      }
      placeholder="Example: 7A"
      className="w-full rounded-lg border p-2"
    />
  </label>
)}
               {entry.entryType === 'Class' && (
  <label className="space-y-1 text-sm">
    <span className="font-medium">
      Subject
    </span>

    <input
      value={entry.subject}
      onChange={event =>
        updateEntry(
          originalIndex,
          'subject',
          event.target.value
        )
      }
      placeholder="Example: Mathematics"
      className="w-full rounded-lg border p-2"
    />
  </label>
)}

                {entry.entryType === 'Class' && (
  <label className="space-y-1 text-sm">
    <span className="font-medium">
      Time
    </span>

    <input
      value={entry.time}
      onChange={event =>
        updateEntry(
          originalIndex,
          'time',
          event.target.value
        )
      }
      placeholder="Example: 09:00 - 09:45"
      className="w-full rounded-lg border p-2"
    />
  </label>
)}

{entry.entryType === 'Administrative Work' && (
  <>
    <label className="space-y-1 text-sm">
      <span className="font-medium">
        Administrative Activity
      </span>

      <input
        value={entry.administrativeActivity || ''}
        onChange={event =>
          updateEntry(
            originalIndex,
            'administrativeActivity',
            event.target.value
          )
        }
        placeholder="Example: Exam duty"
        className="w-full rounded-lg border p-2"
      />
    </label>

    <label className="space-y-1 text-sm">
      <span className="font-medium">
        Administrative Location
      </span>

      <input
        value={entry.administrativeLocation || ''}
        onChange={event =>
          updateEntry(
            originalIndex,
            'administrativeLocation',
            event.target.value
          )
        }
        placeholder="Example: Examination room"
        className="w-full rounded-lg border p-2"
      />
    </label>
  </>
)}

                <label className="space-y-1 text-sm">
  <span className="font-medium">
    Session
  </span>

  <input
    value={
      sessionOptions.find(
        session => session.id === entry.sessionId
      )?.name || entry.sessionId
    }
    readOnly
    className="w-full cursor-not-allowed rounded-lg border bg-gray-100 p-2"
  />
</label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">
                    Section
                  </span>

                  <select
                    value={entry.section || ''}
                    onChange={event =>
                      updateEntry(
                        originalIndex,
                        'section',
                        event.target.value as Section
                      )
                    }
                    className="w-full rounded-lg border p-2"
                  >
                    <option value="">
                      Select section
                    </option>

                    {sectionOptions.map(section => (
                      <option
                        key={String(section)}
                        value={section}
                      >
                        {String(section)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-medium">
                    Room Number
                  </span>

                  <input
                    value={entry.roomNumber || ''}
                    onChange={event =>
                      updateEntry(
                        originalIndex,
                        'roomNumber',
                        event.target.value
                      )
                    }
                    placeholder="Example: 204"
                    className="w-full rounded-lg border p-2"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-medium">
                    Facility
                  </span>

                  <select
                    value={
                      entry.facilityType || 'Standard'
                    }
                    onChange={event =>
                      updateEntry(
                        originalIndex,
                        'facilityType',
                        event.target
                          .value as TimetableEntry['facilityType']
                      )
                    }
                    className="w-full rounded-lg border p-2"
                  >
                    {FACILITY_TYPES.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removeEntry(originalIndex)}
                    className="w-full rounded-lg border border-red-300 px-4 py-2 text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}